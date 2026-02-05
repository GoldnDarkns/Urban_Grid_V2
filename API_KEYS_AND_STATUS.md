# API Keys & External APIs — Status and What You Need

This document lists **all external APIs** the app uses, whether they have keys in code/env, and **which keys you need to provide** for full functionality.

---

## 1. Backend health (no key)

| API | Purpose | Key needed? | Status |
|-----|---------|-------------|--------|
| `GET /api/health` | Backend health check | No | Works if backend is running |

---

## 2. External APIs used during city processing

These are called by the **backend** when you select a city and run "Process" (weather, AQI, traffic, population, EIA, 311).

### Weather — OpenWeatherMap

| Item | Value |
|------|--------|
| **Env var** | Not used; key is in code |
| **Key in code** | `backend/services/weather_service.py` — `OPENWEATHER_API_KEY` |
| **Get key** | https://openweathermap.org/api — free tier |
| **If missing** | Fallback: `weather_fallback.py` uses local CSV (US city temps) |
| **You need to provide?** | Only if you want live weather; otherwise fallback is used |

---

### Air quality — AirVisual (IQAir)

| Item | Value |
|------|--------|
| **Env var** | Not used; key is in code |
| **Key in code** | `backend/services/aqi_service.py` — `AIRVISUAL_API_KEY` |
| **Get key** | https://www.iqair.com/air-quality-data-api |
| **If missing** | Synthetic AQI or Kaggle CSV fallback |
| **You need to provide?** | Only if you want live AQI; otherwise synthetic/fallback |

---

### Traffic — TomTom

| Item | Value |
|------|--------|
| **Env var** | `TOMTOM_API_KEY` (optional; default key in code) |
| **Key in code** | `backend/services/traffic_service.py` — default `TOMTOM_API_KEY` |
| **Get key** | https://developer.tomtom.com/ |
| **If missing** | Fallback: `traffic_fallback.py` (synthetic traffic) |
| **You need to provide?** | Only if you want live traffic; set `TOMTOM_API_KEY` in `.env` |

---

### Population — Census (Census.gov)

| Item | Value |
|------|--------|
| **Env var** | Not used; key is in code |
| **Key in code** | `backend/services/population_service.py` — hardcoded key |
| **Get key** | https://api.census.gov/data.html (request a key) |
| **You need to provide?** | Only if Census blocks the default; replace in code or add env |

---

### Energy — EIA (Energy Information Administration)

| Item | Value |
|------|--------|
| **Env var** | `EIA_API_KEY` (optional; default key in code) |
| **Key in code** | `backend/services/eia_service.py` — `EIA_API_KEY` default |
| **Get key** | https://www.eia.gov/opendata/register.php |
| **If missing** | Fallback: `eia_fallback.py` (local XLS files) |
| **You need to provide?** | Only if EIA rejects the default; set `EIA_API_KEY` in `.env` |

---

### 311 / City services — NYC and others

| Item | Value |
|------|--------|
| **Env var** | `NYC_311_API_KEY` (optional; default key in code for NYC) |
| **Key in code** | `backend/services/city311_service.py` — default for NYC Public API |
| **Get key** | NYC: https://api-portal.nyc.gov/ — other cities use open Socrata (no key) |
| **You need to provide?** | Only for NYC if the default key is revoked; set `NYC_311_API_KEY` in `.env` |

---

### Kaggle (AQI dataset fallback)

| Item | Value |
|------|--------|
| **Env var** | `KAGGLE_USERNAME`, `KAGGLE_KEY` |
| **Get key** | https://www.kaggle.com/settings → Create API token (JSON with username + key) |
| **If missing** | AQI uses AirVisual or synthetic; Kafka producer may skip Kaggle streaming |
| **You need to provide?** | Only if you use Kaggle AQI streaming; set both in `.env` |

---

## 3. AI / Voice (optional features)

### AI recommendations — OpenRouter or Mistral

| Item | Value |
|------|--------|
| **Env var** | `OPENROUTER_API_KEY` and/or `MISTRAL_API_KEY` |
| **Get keys** | OpenRouter: https://openrouter.ai/ — Mistral: https://www.mistral.ai/ |
| **If missing** | AI Recommendations page shows: "No AI API key set..." |
| **You need to provide?** | **Yes**, if you want AI-generated recommendations. Set at least one in `.env`. |

### Voice (Scenario Console) — Deepgram

| Item | Value |
|------|--------|
| **Env var** | `DEEPGRAM_API_KEY` |
| **Get key** | https://deepgram.com/ |
| **If missing** | Voice tab shows "Voice is not configured. Set DEEPGRAM_API_KEY" |
| **You need to provide?** | **Yes**, only if you use voice input/speech; set in `.env` |

---

## 4. Internal / no key

These are **your own backend** or databases; no external API key:

- **MongoDB** — `MONGO_URI` (and `CITY_MONGO_URI`, `SIM_MONGO_URI` if overridden)
- **Neo4j** — `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` (or `NEO4J_AUTH`)
- **Kafka** — `KAFKA_BOOTSTRAP_SERVERS`
- All routes under `/api/*` (data, analytics, city, models, etc.) — they use the above services and external APIs listed above.

---

## Summary: keys you might need to provide

| Key | Used for | Where to set |
|-----|----------|--------------|
| **OPENROUTER_API_KEY** or **MISTRAL_API_KEY** | AI recommendations | `.env` |
| **DEEPGRAM_API_KEY** | Voice (Scenario Console) | `.env` |
| **EIA_API_KEY** | Live EIA energy data (optional) | `.env` |
| **TOMTOM_API_KEY** | Live traffic (optional) | `.env` |
| **NYC_311_API_KEY** | NYC 311 (optional) | `.env` |
| **KAGGLE_USERNAME** + **KAGGLE_KEY** | Kaggle AQI (optional) | `.env` |

OpenWeather and AirVisual currently use keys in code; if they rate-limit or revoke, you can move them to env (e.g. `OPENWEATHER_API_KEY`, `AIRVISUAL_API_KEY`) and update the services to read from `os.getenv(...)`.

---

## Quick check: are backend APIs responding?

From the project root (with backend running):

```powershell
# Health
Invoke-RestMethod -Uri "http://localhost:8000/api/health" -Method Get

# If frontend is behind Nginx (Docker): use port 80 and /api prefix
Invoke-RestMethod -Uri "http://localhost/api/health" -Method Get
```

If you use Docker, the frontend proxies `/api` to the backend, so `http://localhost/api/health` is the one to use.
