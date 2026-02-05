# Model Training, Inference, and Data Flow

**Purpose:** Single reference for how data is ingested, how models are trained, how output is served, and how/when models get retrained. Also clarifies city processing vs. page reads so pages show already-processed data without re-running processing.

---

## 1. Data ingestion

### 1.1 Simulated mode (MongoDB Atlas / Sim DB)

- **Source:** Seeded and/or ingested into Sim DB (`meter_readings`, `air_climate_readings`, `zones`, `grid_edges`, etc.).
- **How:** Run once (or on schedule):
  - `python -m src.db.seed_core --reset`
  - `python -m src.db.seed_timeseries --days 7` (or `ingest_real_data` for real CSVs)
- **Used for:** Training scripts (LSTM, TFT, Autoencoder, GNN, ARIMA) read from Sim DB (e.g. `meter_readings`) to train. Model **prediction** endpoints (TFT/LSTM) also read from Sim DB for inference when serving the model pages.

### 1.2 City Live mode (select city → process once)

- **Trigger:** User selects a city (e.g. Los Angeles) in the UI → backend:
  1. `POST /api/city/select/{city_id}` — sets current city, writes zones to City DB.
  2. Starts **BackgroundProcessor** (runs every 5 min).
  3. Optionally the UI also calls `POST /api/city/process/all` once so the first run happens immediately (depending on CitySelector flow).
- **What runs:** `DataProcessor.process_all_zones()` (or `process_from_kafka_raw()` if Kafka raw_* data exists):
  - For **each zone:** calls **live APIs** (Weather, AQI, Traffic) — or uses **fallbacks** (Kaggle AQI, US_City_Temp, etc.) on failure.
  - **Does not load** TFT/LSTM/Autoencoder/GNN `.keras` files. Uses **lightweight heuristics** only:
    - Demand: `avg_demand × temp_factor` (no Keras).
    - Anomaly: z-score on recent readings.
    - Risk: rule-based from risk_score thresholds.
  - Writes one document per zone to **City DB**: `processed_zone_data`, `weather_data`, `aqi_data`, `traffic_data`, and creates `alerts` from thresholds.
- **Result:** All data for the selected city is **already in MongoDB** (City DB). No model training happens here.

---

## 2. How models are trained (offline, one-time or scheduled)

Training is **not** triggered by selecting a city or by opening a page. It is **offline** and manual (or cron).

| Step | What happens |
|------|----------------|
| **Input** | Training scripts read from **Sim DB** (e.g. `meter_readings` for LSTM/TFT, plus zones/grid for GNN). |
| **Scripts** | Run on your machine or a job runner: |
| | `python -m src.models.lstm_demand_forecast` |
| | `python -m src.models.tft_demand_forecast` |
| | `python -m src.models.autoencoder_anomaly` |
| | `python -m src.models.gnn_risk_scoring` |
| | `python -m src.models.arima_demand_forecast` |
| **Output** | Each script writes to disk: `.keras` (or `.pkl` for ARIMA), plus optional `.json` metrics and `.png` plots. |
| **Location** | `src/models/` (e.g. `tft_demand_model.keras`, `lstm_demand_model.keras`). |

So: **ingestion** (seed/ingest) → **training scripts** read Sim DB → **save model files**. No automatic training when you select a city.

---

## 3. How output is given (inference and display)

### 3.1 City processing output (what you see on Data, Analytics, etc.)

- **Source:** City DB collections populated during **city processing** (see 1.2).
- **Pages (Data, Analytics, Advanced Analytics, AI Recs, Cost, etc.):** They **only read** from the backend. They call APIs such as:
  - `GET /api/data/status`, `GET /api/city/processed-data`, `GET /api/analytics/...`, etc.
- **Backend:** Reads from **MongoDB (City DB)** — `processed_zone_data`, `weather_data`, `aqi_data`, `alerts`, etc. **No processing is re-run** when you open a tab; the backend just returns already-stored data.
- So: **Select city once → process once → all tabs show that stored data.** Tabs do not trigger `process_all_zones` again.

### 3.2 Model pages (TFT, LSTM, Autoencoder, GNN, Model Comparison)

- **TFT / LSTM predictions:**  
  - Frontend calls `GET /api/models/tft/prediction` or `GET /api/models/lstm/prediction` (optional `city_id`, `zone_id`).  
  - Backend loads the **saved .keras model** once (cached in memory), reads from Sim DB `meter_readings` (and optional `model_outputs` cache), runs **inference only**, returns JSON.  
  - **No training** happens in the API.
- **Autoencoder / GNN:**  
  - Detail endpoints return metadata and (where implemented) may run inference; same idea: **load saved model, infer, return**. No training in the hot path.
- **Model overview / metrics:**  
  - From `GET /api/models/overview` — backend reads `.json` metrics or defaults; does not load `.keras` for that endpoint.

So: **output** = either **precomputed data in MongoDB** (city processing) or **on-demand inference** from saved models (model pages). No retraining when you view a page.

---

## 4. How models get retrained

- **Automatic retraining:** There is **none**. The system does not retrain when you select a city, open a tab, or on a timer.
- **Manual retraining:** You run the same training scripts again after updating data or when you want a fresh model:
  - e.g. after `seed_timeseries` or new ingest:  
    `python -m src.models.tft_demand_forecast`  
    `python -m src.models.lstm_demand_forecast`  
    etc.
- **Optional:** You could run these scripts on a schedule (cron or pipeline) to retrain periodically; that is not built into the app today.

---

## 5. End-to-end flow summary

| Stage | What happens | Where |
|-------|----------------|------|
| **Ingestion (Sim)** | seed_core, seed_timeseries, ingest_real_data → Sim DB | One-time / manual |
| **Ingestion (City)** | User selects city → process_all_zones (APIs + fallbacks + heuristics) → City DB | On city select + every 5 min (BackgroundProcessor) |
| **Training** | Scripts read Sim DB → train → save .keras / .pkl | Offline (manual or cron) |
| **Output (city data)** | Pages call APIs → backend reads City DB → returns JSON | Every page load (read-only) |
| **Output (model preds)** | Model pages call prediction APIs → backend loads .keras, runs inference → returns JSON | On demand (inference only) |
| **Retraining** | Run training scripts again when you want new weights | Manual (or your own schedule) |

---

## 6. Clarifications for “no re-processing on tabs”

- **Selecting a city** runs processing **once** (and BackgroundProcessor every 5 min). That’s the only place that calls `process_all_zones` (or Kafka path).
- **Data, Analytics, Advanced Analytics, AI Recs, Cost, etc.** do **not** call `process/all` or `process_all_zones`. They only call **read** endpoints (`getStatus`, `getProcessedData`, `getHourlyDemand`, etc.). So they **always show already-processed data** from the last run; they never trigger processing again.
- If you don’t see updated data after a new processing run, that’s a **caching/refresh** concern on the frontend (see below): we keep a **page data cache** so that when you switch tabs and come back, you see the last fetched data until you click **Refresh**.

See **frontend PageDataCache** and **Refresh** behavior in the codebase for how tab switching and refresh are handled.
