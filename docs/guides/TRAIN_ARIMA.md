# Training ARIMA Model

## Why Train It?

For a fair comparison with TFT and LSTM, **ARIMA should be trained on the same MongoDB data**. Currently:
- ✅ LSTM: Trained on MongoDB data
- ✅ TFT: Trained on MongoDB data
- ❌ ARIMA: Not trained (theoretical metrics until you run the script)

## Installation

```bash
pip install statsmodels
```

Or update your requirements:

```bash
pip install -r requirements.txt
```

## Training Instructions

### Train ARIMA Model

```bash
python -m src.models.arima_demand_forecast
```

This will:
- Fetch the same MongoDB data as LSTM/TFT
- Find optimal ARIMA parameters (p, d, q)
- Train on 80% of data, test on 20%
- Calculate real RMSE, MAE, R², MAPE
- Save model to `src/models/arima_demand_model.pkl`
- Save metrics to `src/models/arima_metrics.json`
- Create visualization: `src/models/arima_predictions.png`

## After Training

1. **Backend will automatically detect** the trained model and metrics
2. **Model Comparison page** will show **REAL metrics** for ARIMA
3. TFT, LSTM, and ARIMA will be compared on the same data

## Notes

- ARIMA training is fast (usually < 10 seconds)
- Uses the same 80/20 train/test split as LSTM/TFT for fair comparison
- Model is saved so you don't need to retrain every time
