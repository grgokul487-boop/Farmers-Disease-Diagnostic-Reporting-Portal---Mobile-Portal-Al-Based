# FieldGuard AI (பயிர்காவல்)

Bilingual (Tamil / English) crop disease diagnostic and reporting portal for
farmers — mobile-first frontend backed by a real Node.js API.

## Run it

```bash
npm install
npm start
```

Then open **http://localhost:3000** in a browser (resize to phone width, or
open dev tools device mode — the UI is a 412px mobile frame).

No `.env`, no external services, no API keys required. Everything runs
locally, including image analysis.

## Project structure

```
fieldguard-ai/
├── server.js          Express app + all API routes
├── diagnose.js         Image analysis / diagnosis engine
├── store.js             JSON-file persistence (no DB server needed)
├── data/
│   ├── diseases.json    Bilingual crop + disease knowledge base
│   └── db.json           Auto-created on first run (scans, reports, farmer)
└── public/
    └── index.html         Frontend (fetches everything from /api/*)
```

## How diagnosis works

There's no bundled trained model in this project — instead `diagnose.js`
does genuine pixel analysis on the uploaded photo:

1. Downsamples the image to 120x120.
2. Classifies every pixel as healthy green, or necrotic (brown/yellow/dark
   spotting), using RGB rules tuned to real leaf-symptom colour.
3. The ratio of necrotic pixels decides the severity band
   (`healthy` / `moderate` / `severe`) and a confidence score, then that
   band is matched to the right disease entry for the selected crop in
   `diseases.json`.

This is a transparent heuristic, not a trained CNN — it reacts sensibly to
real photos (a leaf with brown blotches scores a higher necrotic ratio than
a clean green one) but it will not match commercial plant-disease-ID
accuracy.

**To swap in a real model later:** replace the body of `diagnose()` in
`diagnose.js` with a call to a vision model (e.g. a fine-tuned image
classifier served via TensorFlow.js, or a hosted API), keeping the same
return shape (`{ cropId, disease, band, confidence }`) — nothing else in
the server or frontend needs to change.

## API reference

| Method | Route                    | Purpose                                        |
|--------|--------------------------|-------------------------------------------------|
| GET    | `/api/crops`             | List of supported crops (bilingual names)        |
| GET    | `/api/farmer`            | Demo farmer profile                              |
| POST   | `/api/diagnose`          | Upload a leaf photo (`image`) + `cropId` -> diagnosis |
| GET    | `/api/scans`             | Farmer's recent scans                            |
| POST   | `/api/reports`           | File a diagnosis as a report to the agri officer |
| GET    | `/api/reports`           | Farmer's own reports + stats                     |
| GET    | `/api/reports/community` | Nearby community reports (seeded demo data)      |
| GET    | `/api/advisory`          | Computed district alerts + seasonal watchlist    |

`POST /api/diagnose` expects `multipart/form-data` with fields `image`
(file) and `cropId` (one of `tomato`, `chilli`, `brinjal`, `paddy`, `cotton`).

## Data persistence

`data/db.json` is created automatically on first run, seeded with one demo
farmer (Ravi Murugan, Thanjavur district) and a couple of sample scans /
community reports so the Reports and Advisory tabs aren't empty on first
load. It's a flat JSON file — fine for a single-farmer demo or small pilot;
swap `store.js` for a real database (Postgres/SQLite) before multi-user
production use.

## Extending this

- **Multi-farmer accounts** — add real auth and key all reads/writes off a
  logged-in farmer id instead of the hardcoded `id: 1`.
- **Persisted photos** — `multer` currently keeps uploads in memory only
  (not saved to disk) for privacy; add disk/object storage if officers need
  to review the original photo.
- **Real disease model** — see the diagnosis section above.
- **Offline fallback** — the frontend is a single static page; it can be
  wrapped in a PWA service worker for low-connectivity fields.
