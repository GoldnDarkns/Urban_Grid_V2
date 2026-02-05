"""
Full Temporal Fusion Transformer (TFT) Demand Forecasting for Urban Grid Management System.

Full TFT: variable selection, gated residual networks, LSTM encoder, temporal self-attention.
Train once (30–60 min), save model + scaler + config. Portable: copy project to another PC,
load saved weights, run inference on new data without retraining.
Runs on GPU when available (enforced for training).
"""
import os
import json
import time
import pickle
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'

import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

import tensorflow as tf
from tensorflow import keras
from keras import layers, Input, Model

# --- GPU enforcement: use GPU for training and inference ---
def _setup_gpu():
    gpus = tf.config.list_physical_devices('GPU')
    if not gpus:
        msg = "No GPU found. Training will run on CPU (slower). For GPU: install CUDA + cuDNN and tensorflow-gpu."
        if os.getenv("TFT_GPU_ONLY", "0").strip().lower() in ("1", "true", "yes"):
            raise RuntimeError(msg + " Set TFT_GPU_ONLY=0 to allow CPU training.")
        print(f"[WARNING] {msg}")
        return False
    try:
        for gpu in gpus:
            tf.config.experimental.set_memory_growth(gpu, True)
        print(f"[OK] Using GPU(s): {[g.name for g in gpus]}")
        return True
    except RuntimeError as e:
        print(f"[WARNING] GPU setup failed: {e}. Falling back to CPU.")
        return False

_setup_gpu()

from src.models.lstm_demand_forecast import fetch_demand_data, create_sequences

# Paths for portability (copy these files to another PC with the project)
MODEL_DIR = os.path.join(os.path.dirname(__file__))
MODEL_PATH = os.path.join(MODEL_DIR, "tft_demand_model.keras")
SCALER_PATH = os.path.join(MODEL_DIR, "tft_scaler.pkl")
CONFIG_PATH = os.path.join(MODEL_DIR, "tft_config.json")
METRICS_PATH = os.path.join(MODEL_DIR, "tft_metrics.json")


def variable_selection(x, n_features, hidden_size, name="vsn"):
    """Variable selection: learned softmax weights per feature; output = x * weights."""
    # x: (batch, seq_len, n_features)
    weights = layers.Dense(n_features, activation="softmax", name=f"{name}_weights")(x)
    weighted = layers.Multiply(name=f"{name}_weighted")([x, weights])
    return weighted


def build_full_tft_model(seq_length, n_features, forecast_horizon=1, hidden_size=64, num_heads=4, key_dim=16, dropout=0.2):
    """
    Build full TFT: variable selection -> LSTM encoder -> GRN -> self-attention -> output.
    """
    inp = Input(shape=(seq_length, n_features), name="input_sequence")

    # 1) Variable selection (learn which features matter) -> project to hidden_size
    x = variable_selection(inp, n_features, hidden_size)
    x = layers.Dense(hidden_size, activation="elu", name="vsn_proj")(x)

    # 2) LSTM encoder
    x = layers.LSTM(hidden_size, return_sequences=True, dropout=dropout, name="lstm_encoder")(x)

    # 3) Gated Residual Network: out = x_flat + gate * Dense(x_flat)
    x_flat = layers.TimeDistributed(
        layers.Dense(hidden_size, activation="elu"),
        name="grn_pre"
    )(x)
    gate = layers.TimeDistributed(
        layers.Dense(hidden_size, activation="sigmoid"),
        name="grn_gate"
    )(x)
    x_res = layers.TimeDistributed(
        layers.Dense(hidden_size),
        name="grn_out"
    )(x_flat)
    x = layers.Add(name="grn_residual")([x_flat, layers.Multiply(name="grn_mul")([gate, x_res])])

    # 4) Temporal self-attention (which time steps matter)
    x = layers.MultiHeadAttention(num_heads=num_heads, key_dim=key_dim, dropout=dropout, name="temporal_attention")(x, x, x)
    x = layers.LayerNormalization(name="attn_norm")(x)
    x = layers.GlobalAveragePooling1D(name="pool")(x)

    # 5) Output head
    x = layers.Dense(hidden_size, activation="relu", name="output_dense")(x)
    x = layers.Dropout(dropout)(x)
    out = layers.Dense(forecast_horizon, name="output")(x)

    model = Model(inp, out, name="full_tft_demand")
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=1e-3),
        loss="mse",
        metrics=["mae"]
    )
    return model


class TimeLimitCallback(keras.callbacks.Callback):
    """Stop training after max_seconds (e.g. 3600 = 1 hour)."""
    def __init__(self, max_seconds):
        super().__init__()
        self.max_seconds = max_seconds
        self.start_time = None

    def on_train_begin(self, logs=None):
        self.start_time = time.time()

    def on_epoch_end(self, epoch, logs=None):
        if time.time() - self.start_time >= self.max_seconds:
            self.model.stop_training = True
            print(f"\n[TimeLimit] Stopping at epoch {epoch + 1} after ~{self.max_seconds // 60} min.")


def train_tft_demand_forecast_model(
    seq_length=24,
    epochs=200,
    batch_size=32,
    max_training_minutes=40,
):
    """
    Train full TFT once. Saves model, scaler, and config for portability.
    On another PC: copy tft_demand_model.keras, tft_scaler.pkl, tft_config.json; load and predict.
    """
    print("\n" + "=" * 60)
    print("Full TFT Demand Forecasting Model - Training")
    print("=" * 60)

    df = fetch_demand_data()
    if df is None or len(df) < seq_length + 10:
        print("[X] Insufficient data for training!")
        return None, None, None

    features = ['total_kwh', 'hour', 'day_of_week', 'month']
    data = df[features].values
    scaler = MinMaxScaler()
    scaled_data = scaler.fit_transform(data)

    X, y = create_sequences(scaled_data, seq_length=seq_length)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)

    n_features = X.shape[2]
    model = build_full_tft_model(seq_length=seq_length, n_features=n_features)
    model.summary()

    callbacks_list = [
        keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=15,
            restore_best_weights=True,
            verbose=1,
        ),
        TimeLimitCallback(max_seconds=max_training_minutes * 60),
    ]

    history = model.fit(
        X_train, y_train,
        epochs=epochs,
        batch_size=batch_size,
        validation_split=0.2,
        callbacks=callbacks_list,
        verbose=1,
    )

    y_pred = model.predict(X_test, verbose=0)
    y_test_inv = y_test * (scaler.data_max_[0] - scaler.data_min_[0]) + scaler.data_min_[0]
    y_pred_inv = y_pred * (scaler.data_max_[0] - scaler.data_min_[0]) + scaler.data_min_[0]

    rmse = np.sqrt(mean_squared_error(y_test_inv, y_pred_inv))
    mae = mean_absolute_error(y_test_inv, y_pred_inv)
    r2 = r2_score(y_test_inv, y_pred_inv)
    print(f"Test RMSE: {rmse:.4f}, MAE: {mae:.4f}, R2: {r2:.4f}")

    # Save model (portable: copy this file to another PC)
    model.save(MODEL_PATH)
    print(f"[OK] Model saved to {MODEL_PATH}")

    # Save scaler and config so inference uses same preprocessing on any machine
    with open(SCALER_PATH, "wb") as f:
        pickle.dump(scaler, f)
    print(f"[OK] Scaler saved to {SCALER_PATH}")

    config = {
        "seq_length": seq_length,
        "n_features": n_features,
        "feature_names": features,
        "forecast_horizon": 1,
    }
    with open(CONFIG_PATH, "w") as f:
        json.dump(config, f, indent=2)
    print(f"[OK] Config saved to {CONFIG_PATH}")

    training_time_epochs = len(history.history["loss"])
    with open(METRICS_PATH, "w") as f:
        json.dump({
            "rmse": rmse, "mae": mae, "r2": r2,
            "training_time": training_time_epochs,
        }, f, indent=2)

    # Plots
    plt.figure(figsize=(12, 4))
    plt.subplot(1, 2, 1)
    plt.plot(history.history["loss"], label="Training Loss")
    plt.plot(history.history["val_loss"], label="Validation Loss")
    plt.title("Full TFT Model Loss")
    plt.xlabel("Epoch")
    plt.legend()
    plt.grid(True)
    plt.subplot(1, 2, 2)
    plt.plot(history.history["mae"], label="Training MAE")
    plt.plot(history.history["val_mae"], label="Validation MAE")
    plt.title("Full TFT Model MAE")
    plt.xlabel("Epoch")
    plt.legend()
    plt.grid(True)
    plt.tight_layout()
    plt.savefig(os.path.join(MODEL_DIR, "tft_training_history.png"), dpi=150)
    plt.close()

    n = min(100, len(y_test_inv))
    plt.figure(figsize=(14, 5))
    plt.plot(range(n), y_test_inv[:n], label="Actual", alpha=0.8)
    plt.plot(range(n), y_pred_inv[:n], label="TFT Predicted", alpha=0.8)
    plt.title("Full TFT Demand Forecast: Actual vs Predicted")
    plt.xlabel("Time Step")
    plt.ylabel("Total kWh")
    plt.legend()
    plt.grid(True)
    plt.tight_layout()
    plt.savefig(os.path.join(MODEL_DIR, "tft_predictions.png"), dpi=150)
    plt.close()

    return model, scaler, history


def load_tft_scaler_and_config():
    """Load saved scaler and config (for inference on another PC). Returns (scaler, config) or (None, None)."""
    scaler, config = None, None
    if os.path.exists(SCALER_PATH):
        try:
            with open(SCALER_PATH, "rb") as f:
                scaler = pickle.load(f)
        except Exception:
            pass
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r") as f:
                config = json.load(f)
        except Exception:
            pass
    return scaler, config


def main():
    print("\n" + "=" * 60)
    print("Urban Grid Management System - Full TFT Demand Model")
    print("Train once (~up to 40 min cap), save model + scaler + config.")
    print("Portable: copy project to another PC; load weights and run inference on new data.")
    print("=" * 60)
    model, scaler, history = train_tft_demand_forecast_model(
        seq_length=24,
        epochs=200,
        batch_size=32,
        max_training_minutes=40,
    )
    if model is None:
        print("\n[X] Training failed!")
        return
    print("\n[OK] Full TFT training complete.")
    print("     Model: src/models/tft_demand_model.keras")
    print("     Scaler: src/models/tft_scaler.pkl")
    print("     Config: src/models/tft_config.json")
    print("     On another PC: copy these files + give new data; no retraining needed.")


if __name__ == "__main__":
    main()
