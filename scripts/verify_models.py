#!/usr/bin/env python3
"""Verify all trained model artifacts exist and are loadable."""
import os
import sys

# Suppress TensorFlow oneDNN / port info logs during load checks
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")  # 0=all, 1=no INFO, 2=no WARNING, 3=errors only

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, ROOT)

MODEL_DIR = os.path.join(ROOT, "src", "models")

def main():
    ok = []
    missing = []
    errors = []

    # Expected artifacts
    artifacts = [
        ("TFT model", "tft_demand_model.keras"),
        ("TFT config", "tft_config.json"),
        ("TFT scaler", "tft_scaler.pkl"),
        ("TFT metrics", "tft_metrics.json"),
        ("GNN model", "gnn_risk_model.keras"),
        ("Autoencoder model", "autoencoder_anomaly_model.keras"),
        ("Anomaly threshold", "anomaly_threshold.npy"),
        ("ARIMA metrics", "arima_metrics.json"),
        ("ARIMA model", "arima_demand_model.pkl"),
    ]

    for name, fname in artifacts:
        path = os.path.join(MODEL_DIR, fname)
        if os.path.exists(path):
            ok.append((name, path))
        else:
            missing.append((name, fname))

    # Load checks
    print("=== Artifacts ===\n")
    for name, path in ok:
        print(f"  [OK] {name}: {os.path.basename(path)}")
    for name, fname in missing:
        print(f"  [MISSING] {name}: {fname}")

    if missing:
        print("\n  Optional: tft_scaler.pkl and arima_demand_model.pkl improve inference; re-run TFT/ARIMA training if needed.")

    print("\n=== Load checks ===\n")

    # TFT
    tft_path = os.path.join(MODEL_DIR, "tft_demand_model.keras")
    if os.path.exists(tft_path):
        try:
            from tensorflow import keras
            m = keras.models.load_model(tft_path)
            print(f"  [OK] TFT model loads (params: {m.count_params():,})")
        except Exception as e:
            errors.append(("TFT model", str(e)))
            print(f"  [FAIL] TFT model: {e}")
    else:
        print("  [SKIP] TFT model file missing")

    # TFT scaler + config
    scaler_path = os.path.join(MODEL_DIR, "tft_scaler.pkl")
    config_path = os.path.join(MODEL_DIR, "tft_config.json")
    if os.path.exists(scaler_path):
        try:
            import pickle
            with open(scaler_path, "rb") as f:
                pickle.load(f)
            print("  [OK] TFT scaler loads")
        except Exception as e:
            errors.append(("TFT scaler", str(e)))
            print(f"  [FAIL] TFT scaler: {e}")
    if os.path.exists(config_path):
        try:
            import json
            with open(config_path) as f:
                json.load(f)
            print("  [OK] TFT config loads")
        except Exception as e:
            errors.append(("TFT config", str(e)))
            print(f"  [FAIL] TFT config: {e}")

    # GNN (custom layer GraphConvLayer must be in scope for deserialization)
    gnn_path = os.path.join(MODEL_DIR, "gnn_risk_model.keras")
    if os.path.exists(gnn_path):
        try:
            from tensorflow import keras
            from src.models.gnn_risk_scoring import GraphConvLayer
            m = keras.models.load_model(
                gnn_path,
                custom_objects={"GraphConvLayer": GraphConvLayer},
            )
            print(f"  [OK] GNN model loads (params: {m.count_params():,})")
        except Exception as e:
            errors.append(("GNN model", str(e)))
            print(f"  [FAIL] GNN model: {e}")

    # Autoencoder
    ae_path = os.path.join(MODEL_DIR, "autoencoder_anomaly_model.keras")
    if os.path.exists(ae_path):
        try:
            from tensorflow import keras
            m = keras.models.load_model(ae_path)
            print(f"  [OK] Autoencoder model loads (params: {m.count_params():,})")
        except Exception as e:
            errors.append(("Autoencoder model", str(e)))
            print(f"  [FAIL] Autoencoder model: {e}")

    # ARIMA (optional pkl)
    arima_path = os.path.join(MODEL_DIR, "arima_demand_model.pkl")
    if os.path.exists(arima_path):
        try:
            import pickle
            with open(arima_path, "rb") as f:
                pickle.load(f)
            print("  [OK] ARIMA model loads")
        except Exception as e:
            errors.append(("ARIMA model", str(e)))
            print(f"  [FAIL] ARIMA model: {e}")

    print("\n=== Summary ===")
    print(f"  Found: {len(ok)}/{len(artifacts)} artifacts")
    if missing:
        print(f"  Missing: {[f for _, f in missing]}")
    if errors:
        print(f"  Load errors: {len(errors)}")
        for name, err in errors:
            print(f"    - {name}: {err}")
    else:
        print("  All checked artifacts load successfully.")
    return 0 if not errors else 1

if __name__ == "__main__":
    sys.exit(main())
