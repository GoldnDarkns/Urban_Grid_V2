# See the latest changes (DotFlow, Tron background, cache)

If you don't see the new loading animation or the mouse-reactive background, you're likely running an **old build**. Follow these steps.

## 1. Run the frontend from the correct folder

From a terminal:

```bash
cd "d:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main\frontend"
npm install
npm run dev
```

Then open the URL Vite prints (e.g. `http://localhost:5173`) in your browser.

## 2. Confirm you're on the latest build

- Open **Developer Tools** (F12) → **Console**.
- You should see a green message:  
  **"Urban Grid Management System — latest build (DotFlow loader + Tron background + page cache)"**
- If you don't see that message, the app is still serving an old bundle (see step 3).

## 3. If using Docker

Rebuild and restart so the frontend image includes the latest code:

```bash
cd "d:\VS Code Projects\New folder\-urban-grid-management-system-main\-urban-grid-management-system-main"
docker-compose build frontend --no-cache
docker-compose up -d
```

Then open the app URL and check the console again (step 2).

## 4. Hard refresh the page

After the dev server (or Docker) is running the new build:

- **Windows:** `Ctrl + Shift + R` or `Ctrl + F5`
- **Mac:** `Cmd + Shift + R`

## What you should see

1. **Background:** Grid and glowing dots that **react to mouse movement** (Tron-style). Move the cursor and the grid horizon and particles should shift.
2. **DotFlow loader:** When a page is loading (e.g. click **Data** or **Analytics** in the nav and wait, or refresh that page), you should see the **dot-grid animation** with text like "Loading data…" or "Calculating…" instead of a plain spinner.
3. **Page cache:** After loading Data or Analytics for a city, switch to another tab (e.g. Home) and back — the data should still be there until you click **Refresh**.

## If the background still looks static

- Make sure the **Tron** background is the one in use (current setup uses Tron, not the Neon Flow CDN).
- Move the mouse across the screen; the perspective grid and particles should respond. If they don’t, the app is still running an old build — repeat steps 1–4.
