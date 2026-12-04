export type PlatformId = 'clients' | 'edge' | 'backend' | 'data' | 'external' | 'platform';

export type NodeId =
  | 'client-desktop'
  | 'client-mobile'
  | 'edge-lb'
  | 'edge-tls'
  | 'edge-cache'
  | 'edge-gateway'
  | 'api-express'
  | 'mod-search'
  | 'mod-appointment'
  | 'mod-payment'
  | 'mod-notification'
  | 'db-primary'
  | 'db-backups'
  | 'ext-comms'
  | 'ext-payment'
  | 'ext-video'
  | 'plat-monitoring'
  | 'plat-security';

export interface IsoPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface PlatformSlab {
  id: PlatformId;
  label: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  depth: number;
  tabSide: 'top-left' | 'top-right' | 'bottom-left';
}

export interface ArchNode {
  id: NodeId;
  platform: PlatformId;
  title: string;
  subtitle: string;
  role: string;
  slides: string;
  /** Isometric coordinates on the slab */
  ix: number;
  iy: number;
  /** Visual width/height of the crisp node card */
  w: number;
  h: number;
  codeSnippet: string;
  tables?: string[];
}

export interface ArchEdge {
  id: string;
  from: NodeId;
  to: NodeId;
  /** Optional isometric midpoint waypoints for orthogonal routing */
  waypoints?: IsoPoint[];
}

export const BOARD_VIEWBOX = { width: 1400, height: 840 } as const;
const ORIGIN_X = 620;
const ORIGIN_Y = 60;

export function isoToScreen(x: number, y: number, z = 0): ScreenPoint {
  return {
    x: ORIGIN_X + (x - y),
    y: ORIGIN_Y + (x + y) * 0.5 - z,
  };
}

export const PLATFORM_SLABS: PlatformSlab[] = [
  {
    id: 'clients',
    label: 'CLIENTS',
    x0: 20,
    y0: 250,
    x1: 170,
    y1: 490,
    depth: 12,
    tabSide: 'top-left',
  },
  {
    id: 'edge',
    label: 'EDGE',
    x0: 60,
    y0: 20,
    x1: 280,
    y1: 190,
    depth: 12,
    tabSide: 'top-right',
  },
  {
    id: 'backend',
    label: 'NODE.JS BACKEND',
    x0: 240,
    y0: 260,
    x1: 520,
    y1: 540,
    depth: 14,
    tabSide: 'top-left',
  },
  {
    id: 'data',
    label: 'DATA',
    x0: 580,
    y0: 120,
    x1: 790,
    y1: 380,
    depth: 14,
    tabSide: 'top-right',
  },
  {
    id: 'external',
    label: 'EXTERNAL',
    x0: 590,
    y0: 450,
    x1: 800,
    y1: 640,
    depth: 12,
    tabSide: 'top-right',
  },
  {
    id: 'platform',
    label: 'PLATFORM-WIDE',
    x0: 220,
    y0: 610,
    x1: 520,
    y1: 730,
    depth: 10,
    tabSide: 'bottom-left',
  },
];

export const ARCH_NODES: ArchNode[] = [
  // CLIENTS
  {
    id: 'client-desktop',
    platform: 'clients',
    title: 'React (Desktop)',
    subtitle: 'Browser SPA · Patient A',
    role: 'Client SPA rendering search filters, clinic slots, and booking state via fetch + AbortController.',
    slides: 'Slides 3, 4, 5',
    ix: 95,
    iy: 315,
    w: 148,
    h: 50,
    codeSnippet: `// Illustrative, not Practo's actual source code
const url = \`/api/doctors?q=\${encodeURIComponent(query)}\`;
const res = await fetch(url, { signal: controller.signal });`,
  },
  {
    id: 'client-mobile',
    platform: 'clients',
    title: 'React (Mobile)',
    subtitle: 'Browser SPA · Patient B',
    role: 'Responsive mobile web client; also acts as concurrent Patient B in double-booking race.',
    slides: 'Slides 3, 8',
    ix: 95,
    iy: 430,
    w: 148,
    h: 50,
    codeSnippet: `// Illustrative, not Practo's actual source code
await fetch('/api/appointments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ slotId: 42 }),
});`,
  },

  // EDGE
  {
    id: 'edge-lb',
    platform: 'edge',
    title: 'Load Balancer',
    subtitle: 'L7 traffic distribution',
    role: 'Terminates incoming TCP connections and spreads HTTP requests across Node.js worker instances.',
    slides: 'Slides 3, 7',
    ix: 115,
    iy: 75,
    w: 138,
    h: 46,
    codeSnippet: `# Illustrative, not Practo's actual source code
upstream practo_api {
  server 10.0.1.12:3000;
  server 10.0.1.13:3000;
}`,
  },
  {
    id: 'edge-tls',
    platform: 'edge',
    title: 'HTTPS / TLS',
    subtitle: 'Encrypted transport',
    role: 'Terminates TLS 1.3 and enforces encrypted cookies/bearer tokens in transit.',
    slides: 'Slides 3, 12',
    ix: 225,
    iy: 75,
    w: 132,
    h: 46,
    codeSnippet: `# Illustrative, not Practo's actual source code
Strict-Transport-Security: max-age=31536000; includeSubDomains
TLSv1.3 · AEAD_AES_256_GCM`,
  },
  {
    id: 'edge-cache',
    platform: 'edge',
    title: 'Cache (optional)',
    subtitle: 'Read-through TTL',
    role: 'Serves cacheable GET /api/doctors search responses; bypassed for transactional POST bookings.',
    slides: 'Slides 3, 4',
    ix: 115,
    iy: 148,
    w: 138,
    h: 46,
    codeSnippet: `// Illustrative, not Practo's actual source code
const cached = await cache.get(\`search:\${q}\`);
if (cached) return res.json({ source: 'cache', doctors: cached });`,
  },
  {
    id: 'edge-gateway',
    platform: 'edge',
    title: 'API Gateway',
    subtitle: 'Routing & auth check',
    role: 'Normalizes /api/* routes, rate-limits bursts, and validates session token presence.',
    slides: 'Slides 3, 7',
    ix: 225,
    iy: 148,
    w: 136,
    h: 46,
    codeSnippet: `// Illustrative, not Practo's actual source code
if (req.path.startsWith('/api/appointments') && !req.headers.authorization) {
  return res.status(401).json({ error: 'Authentication required' });
}`,
  },

  // NODE.JS BACKEND
  {
    id: 'api-express',
    platform: 'backend',
    title: 'Express Routes + Auth',
    subtitle: 'Middleware pipeline',
    role: 'Runs express.json(), requireLogin, validateBody, route handler, and central error middleware.',
    slides: 'Slides 7, 12',
    ix: 315,
    iy: 330,
    w: 162,
    h: 50,
    codeSnippet: `// Illustrative, not Practo's actual source code
router.post('/api/appointments',
  requireLogin,
  validateSlotBody,
  bookAppointmentHandler
);`,
  },
  {
    id: 'mod-search',
    platform: 'backend',
    title: 'Doctor Search Module',
    subtitle: 'GET /api/doctors & slots',
    role: 'Builds parameterized SQL queries from sanitized ?q= and ?date= parameters.',
    slides: 'Slides 4, 7',
    ix: 445,
    iy: 325,
    w: 158,
    h: 50,
    codeSnippet: `// Illustrative, not Practo's actual source code
const rows = await db.query(
  'SELECT * FROM Doctor WHERE specialty ILIKE $1',
  [\`%\${q}%\`]
);`,
  },
  {
    id: 'mod-appointment',
    platform: 'backend',
    title: 'Appointment Module',
    subtitle: 'Transactional booking',
    role: 'Derives patientId strictly from session and executes BEGIN / UPDATE WHERE status="free" / INSERT / COMMIT.',
    slides: 'Slides 7, 8, 10',
    ix: 380,
    iy: 410,
    w: 164,
    h: 50,
    codeSnippet: `// Illustrative, not Practo's actual source code
const claim = await tx.query(
  "UPDATE Availability SET status='booked' WHERE id=$1 AND status='free'",
  [slotId]
);
if (claim.rowCount === 0) throw new ConflictError('Slot already taken');`,
  },
  {
    id: 'mod-payment',
    platform: 'backend',
    title: 'Payment Module',
    subtitle: 'Optional fee capture',
    role: 'Coordinates payment intent with Payment Gateway; rolls back slot claim on failure.',
    slides: 'Slide 10',
    ix: 315,
    iy: 492,
    w: 152,
    h: 48,
    codeSnippet: `// Illustrative, not Practo's actual source code
const charge = await paymentGateway.capture({ amount, appointmentId });
if (!charge.ok) await tx.rollback();`,
  },
  {
    id: 'mod-notification',
    platform: 'backend',
    title: 'Notification Module',
    subtitle: 'Async confirmation',
    role: 'Dispatches booking confirmation to patient and clinic via SMS/Email provider after COMMIT.',
    slides: 'Slide 10',
    ix: 452,
    iy: 492,
    w: 158,
    h: 48,
    codeSnippet: `// Illustrative, not Practo's actual source code
await notifier.send({
  to: patient.phone,
  template: 'BOOKING_CONFIRMED',
  slotTime: slot.startTime,
});`,
  },

  // DATA
  {
    id: 'db-primary',
    platform: 'data',
    title: 'Relational DB',
    subtitle: 'ACID · Row-level locks',
    role: 'Stores Patient, Doctor, Specialization, Availability(slot), Appointment, Payment, and Review tables.',
    slides: 'Slides 8, 11',
    ix: 675,
    iy: 215,
    w: 178,
    h: 64,
    tables: [
      'Patient',
      'Doctor',
      'Specialization',
      'Availability(slot)',
      'Appointment',
      'Payment',
      'Review',
    ],
    codeSnippet: `-- Illustrative, not Practo's actual source code
BEGIN;
UPDATE Availability SET status = 'booked' WHERE id = 42 AND status = 'free';
INSERT INTO Appointment (patient_id, slot_id, status) VALUES (7, 42, 'confirmed');
COMMIT;`,
  },
  {
    id: 'db-backups',
    platform: 'data',
    title: 'Backups',
    subtitle: 'WAL + snapshots',
    role: 'Automated point-in-time recovery snapshots for durability after committed writes.',
    slides: 'Slides 11, 12',
    ix: 700,
    iy: 332,
    w: 136,
    h: 44,
    codeSnippet: `-- Illustrative, not Practo's actual source code
pg_basebackup --wal-method=stream --checkpoint=fast`,
  },

  // EXTERNAL
  {
    id: 'ext-payment',
    platform: 'external',
    title: 'Payment Gateway',
    subtitle: 'UPI / Card authorization',
    role: 'External PSP verifying payment capture before appointment transaction commits.',
    slides: 'Slide 10',
    ix: 660,
    iy: 510,
    w: 148,
    h: 44,
    codeSnippet: `// Illustrative, not Practo's actual source code
POST https://psp.example/v1/captures -> { status: 'captured' }`,
  },
  {
    id: 'ext-comms',
    platform: 'external',
    title: 'SMS / Email Provider',
    subtitle: 'Delivery webhook',
    role: 'Sends booking confirmation SMS and calendar email once transaction commits.',
    slides: 'Slide 10',
    ix: 745,
    iy: 582,
    w: 156,
    h: 44,
    codeSnippet: `// Illustrative, not Practo's actual source code
POST https://comms.example/send -> { messageId: 'msg_918' }`,
  },
  {
    id: 'ext-video',
    platform: 'external',
    title: 'Video-Call Service',
    subtitle: 'Teleconsult room',
    role: 'Provisions room link when appointment mode is online video consultation.',
    slides: 'Slide 10',
    ix: 645,
    iy: 595,
    w: 148,
    h: 44,
    codeSnippet: `// Illustrative, not Practo's actual source code
POST https://video.example/rooms -> { joinUrl: 'https://...' }`,
  },

  // PLATFORM-WIDE
  {
    id: 'plat-monitoring',
    platform: 'platform',
    title: 'Monitoring & Logging',
    subtitle: 'Metrics, logs, alerts',
    role: 'Collects structured request latency logs, 4xx/5xx error rates, and DB lock alerts.',
    slides: 'Slide 12',
    ix: 300,
    iy: 672,
    w: 164,
    h: 48,
    codeSnippet: `// Illustrative, not Practo's actual source code
logger.info({ method: 'POST', path: '/api/appointments', status: 201, ms: 38 });`,
  },
  {
    id: 'plat-security',
    platform: 'platform',
    title: 'Security',
    subtitle: 'Auth, authz, TLS',
    role: 'Cross-cutting controls: TLS transport, session verification, and server-side patientId enforcement.',
    slides: 'Slide 12',
    ix: 455,
    iy: 672,
    w: 154,
    h: 48,
    codeSnippet: `// Illustrative, not Practo's actual source code
const patientId = req.session.userId; // never req.body.patientId`,
  },
];

export const ARCH_EDGES: ArchEdge[] = [
  { id: 'c-desktop-lb', from: 'client-desktop', to: 'edge-lb', waypoints: [{ x: 95, y: 185 }] },
  { id: 'c-mobile-lb', from: 'client-mobile', to: 'edge-lb', waypoints: [{ x: 40, y: 210 }] },
  { id: 'lb-tls', from: 'edge-lb', to: 'edge-tls' },
  { id: 'tls-cache', from: 'edge-tls', to: 'edge-cache' },
  { id: 'tls-gw', from: 'edge-tls', to: 'edge-gateway' },
  { id: 'cache-gw', from: 'edge-cache', to: 'edge-gateway' },
  { id: 'gw-express', from: 'edge-gateway', to: 'api-express', waypoints: [{ x: 265, y: 235 }] },
  { id: 'express-search', from: 'api-express', to: 'mod-search' },
  { id: 'express-appt', from: 'api-express', to: 'mod-appointment' },
  { id: 'search-db', from: 'mod-search', to: 'db-primary', waypoints: [{ x: 540, y: 270 }] },
  { id: 'appt-db', from: 'mod-appointment', to: 'db-primary', waypoints: [{ x: 550, y: 340 }] },
  { id: 'appt-pay', from: 'mod-appointment', to: 'mod-payment' },
  { id: 'appt-notif', from: 'mod-appointment', to: 'mod-notification' },
  { id: 'pay-ext', from: 'mod-payment', to: 'ext-payment', waypoints: [{ x: 530, y: 510 }] },
  { id: 'notif-ext', from: 'mod-notification', to: 'ext-comms', waypoints: [{ x: 560, y: 565 }] },
  { id: 'notif-video', from: 'mod-notification', to: 'ext-video' },
  { id: 'db-backup', from: 'db-primary', to: 'db-backups' },
  { id: 'express-sec', from: 'api-express', to: 'plat-security' },
  { id: 'express-mon', from: 'api-express', to: 'plat-monitoring' },
  { id: 'gw-sec', from: 'edge-gateway', to: 'plat-security', waypoints: [{ x: 210, y: 560 }] },
];

export function getNodeById(id: NodeId): ArchNode {
  const found = ARCH_NODES.find((n) => n.id === id);
  if (!found) {
    throw new Error(`Unknown node id: ${id}`);
  }
  return found;
}

export function getEdgeScreenPoints(fromId: NodeId, toId: NodeId): ScreenPoint[] {
  const from = getNodeById(fromId);
  const to = getNodeById(toId);
  const matched = ARCH_EDGES.find(
    (e) => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId),
  );

  const isoPoints: IsoPoint[] = [{ x: from.ix, y: from.iy }];
  if (matched?.waypoints) {
    const pts = matched.from === fromId ? matched.waypoints : [...matched.waypoints].reverse();
    isoPoints.push(...pts);
  }
  isoPoints.push({ x: to.ix, y: to.iy });

  return isoPoints.map((pt) => isoToScreen(pt.x, pt.y, pt.z ?? 0));
}

export function buildEdgeSvgPath(fromId: NodeId, toId: NodeId): string {
  return getEdgeScreenPoints(fromId, toId)
    .map((sp, idx) => `${idx === 0 ? 'M' : 'L'} ${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`)
    .join(' ');
}

export function sampleEdgePoint(fromId: NodeId, toId: NodeId, progress: number): ScreenPoint {
  const pts = getEdgeScreenPoints(fromId, toId);
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];

  const clamped = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let total = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }

  if (total === 0) return pts[pts.length - 1];
  let target = clamped * total;

  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (target <= len || i === segLengths.length - 1) {
      const ratio = len === 0 ? 1 : target / len;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
      };
    }
    target -= len;
  }

  return pts[pts.length - 1];
}
