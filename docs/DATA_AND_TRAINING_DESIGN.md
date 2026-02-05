# Data and Training Design: Real Data Only, Local MongoDB

## 1. Why Sim DB Was Used (Historical)

- **Sim DB** (MongoDB Atlas / `SIM_MONGO_URI`) was used for:
  1. **Simulator UI** – The "Simulated" mode of the website: demo data, pre-seeded zones/households/meter_readings so users can explore the app without live APIs.
  2. **Model training** – Training scripts (LSTM, TFT, ARIMA, Autoencoder, GNN) read `meter_readings` from the same DB. That DB was filled by **seed scripts** (e.g. `seed_core`, `seed_timeseries`) and optionally **ingest_real_data** (CSVs). So training was tied to Sim DB.

- **Problem:** Training on simulated or mixed data causes inaccuracies. The goal is to train on **real data from APIs and your CSV fallbacks**, stored in **local MongoDB (City DB)**, and keep models **pre-trained** so when new API data comes in we only run **inference** with existing weights.

---

## 2. Intended Architecture: Real Data → Local MongoDB → Train Once → Inference Only

| Step | What happens |
|------|----------------|
| **1. Ingest** | Live APIs (Weather, AQI, Traffic, EIA power demand, 311) and CSV fallbacks → stored in **local MongoDB (City DB)**. Kafka consumer and DataProcessor write to City DB: `raw_weather`, `raw_aqi`, `raw_traffic`, `raw_power_demand`, `weather_data`, `aqi_data`, `traffic_data`, `processed_zone_data`. Demand series for training can come from EIA over time + **ingest_real_data** (power CSV) writing into City DB. |
| **2. Demand series in City DB** | To train demand models we need a time series of demand (kWh). Options: (a) Run **ingest_real_data --target city** with your power CSV so it writes `meter_readings` into City DB (requires zones/households in City DB first – e.g. **seed_core --target city**). (b) Over time, EIA + Kafka write `raw_power_demand`; we can build an hourly demand series from that into a collection training scripts read from. |
| **3. Train once** | Training scripts (LSTM, TFT, TCN, etc.) read from **City DB** (local MongoDB), train on real API/CSV data, and save weights to disk (e.g. `src/models/tft_demand_model.keras`). |
| **4. Inference only** | When new API data arrives, DataProcessor (or model endpoints) **load the saved weights** and run **inference only**. No retraining on the fly. |

- **Sim DB** is used **only for the Simulator part of the website** (demo mode with pre-seeded Atlas data). It is **not** used for training.

---

## 3. What Changed in Code

- **Training DB:** Training scripts use **City DB** when available (local MongoDB). Env `TRAIN_ON_CITY_DB=1` (or unset, default) → prefer City DB; `TRAIN_ON_CITY_DB=0` → use Sim DB (e.g. for legacy/demo).
- **Ingest:** `ingest_real_data` supports `--target city` so your CSV data is written to City DB. Run **seed_core --target city** first if you need zones/households in City DB for that ingestion.
- **Seed:** `seed_core` supports `--target city` to create zones/households/policies in City DB (for use with ingest_real_data --target city).

---

## 4. Transfer Learning vs Full TFT vs TCN

- **Pre-trained weights you want:** Train once on real data (City DB) → save `.keras`/`.pkl`. When new API data comes in, **load those weights and run inference**. That is **not** transfer learning; that’s just normal “train once, infer many times.”

- **Transfer learning** = starting from a **pre-trained model** (e.g. a large time-series model trained elsewhere), then **fine-tuning** on your API/CSV data in City DB. Use it if you have **very little** real data; otherwise training TCN or full TFT from scratch on your real data is simpler and often enough.

- **Full TFT** = full Temporal Fusion Transformer (variable selection, gating, quantile heads). Best when you need **interpretability** (which variable matters, which time steps). Can reach high accuracy with good features and data.

- **TCN** = Temporal Convolutional Network. Often **better raw accuracy** and faster training than LSTM; good for hitting >80% accuracy/confidence with less tuning. Less interpretable than TFT.

- **Recommendation:** Train **TCN or full TFT** on real data in City DB; save weights; use **inference only** when new API data arrives. Add transfer learning only if you have very little data and want to lean on an external pre-trained model.

---

## 5. Do We Need More Data?

**Current live streams (4–5 types):**

- **power_demand** (EIA, state-level)
- **aqi_stream** (weather + AQI)
- **traffic_events**
- **grid_alerts**
- **incident_text** (311)

So we have: **weather, AQI, traffic, power demand, grid alerts, incidents.**

**For demand forecasting accuracy, we are not missing a vital *type*:** weather (temp), AQI, traffic, and demand are the main drivers. To make the product more accurate:

- **More history:** More days/weeks of real API + CSV data in City DB → better training. Prioritize this.
- **Humidity:** Often in weather APIs but not always exposed; add if available (helps cooling/heating demand).
- **Solar irradiance:** Useful if you have solar generation or solar-driven demand; add if available.
- **Zone-level demand:** We have state-level EIA; zone-level demand (e.g. from utilities or estimates) would improve zone-level forecasts.
- **Calendar/events:** Holidays, events can help; optional.

So: **we don’t need more *stream types* for a first solid version**, but **more volume and history** of the same streams (and humidity/solar if easy) will improve accuracy.

---

## 6. Quick start: train on real data (local MongoDB)

1. **Start local MongoDB** (e.g. `mongod` or Docker) and set `CITY_MONGO_URI` / `CITY_MONGO_DB` in `.env` if needed (defaults: `mongodb://localhost:27017`, `urban_grid_city`).

2. **Seed City DB** with zones and households (needed for ingest_real_data):
   ```bash
   python -m src.db.seed_core --target city
   ```

3. **Ingest your real data (CSVs)** into City DB:
   ```bash
   python -m src.db.ingest_real_data --target city --hours 720
   ```
   (Put power CSV in `data/household_power_consumption.txt` or pass `--power-file`.)

4. **Train models** (they use City DB by default via `TRAIN_ON_CITY_DB=1`):
   ```bash
   python -m src.models.tft_demand_forecast
   python -m src.models.lstm_demand_forecast
   python -m src.models.arima_demand_forecast
   # etc.
   ```

5. **Inference only** when new API data arrives: backend loads the saved `.keras`/`.pkl` and runs inference; no retraining.

To force training on Sim DB (e.g. demo): `TRAIN_ON_CITY_DB=0 python -m src.models.tft_demand_forecast`.
