# Where Are the Changes? — Exact Locations & How to See Them

After `docker-compose build frontend --no-cache` succeeds, you must **restart the containers** so the app uses the new image. Then open the app and do a **hard refresh**.

---

## Step 1: Use the new frontend image

From the project folder run:

```powershell
cd "d:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main"
docker-compose up -d --force-recreate frontend
```

`--force-recreate` makes Docker replace the frontend container with one built from the image you just built.

---

## Step 2: Open the app and hard refresh

1. In your browser go to: **http://localhost** (port 80).
2. Hard refresh so the browser doesn’t use cache:
   - **Ctrl + Shift + R** (Windows)
   - or **Ctrl + F5**

---

## Step 3: Confirm you’re on the new build

1. Press **F12** to open Developer Tools → **Console** tab.
2. You should see a **green** message:
   ```
   Urban Grid Management System — latest build (DotFlow loader + Tron background + page cache)
   ```
3. If you see that, the new code is running. If not, the browser may still be using an old cached bundle — try an **Incognito/Private** window and open http://localhost again.

---

## Where each change lives (in the repo)

### 1. Mouse‑reactive background (Tron)

- **Used in:** `frontend/src/App.jsx` (line ~36: `<TronBackground />`).
- **Component:** `frontend/src/components/TronBackground.jsx`.
- **What you see:** Grid lines and glowing dots that **move when you move the mouse** (perspective grid + particles).

### 2. DotFlow loading animation (replaces spinner)

- **Wrapper:** `frontend/src/components/DotFlowLoader.jsx`.
- **UI pieces:** `frontend/src/components/ui/DotLoader.jsx`, `frontend/src/components/ui/DotFlow.jsx`, `frontend/src/components/ui/dotFlowFrames.js`.
- **Used in:** Data, Analytics, Cost, TFT, LSTM, GNN, Autoencoder, CityMap, Insights, AI Recommendations, Admin Data, Admin Queries, Live Stream, Model Comparison, Advanced Analytics, City Select, City Processing Modal.
- **What you see:** When a page is **loading**, you get the **dot‑grid animation** and text like “Loading data…”, “Calculating…”, “Loading model…”, etc., instead of a plain spinner.
- **How to trigger:** Click **Data** or **Analytics** in the top nav, then press **F5** to refresh that page — while it loads you should see the DotFlow animation.

### 3. Page cache (data stays when switching tabs)

- **Context:** `frontend/src/context/PageDataCache.jsx`.
- **Used in:** Data, Analytics, Cost (and their Refresh buttons).
- **What you see:** After loading Data or Analytics for a city, if you switch to another tab (e.g. Home) and then back to Data or Analytics, the **same data stays** until you click **Refresh** on that page.

---

## Quick checklist

| Step | Command / Action |
|------|-------------------|
| 1 | `docker-compose up -d --force-recreate frontend` |
| 2 | Open **http://localhost** |
| 3 | **Ctrl + Shift + R** (hard refresh) |
| 4 | F12 → Console → look for the **green** “latest build” message |
| 5 | Move the mouse → background grid/dots should react |
| 6 | Click **Data** → refresh (F5) → see DotFlow while loading |

If you’ve done step 1 and still don’t see the green message or the new behavior, try opening http://localhost in a **new Incognito/Private** window after the hard refresh.
