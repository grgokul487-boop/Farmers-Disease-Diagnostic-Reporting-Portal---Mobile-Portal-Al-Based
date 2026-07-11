const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'db.json');

function seedIfMissing() {
  if (fs.existsSync(DB_PATH)) return;
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const seed = {
    farmer: {
      id: 1,
      name: 'Ravi Murugan',
      district_en: 'Thanjavur district',
      district_ta: 'தஞ்சாவூர் மாவட்டம்',
      acres: 3.2,
      crops: ['tomato', 'brinjal']
    },
    scans: [
      {
        id: 's1001',
        farmerId: 1,
        cropId: 'brinjal',
        diseaseId: 'brinjal_healthy',
        confidence: 91,
        band: 'healthy',
        createdAt: now - 1 * day
      },
      {
        id: 's1002',
        farmerId: 1,
        cropId: 'chilli',
        diseaseId: 'chilli_leaf_curl',
        confidence: 78,
        band: 'moderate',
        createdAt: now - 2 * day
      }
    ],
    reports: [
      {
        id: 'r2001',
        farmerId: 1,
        farmerName: 'Ravi Murugan',
        cropId: 'chilli',
        diseaseId: 'chilli_leaf_curl',
        confidence: 78,
        band: 'moderate',
        status: 'review',
        note: '',
        createdAt: now - 2 * day
      }
    ],
    community: [
      {
        id: 'c3001',
        farmerName: 'Selvi K.',
        distanceKm: 1.4,
        cropId: 'paddy',
        diseaseId: 'paddy_blast',
        status: 'confirmed',
        createdAt: now - 1 * day
      },
      {
        id: 'c3002',
        farmerName: 'Murugesan P.',
        distanceKm: 3.1,
        cropId: 'cotton',
        diseaseId: 'cotton_whitefly',
        status: 'review',
        createdAt: now - 3 * day
      },
      {
        id: 'c3003',
        farmerName: 'Lakshmi N.',
        distanceKm: 4.0,
        cropId: 'tomato',
        diseaseId: 'tomato_late_blight',
        status: 'confirmed',
        createdAt: now - 4 * day
      },
      {
        id: 'c3004',
        farmerName: 'Kannan S.',
        distanceKm: 3.8,
        cropId: 'tomato',
        diseaseId: 'tomato_late_blight',
        status: 'confirmed',
        createdAt: now - 5 * day
      }
    ]
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2));
}

function read() {
  seedIfMissing();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function write(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

module.exports = { read, write };
