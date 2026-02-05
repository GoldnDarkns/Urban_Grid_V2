"""
Train all models so they are pre-trained and ready to take new data (inference only).

Runs in order: TFT (40 min cap) -> GNN -> Autoencoder -> ARIMA -> [LSTM optional].
LSTM is for comparison only (to show why TFT is superior). Set TRAIN_SKIP_LSTM=1 to skip LSTM.

Usage:
  python -m src.models.train_all

Requirements: MongoDB running with data (meter_readings, zones, grid_edges).
See docs/TRAINING_REQUIREMENTS.md for full checklist.
"""
import os
import sys
import subprocess

# Project root
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

SKIP_LSTM = os.getenv("TRAIN_SKIP_LSTM", "0").strip().lower() in ("1", "true", "yes")

STEPS = [
    ("TFT (demand, 40 min cap)", "src.models.tft_demand_forecast"),
    ("GNN (zone risk)", "src.models.gnn_risk_scoring"),
    ("Autoencoder (anomaly)", "src.models.autoencoder_anomaly"),
    ("ARIMA (demand, statistical)", "src.models.arima_demand_forecast"),
    ("LSTM (comparison only)", "src.models.lstm_demand_forecast"),
]


def run_step(description: str, module: str) -> bool:
    print("\n" + "=" * 60)
    print(f"Training: {description}")
    print("=" * 60)
    result = subprocess.run(
        [sys.executable, "-m", module],
        cwd=ROOT,
        env=os.environ.copy(),
    )
    if result.returncode != 0:
        print(f"[X] {description} failed with exit code {result.returncode}")
        return False
    print(f"[OK] {description} completed.")
    return True


def main():
    print("\n" + "=" * 60)
    print("Urban Grid Management System - Train All Models")
    print("TFT, GNN, Autoencoder, ARIMA" + ("" if SKIP_LSTM else ", LSTM (comparison)"))
    print("=" * 60)
    if SKIP_LSTM:
        print("(LSTM skipped: TRAIN_SKIP_LSTM=1)")

    steps_to_run = [s for s in STEPS if not (SKIP_LSTM and "LSTM" in s[0])]

    for desc, module in steps_to_run:
        if not run_step(desc, module):
            print("\n[!] Stopping after first failure. Fix and re-run.")
            sys.exit(1)

    print("\n" + "=" * 60)
    print("All selected models trained. Pre-trained artifacts saved in src/models/:")
    print("  TFT:       tft_demand_model.keras, tft_scaler.pkl, tft_config.json")
    print("  GNN:       gnn_risk_model.keras")
    print("  Autoencoder: autoencoder_anomaly_model.keras, anomaly_threshold.npy")
    print("  ARIMA:     arima_demand_model.pkl, arima_metrics.json")
    print("You can always come back, add new data, and get results (inference only).")
    print("=" * 60)


if __name__ == "__main__":
    main()
