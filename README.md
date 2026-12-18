# Gym Track

A small workout tracker for iPhone, built as an installable web app (no App Store).

- Start an Upper body, Glutes or Legs workout, add exercises from your list or the 760+ exercise library, or create your own (image/GIF, equipment, main and secondary muscles).
- Each exercise has a notes field and a set table (set, kg, reps) with last time's numbers shown as hints.
- After saving: muscles trained, grouped, with the exercises for each, and a comparison with last time.
- Insights per workout type: progress by exercise, muscles per workout, front/back of leg or push/pull balance, workload.
- Data lives on the phone (IndexedDB). Use **Backup** on the Workouts tab to export/import a JSON file.

## Install on iPhone
Open the GitHub Pages URL in **Safari** → Share → **Add to Home Screen**. It then opens full-screen and works offline.

## Files
- `index.html`, `styles.css`, `app.js` — the app (plain JS, no build step)
- `sw.js`, `manifest.json`, `icons/` — offline cache and home-screen install
- `data/library.js` — exercise library generated from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain)
- `data/seed.js` — your exercises and past workouts (Nov–Dec 2026), loaded on first launch
- `img/` — animated GIFs for your exercises: line drawings from [Everkinetic](https://github.com/everkinetic/data) (CC BY-SA 4.0) with a muscle map added (main muscles red). These GIFs are shared under CC BY-SA 4.0.
- `data/bodymap.js` — front/back muscle map used in the app

After changing app files, bump `VERSION` in `sw.js` so phones pick up the update.
