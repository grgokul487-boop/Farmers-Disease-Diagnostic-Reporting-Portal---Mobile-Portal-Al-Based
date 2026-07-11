const express = require('express');
const multer = require('multer');
const path = require('path');

const store = require('./store');
const { diagnose, diseaseData } = require('./diagnose');

const app = express();
const PORT = process.env.PORT || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function findDiseaseMeta(cropId, diseaseId) {
  const crop = diseaseData.find(c => c.crop_id === cropId);
  if (!crop) return null;
  return crop.diseases.find(d => d.id === diseaseId) || null;
}

// ---------- crops list (for the crop picker) ----------
app.get('/api/crops', (req, res) => {
  res.json(diseaseData.map(c => ({ crop_id: c.crop_id, crop_en: c.crop_en, crop_ta: c.crop_ta })));
});

// ---------- farmer profile ----------
app.get('/api/farmer', (req, res) => {
  const db = store.read();
  res.json(db.farmer);
});

// ---------- diagnose an uploaded leaf photo ----------
app.post('/api/diagnose', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    const cropId = req.body.cropId || 'tomato';

    const result = await diagnose(req.file.buffer, cropId);

    const db = store.read();
    const scan = {
      id: 's' + Date.now(),
      farmerId: db.farmer.id,
      cropId: result.cropId,
      diseaseId: result.disease.id,
      confidence: result.confidence,
      band: result.band,
      createdAt: Date.now()
    };
    db.scans.unshift(scan);
    db.scans = db.scans.slice(0, 50);
    store.write(db);

    res.json({ scanId: scan.id, ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Diagnosis failed. Please try another photo.' });
  }
});

// ---------- recent scans for the logged-in farmer ----------
app.get('/api/scans', (req, res) => {
  const db = store.read();
  const scans = db.scans
    .filter(s => s.farmerId === db.farmer.id)
    .slice(0, 10)
    .map(s => ({ ...s, meta: findDiseaseMeta(s.cropId, s.diseaseId) }));
  res.json(scans);
});

// ---------- file a report to the agri officer ----------
app.post('/api/reports', (req, res) => {
  const { scanId, cropId, diseaseId, confidence, band, note } = req.body;
  const db = store.read();

  const report = {
    id: 'r' + Date.now(),
    farmerId: db.farmer.id,
    farmerName: db.farmer.name,
    scanId: scanId || null,
    cropId,
    diseaseId,
    confidence,
    band,
    status: 'open',
    note: note || '',
    createdAt: Date.now()
  };
  db.reports.unshift(report);
  store.write(db);

  res.json({ ...report, meta: findDiseaseMeta(cropId, diseaseId) });
});

// ---------- farmer's own reports ----------
app.get('/api/reports', (req, res) => {
  const db = store.read();
  const reports = db.reports
    .filter(r => r.farmerId === db.farmer.id)
    .map(r => ({ ...r, meta: findDiseaseMeta(r.cropId, r.diseaseId) }));
  res.json({
    reports,
    stats: {
      totalScans: db.scans.filter(s => s.farmerId === db.farmer.id).length,
      sentToOfficer: reports.length
    }
  });
});

// ---------- community reports nearby (seeded demo neighbours) ----------
app.get('/api/reports/community', (req, res) => {
  const db = store.read();
  const community = db.community
    .slice()
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map(c => ({ ...c, meta: findDiseaseMeta(c.cropId, c.diseaseId) }));
  res.json(community);
});

// ---------- district advisory, computed from recent reports + seasonal watchlist ----------
app.get('/api/advisory', (req, res) => {
  const db = store.read();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const recent = [...db.reports, ...db.community].filter(r => r.createdAt >= sevenDaysAgo);
  const tally = {};
  recent.forEach(r => {
    const key = r.cropId + '::' + r.diseaseId;
    tally[key] = (tally[key] || 0) + 1;
  });

  const alerts = Object.entries(tally)
    .filter(([, count]) => count >= 2)
    .map(([key, count]) => {
      const [cropId, diseaseId] = key.split('::');
      return { cropId, diseaseId, count, meta: findDiseaseMeta(cropId, diseaseId) };
    })
    .filter(a => a.meta && a.meta.band !== 'healthy')
    .sort((a, b) => b.count - a.count);

  const watchlist = [];
  diseaseData.forEach(crop => {
    crop.diseases.forEach(d => {
      if (d.watch) {
        watchlist.push({
          cropId: crop.crop_id,
          crop_en: crop.crop_en,
          crop_ta: crop.crop_ta,
          meta: d
        });
      }
    });
  });

  res.json({ alerts, watchlist });
});

app.listen(PORT, () => {
  console.log(`FieldGuard AI server running at http://localhost:${PORT}`);
});
