# Training Requirements – All Models Pre-trained and Ready

This doc lists **what you need** before training, **what’s already done** in the repo, and **what you must do** so all models (TFT, GNN, Autoencoder, ARIMA; LSTM optional) are pre-trained and ready to take new data and give accurate predictions.

---

## 1. What you need (requirements)

### 1.1 Already in the project (no action from you)

- **Code:** Training scripts for TFT, LSTM, GNN, Autoencoder, ARIMA are in `src/models/`.
- **Dependencies:** `requirements.txt` has TensorFlow, scikit-learn, statsmodels, etc. Install once: `pip install -r requirements.txt`.
- **GPU:** Code uses GPU when available (TensorFlow). Optional; training runs on CPU if no GPU.

### 1.2 What you must provide

| Requirement | Purpose | How to satisfy |
|-------------|---------|----------------|
| **MongoDB** | All models read from MongoDB (City DB or Sim DB). | Start local MongoDB, or use Atlas. Set `CITY_MONGO_URI` / `CITY_MONGO_DB` (or `SIM_*`) in `.env`. |
| **Data in MongoDB** | TFT, LSTM, ARIMA need `meter_readings`. GNN needs `zones`, `grid_edges`, `meter_readings`. Autoencoder needs `meter_readings`. | **Option A (real data):** Run `python -m src.db.seed_core --target city` then `python -m src.db.ingest_real_data --target city` with your CSVs. **Option B (demo):** Run `python -m src.db.seed_core` then `python -m src.db.seed_timeseries` so Sim DB has data. |
| **Python env** | Run training scripts. | `python -m venv .venv`, activate, `pip install -r requirements.txt`. |

### 1.3 Optional

- **GPU:** Faster training (TFT, LSTM, GNN, Autoencoder). Not required.
- **LSTM:** Only needed if you want a comparison baseline to show why TFT is superior. You can skip training LSTM and remove it from the UI later if you prefer.

---

## 2. Checklist before you start training

- [ ] MongoDB is running (local or Atlas) and `.env` has correct `CITY_MONGO_URI` / `CITY_MONGO_DB` (or Sim DB vars).
- [ ] Data is present:
  - [ ] **meter_readings** (with `ts`, `kwh`, `zone_id`; and optionally `household_id` for Autoencoder).
  - [ ] **zones** and **grid_edges** (for GNN).
  - [ ] Optionally **households** (for ingest_real_data distribution).
- [ ] `pip install -r requirements.txt` has been run.
- [ ] (Optional) GPU available and TensorFlow sees it (`python -c "import tensorflow as tf; print(tf.config.list_physical_devices('GPU'))"`).

---

## 3. What to run: train all models

Training is **one-time** (or re-run when you want to refresh weights). After training, models are saved to disk; the app only does **inference** on new data (no retraining in the hot path).

### 3.1 Option A: Run a single “train all” script

From project root:

```bash
python -m src.models.train_all
```

This runs, in order: **TFT (40 min cap)** → **GNN** → **Autoencoder** → **ARIMA**. Optionally **LSTM** (for comparison) – see script or env flag.

### 3.2 Option B: Run each model yourself

Run in this order (so any shared data/DB state is ready):

1. **TFT** (demand forecast, 40 min cap):
   ```bash
   python -m src.models.tft_demand_forecast
   ```
2. **GNN** (zone risk):
   ```bash
   python -m src.models.gnn_risk_scoring
   ```
3. **Autoencoder** (anomaly detection):
   ```bash
   python -m src.models.autoencoder_anomaly
   ```
4. **ARIMA** (demand, statistical):
   ```bash
   python -m src.models.arima_demand_forecast
   ```
5. **LSTM** (optional, comparison only):
   ```bash
   python -m src.models.lstm_demand_forecast
   ```

---

## 4. Knowledge graph (Neo4j)

The **knowledge graph** in this project is Neo4j. It is **not** trained like TFT/GNN. It is **synced** from MongoDB (e.g. `processed_zone_data`, zones, edges). So you don’t “train” the knowledge graph; you ensure MongoDB has the right data and the sync job (or API) runs. No extra “training step” for the KG.

---

## 5. After training: what’s ready

| Model | Saved artifact(s) | Use at inference |
|-------|--------------------|------------------|
| TFT | `tft_demand_model.keras`, `tft_scaler.pkl`, `tft_config.json` | Load model + scaler; run on new data. |
| GNN | `gnn_risk_model.keras` | Load model; run on new zone/edge data. |
| Autoencoder | `autoencoder_anomaly_model.keras`, `anomaly_threshold.npy` | Load model + threshold; run on new readings. |
| ARIMA | `arima_demand_model.pkl` (or similar) | Load model; run on new series. |
| LSTM (optional) | `lstm_demand_model.keras` | Load model; run on new data (comparison only). |

All of these are **pre-trained and ready**: you only need to **give new data** and run inference; no retraining required unless you choose to refresh models.

---

## 6. Summary: are requirements already completed?

- **Code and dependencies:** Yes, in the repo; you only need `pip install -r requirements.txt`.
- **MongoDB and data:** **You** must ensure MongoDB is running and populated (seed + ingest, or Sim DB with seeded data).
- **GPU:** Optional; recommended for TFT/LSTM/GNN/Autoencoder.
- **LSTM:** Optional; only for comparison with TFT. You can skip it or remove it from the app later.

If something above is unclear (e.g. which DB to use, or whether to keep LSTM), say what you prefer and we can adjust the steps or the train-all script.
