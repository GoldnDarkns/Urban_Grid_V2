# Run the Website (After Training)

Use this after models are trained and you want to see the site with TFT, GNN, Autoencoder, and ARIMA in action.

---

## Does new API data improve accuracy?

**Yes.** The models are **trained once** and then used for **inference**:

- **TFT & ARIMA** – Demand forecasts use **recent time-series from MongoDB** (e.g. last hours/days). When the **kafka-producer** fetches live APIs and the **kafka-consumer** writes to MongoDB, that new data becomes the **input** to the next prediction. So forecasts reflect **current** conditions (real demand, weather, AQI).
- **GNN** – Zone risk scores use zones, grid edges, and **aggregated metrics** (demand, AQI, alerts) from MongoDB. New API data updates those metrics, so risk scores stay **up to date**.
- **Autoencoder** – Anomaly detection scores **new readings** against the learned pattern. Ingested API data is what gets scored, so anomalies are detected on **live** data.

So: **ingesting new data from the APIs does not retrain the models**, but it **does** feed them fresher input, so you get **more accurate and up-to-date** results.

---

## Option 1: Run with Docker (recommended)

Runs backend, frontend, MongoDB, Neo4j, Kafka, producer, and consumer together.

### 1. Prerequisites

- **Docker Desktop** installed and running.
- Project folder is the one that contains `docker-compose.yml` and your trained `src/models/` (e.g. `tft_demand_model.keras`, `gnn_risk_model.keras`, etc.).

### 2. First-time setup

```powershell
cd "D:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main"

# Create .env from example (if not already done)
copy .env.example .env

# Optional: edit .env to set SIM_MONGO_URI / CITY_MONGO_URI if you use Atlas
```

### 3. Build and start

```powershell
docker-compose up --build
```

- First run can take several minutes (builds images; backend image includes your `src/` and trained models).
- When you see the backend healthy and frontend up, open: **http://localhost** (frontend) or **http://localhost:8000** (API).

### 4. Seed DB (first time with fresh MongoDB)

If MongoDB in Docker is empty, seed and ingest so the app has data:

```powershell
# In another terminal, run inside the backend container (or with local Python + MONGO_URI=mongodb://localhost:27017)
docker-compose exec backend python -m src.db.seed_core --target sim
docker-compose exec backend python -m src.db.ingest_real_data --target sim
```

Then reload the site. The **kafka-producer** and **kafka-consumer** will keep writing new API data into MongoDB; the backend will use that data for predictions.

### 5. Stop

```powershell
# If you started with docker-compose up --build (foreground)
Ctrl+C

# Or if running in background:
docker-compose down
```

---

## Option 2: Run locally (no Docker)

Use this if you prefer to run backend and frontend on your machine with a local (or Atlas) MongoDB.

### 1. MongoDB

- Run **MongoDB** locally (e.g. port 27017) or use **MongoDB Atlas**.
- In `.env` (or environment):
  - `MONGO_URI` or `SIM_MONGO_URI` / `CITY_MONGO_URI` = `mongodb://localhost:27017` or your Atlas URL.
  - `SIM_MONGO_DB` / `CITY_MONGO_DB` as needed.

### 2. Seed (if DB is empty)

```powershell
cd "D:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main"
python -m src.db.seed_core --target sim
python -m src.db.ingest_real_data --target sim
```

### 3. Backend

```powershell
# Same folder as above
uvicorn backend.main:app --reload --port 8000
```

Leave this running. Backend will load TFT, LSTM, etc. from `src/models/`.

### 4. Frontend

In a **second** terminal:

```powershell
cd "D:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main\frontend"
npm install
npm run dev
```

Then open **http://localhost:5173**.

### 5. Optional: live API data

To simulate live ingestion locally, you can run the Kafka producer/consumer or call the backend endpoints that write to MongoDB. With Docker, the producer and consumer do this automatically.

---

## What to try on the website

- **Analytics / Model comparison** – TFT vs LSTM demand forecasts, metrics from `tft_metrics.json` and ARIMA.
- **Risk / GNN** – Zone risk scores (if your backend exposes them) using the trained GNN.
- **Anomalies** – Autoencoder-based anomaly views if the UI has them.
- **City / mode** – Switch between Simulated and City Live if configured; in City Live, newer API data in MongoDB will drive more accurate predictions.

Your trained artifacts in `src/models/` are used by the backend at runtime; no need to retrain unless you change data or want to retrain on new City DB data later.
