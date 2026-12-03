import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  type ComplaintRecord,
} from './src/shared/civic.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Cache Google public JWKs for Firebase ID token verification
let cachedJwks: { keys: Array<{ kid: string; n: string; e: string; kty: string }>; expiresAt: number } | null = null;

async function getGoogleJwks() {
  if (cachedJwks && cachedJwks.expiresAt > Date.now()) {
    return cachedJwks.keys;
  }
  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase verification keys.');
  }
  const json = (await resp.json()) as {
    keys?: Array<{ kid: string; n: string; e: string; kty: string }>;
  };
  const keys = Array.isArray(json.keys) ? json.keys : [];
  cachedJwks = { keys, expiresAt: Date.now() + 1000 * 60 * 60 };
  return keys;
}

async function verifyFirebaseIdToken(token: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
    };

    const projectId = firebaseConfig.projectId;
    const nowSec = Math.floor(Date.now() / 1000);

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

    const jwks = await getGoogleJwks();
    const matchingKey = jwks.find((k) => k.kid === header.kid);
    if (!matchingKey) return null;

    const publicKey = crypto.createPublicKey({
      key: { kty: matchingKey.kty, n: matchingKey.n, e: matchingKey.e },
      format: 'jwk',
    });

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const valid = verifier.verify(publicKey, Buffer.from(sigB64, 'base64url'));
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in with Firebase to upload photographs.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const uid = await verifyFirebaseIdToken(token);
  if (!uid) {
    res.status(401).json({ error: 'Your Firebase session has expired. Please sign in again.' });
    return;
  }
  req.firebaseUid = uid;
  next();
}

// Read-only fallback demonstration records for initial visitor preview prior to admin Firestore seed
function getDemoSeedPreview(): ComplaintRecord[] {
  const now = Date.now();
  const day = 1000 * 60 * 60 * 24;
  const isoDaysAgo = (days: number) => new Date(now - days * day).toISOString();

  return [
    {
      id: 'RCC-2026-1001',
      complaintId: 'RCC-2026-1001',
      citizenId: 'demo-citizen-1',
      citizenName: 'Ramesh Verma',
      village: 'Rampur',
      category: 'Damaged Roads',
      description:
        'Deep potholes and eroded shoulder along the 300-meter stretch near Rampur Primary School make tractor and bicycle travel unsafe during morning hours.',
      photoUrl: '/src/assets/images/civic_road_repair_1796305564158.jpg',
      address: 'Main Panchayat Link Road, Near Rampur Primary School',
      latitude: 26.8467,
      longitude: 80.9462,
      priority: 'High',
      status: 'Resolved',
      assignedDepartment: 'Public Works Department',
      authorityRemarks: 'Site inspected by Junior Engineer; asphalt resurfacing and stone edging approved.',
      resolutionDetails:
        'Resurfaced 320m road section with compacted bitumen mix and cleared side drainage channel.',
      isDemo: true,
      createdAt: isoDaysAgo(26),
      updatedAt: isoDaysAgo(8),
      statusHistory: [
        {
          status: 'Reported',
          note: 'Complaint submitted with photograph and GPS coordinates.',
          changedAt: isoDaysAgo(26),
          changedBy: 'Ramesh Verma',
        },
        {
          status: 'Under Review',
          note: 'Assigned to Public Works Department for road inspection.',
          changedAt: isoDaysAgo(23),
          changedBy: 'Gram Panchayat Desk',
        },
        {
          status: 'In Progress',
          note: 'Repair crew and bitumen roller deployed at school road.',
          changedAt: isoDaysAgo(15),
          changedBy: 'Public Works Department',
        },
        {
          status: 'Resolved',
          note: 'Road resurfacing completed and verified with village committee.',
          changedAt: isoDaysAgo(8),
          changedBy: 'Public Works Department',
        },
      ],
    },
    {
      id: 'RCC-2026-1002',
      complaintId: 'RCC-2026-1002',
      citizenId: 'demo-citizen-2',
      citizenName: 'Sunita Devi',
      village: 'Sundarpur',
      category: 'Street Light Problems',
      description:
        'Three solar LED street light poles near the Sundarpur dairy collection center have not switched on for the past week, leaving the crossroads dark after 6 PM.',
      photoUrl: '/src/assets/images/civic_solar_light_1796305563547.jpg',
      address: 'Ward 4 Crossroads, Near Milk Collection Booth, Sundarpur',
      latitude: 26.9124,
      longitude: 81.1023,
      priority: 'High',
      status: 'In Progress',
      assignedDepartment: 'Electricity Department',
      authorityRemarks: 'Battery controller replacement units dispatched to Sundarpur Ward 4.',
      resolutionDetails: '',
      isDemo: true,
      createdAt: isoDaysAgo(14),
      updatedAt: isoDaysAgo(3),
      statusHistory: [
        {
          status: 'Reported',
          note: 'Complaint logged for non-working solar street lights.',
          changedAt: isoDaysAgo(14),
          changedBy: 'Sunita Devi',
        },
        {
          status: 'Under Review',
          note: 'Forwarded to Electricity Department solar maintenance team.',
          changedAt: isoDaysAgo(10),
          changedBy: 'Gram Panchayat Desk',
        },
        {
          status: 'In Progress',
          note: 'Technician checked pole wiring; replacing faulty LiFePO4 batteries.',
          changedAt: isoDaysAgo(3),
          changedBy: 'Electricity Department',
        },
      ],
    },
    {
      id: 'RCC-2026-1003',
      complaintId: 'RCC-2026-1003',
      citizenId: 'demo-citizen-3',
      citizenName: 'Mahesh Yadav',
      village: 'Kishanpur',
      category: 'Water Supply Problems',
      description:
        'Public drinking water standpost near the Kishanpur community hall has a leaking main valve causing low pressure and water wastage every morning.',
      photoUrl: '/src/assets/images/civic_water_supply_1796305564774.jpg',
      address: 'Community Water Standpost, Central Chowk, Kishanpur',
      latitude: 26.7821,
      longitude: 80.8944,
      priority: 'Emergency',
      status: 'Resolved',
      assignedDepartment: 'Water Supply Department',
      authorityRemarks: 'Prioritized under emergency drinking water maintenance.',
      resolutionDetails:
        'Replaced damaged 2-inch brass gate valve, sealed feeder joint, and restored full morning supply pressure.',
      isDemo: true,
      createdAt: isoDaysAgo(19),
      updatedAt: isoDaysAgo(5),
      statusHistory: [
        {
          status: 'Reported',
          note: 'Emergency water leak reported at central drinking water station.',
          changedAt: isoDaysAgo(19),
          changedBy: 'Mahesh Yadav',
        },
        {
          status: 'Under Review',
          note: 'Marked Emergency priority by block supervisor.',
          changedAt: isoDaysAgo(18),
          changedBy: 'Gram Panchayat Desk',
        },
        {
          status: 'In Progress',
          note: 'Plumbing team shut down feeder line and installed new valve.',
          changedAt: isoDaysAgo(12),
          changedBy: 'Water Supply Department',
        },
        {
          status: 'Resolved',
          note: 'Water supply tested and confirmed leak-free.',
          changedAt: isoDaysAgo(5),
          changedBy: 'Water Supply Department',
        },
      ],
    },
    {
      id: 'RCC-2026-1004',
      complaintId: 'RCC-2026-1004',
      citizenId: 'demo-citizen-4',
      citizenName: 'Kavita Patel',
      village: 'Devgarh',
      category: 'Drainage Problems',
      description:
        'Silt and fallen leaves have blocked the roadside storm drain behind the Devgarh health sub-center, causing stagnant water near homes.',
      photoUrl: null,
      address: 'Health Sub-Center Lane, East Ward, Devgarh',
      latitude: 26.8211,
      longitude: 81.0312,
      priority: 'Medium',
      status: 'Under Review',
      assignedDepartment: 'Rural Development / Panchayat Department',
      authorityRemarks: 'Scheduled for Panchayat sanitation & desilting crew inspection this week.',
      resolutionDetails: '',
      isDemo: true,
      createdAt: isoDaysAgo(7),
      updatedAt: isoDaysAgo(4),
      statusHistory: [
        {
          status: 'Reported',
          note: 'Blocked drainage channel reported near health center.',
          changedAt: isoDaysAgo(7),
          changedBy: 'Kavita Patel',
        },
        {
          status: 'Under Review',
          note: 'Assigned to Rural Development / Panchayat Department.',
          changedAt: isoDaysAgo(4),
          changedBy: 'Gram Panchayat Desk',
        },
      ],
    },
  ];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Serve uploaded complaint photographs securely
  app.get('/api/uploads/:filename', (req, res) => {
    const rawName = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, rawName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolvedPath);
  });

  // Upload complaint photograph (authenticated via Firebase ID Token)
  app.post('/api/uploads', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP photograph.' });
      return;
    }

    const subtype = match[1] === 'jpg' ? 'jpeg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Photograph must be smaller than 5 MB.' });
      return;
    }

    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (
      (subtype === 'jpeg' && !isJpeg) ||
      (subtype === 'png' && !isPng) ||
      (subtype === 'webp' && !isWebp)
    ) {
      res.status(400).json({ error: 'Uploaded file signature does not match a valid image.' });
      return;
    }

    const ext = subtype === 'jpeg' ? 'jpg' : subtype;
    const filename = `complaint_${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  });

  // Read-only demo fallback endpoint for initial homepage preview before admin seeds Firestore
  app.get('/api/public/stats', (_req, res) => {
    const demo = getDemoSeedPreview();
    res.json({
      total: 6,
      pending: 2,
      underReview: 1,
      inProgress: 2,
      resolved: 2,
      demoCount: 6,
      liveCount: 0,
      sampleIds: demo.map((c) => ({
        complaintId: c.complaintId,
        category: c.category,
        status: c.status,
        village: c.village,
      })),
    });
  });

  app.get('/api/complaints/track/:complaintId', (req, res) => {
    const targetId = String(req.params.complaintId || '').trim().toUpperCase();
    const demo = getDemoSeedPreview().find((c) => c.complaintId.toUpperCase() === targetId);
    if (!demo) {
      res.status(404).json({ error: `No complaint found with ID "${targetId}".` });
      return;
    }
    res.json({ complaint: demo });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rural Civic Connect running at http://localhost:${PORT}`);
  });
}

startServer();
