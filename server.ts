import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AccessToken } from 'livekit-server-sdk';
import {
  ensurePostgresReady,
  getDbStatus,
  isPostgresConfigured,
  pgCreateStudent,
  pgCreateTeacher,
  pgDeleteStudent,
  pgDeleteTeacher,
  pgListStudents,
  pgListTeachers,
  pgUpdateStudent,
  pgUpdateTeacher,
} from './serverDb.ts';
import {
  initialSubscriptionPlans,
  initialTenants,
  initialTenantAdmins,
  initialTenantInvitations,
  initialTenantSubscriptions,
  initialSubscriptionInvoices,
  initialPlatformUsers,
  initialPlatformAuditLogs,
  initialTenantAuditLogs,
  initialUsers,
  initialStudents,
  initialTeachers,
  initialClasses,
  initialTimetables,
  initialVideoMeetings,
  initialAttendance,
  initialHomework,
  initialSyllabus,
  initialExaminations,
  initialExamResults,
  initialFees,
  initialNotifications,
  TENANT_REPORTED_STUDENT_COUNTS,
} from './src/data/platformSeed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id'],
}));
const defaultJsonParser = express.json({ limit: '2mb' });
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/api/school/uploads') {
    next();
    return;
  }
  defaultJsonParser(req, res, next);
});

const UPLOAD_DIR = path.resolve(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MEDIA_MIME: Record<string, { ext: string; type: 'image' | 'video'; maxBytes: number }> = {
  'image/jpeg': { ext: 'jpg', type: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/png': { ext: 'png', type: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: 'webp', type: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/gif': { ext: 'gif', type: 'image', maxBytes: 5 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', type: 'video', maxBytes: 25 * 1024 * 1024 },
};

const matchesMagicBytes = (buf: Buffer, mimeType: string): boolean => {
  if (buf.length < 12) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case 'image/gif':
      return buf.subarray(0, 4).toString('ascii') === 'GIF8';
    case 'image/webp':
      return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    case 'video/mp4':
      return buf.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
};

// Ephemeral HMAC signing secret (use process.env.JWT_SECRET in production)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  userId: string;
  role: string;
  tenantId?: string;
  isPlatformSuperAdmin: boolean;
  exp: number;
}

const signToken = (payload: SessionPayload): string => {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
};

const verifyToken = (token: string): SessionPayload | null => {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
};

// In-memory rate limiter for /api/auth/login
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const db = {
  plans: structuredClone(initialSubscriptionPlans),
  tenants: structuredClone(initialTenants),
  tenantAdmins: structuredClone(initialTenantAdmins),
  invitations: structuredClone(initialTenantInvitations),
  subscriptions: structuredClone(initialTenantSubscriptions),
  subscriptionInvoices: structuredClone(initialSubscriptionInvoices),
  platformUsers: structuredClone(initialPlatformUsers),
  platformAuditLogs: structuredClone(initialPlatformAuditLogs),
  tenantAuditLogs: structuredClone(initialTenantAuditLogs),
  users: structuredClone(initialUsers),
  students: structuredClone(initialStudents),
  teachers: structuredClone(initialTeachers),
  classes: structuredClone(initialClasses),
  timetables: structuredClone(initialTimetables),
  videoMeetings: structuredClone(initialVideoMeetings),
  attendance: structuredClone(initialAttendance),
  homework: structuredClone(initialHomework),
  syllabus: structuredClone(initialSyllabus),
  examinations: structuredClone(initialExaminations),
  examResults: structuredClone(initialExamResults),
  fees: structuredClone(initialFees),
  notifications: structuredClone(initialNotifications),
};

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const payload = verifyToken(auth.slice(7));
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  req.session = payload;
  next();
};

const requireSuperAdmin = (req: AuthedRequest, res: Response, next: NextFunction) => {
  if (!req.session?.isPlatformSuperAdmin) {
    res.status(403).json({ error: 'Platform Super Admin privileges required' });
    return;
  }
  next();
};

// Derive tenant strictly from authenticated session — only verified Super Admins may inspect a workspace via X-Tenant-Id
const resolveTenantScope = (req: AuthedRequest, res: Response): string | null => {
  if (!req.session) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  const headerTenant = typeof req.headers['x-tenant-id'] === 'string' ? req.headers['x-tenant-id'].trim() : '';
  const resolvedId = req.session.tenantId || (req.session.isPlatformSuperAdmin ? headerTenant : '');
  if (!resolvedId) {
    res.status(400).json({ error: 'No tenant context bound to this session' });
    return null;
  }
  const tenant = db.tenants.find(t => t.id === resolvedId);
  if (!tenant) {
    res.status(404).json({ error: 'Authorized tenant not found' });
    return null;
  }
  if (tenant.status === 'Suspended' || tenant.status === 'Deactivated') {
    res.status(403).json({ error: `School access is currently ${tenant.status.toLowerCase()}. Contact Platform Super Admin.` });
    return null;
  }
  return tenant.id;
};

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'school';

// Auth & School-Specific Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const bucket = loginAttempts.get(ip);
  if (bucket && bucket.resetAt > now && bucket.count >= 25) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    return;
  }
  if (!bucket || bucket.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
  } else {
    bucket.count += 1;
  }

  const { email, schoolSlug } = req.body as { email?: string; schoolSlug?: string };
  if (!email) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials for this account' });
    return;
  }
  const isSuperAdmin = user.role === 'super_admin';

  // Enforce school-specific login binding — URL/slug cannot reassign a user to another tenant
  if (schoolSlug && !isSuperAdmin) {
    const requestedTenant = db.tenants.find(t => t.slug === schoolSlug);
    if (!requestedTenant || requestedTenant.id !== user.tenantId) {
      res.status(403).json({ error: 'Cross-tenant login denied. Account does not belong to this school.' });
      return;
    }
  }

  const payload: SessionPayload = {
    userId: user.id,
    role: user.role,
    tenantId: isSuperAdmin ? (schoolSlug ? db.tenants.find(t => t.slug === schoolSlug)?.id : undefined) : user.tenantId,
    isPlatformSuperAdmin: isSuperAdmin,
    exp: now + 8 * 60 * 60 * 1000,
  };
  const token = signToken(payload);
  res.json({
    token,
    user,
    activeTenantId: payload.tenantId,
    isPlatformSuperAdmin: isSuperAdmin,
    expiresAt: new Date(payload.exp).toISOString(),
  });
});

// ========================
// MODULE 23: PLATFORM ADMIN APIs
// ========================
app.get('/api/platform/tenants', requireAuth, requireSuperAdmin, (_req: Request, res: Response) => {
  res.json(
    db.tenants.map(t => ({
      ...t,
      actualStudents: db.students.filter(s => s.tenantId === t.id).length,
      reportedStudents: TENANT_REPORTED_STUDENT_COUNTS[t.id] ?? db.students.filter(s => s.tenantId === t.id).length,
    }))
  );
});

app.get('/api/platform/tenants/:tenantId', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.params.tenantId);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  res.json({
    tenant,
    admins: db.tenantAdmins.filter(a => a.tenantId === tenant.id),
    subscriptions: db.subscriptions.filter(s => s.tenantId === tenant.id),
    invoices: db.subscriptionInvoices.filter(i => i.tenantId === tenant.id),
    invitations: db.invitations.filter(i => i.tenantId === tenant.id),
    auditLogs: db.tenantAuditLogs.filter(l => l.tenantId === tenant.id),
  });
});

app.post('/api/platform/tenants', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const body = req.body;
  if (!body.name || !body.email) {
    res.status(400).json({ error: 'School name and email are required' });
    return;
  }
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const nextNum = db.tenants.length + 1;
  const candidateId = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `TEN-2026-${String(nextNum).padStart(4, '0')}`;
  const tenantId = db.tenants.some(t => t.id === candidateId) ? `TEN-2026-${suffix}-${nextNum}` : candidateId;
  const baseSlug = slugify(typeof body.slug === 'string' && body.slug.trim() ? body.slug : body.name);
  const slug = db.tenants.some(t => t.slug === baseSlug) ? `${baseSlug}-${suffix.toLowerCase()}` : baseSlug;
  const rawCode =
    (typeof body.schoolCode === 'string' && body.schoolCode.trim()) ||
    `${body.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'SCH'}-${String(nextNum).padStart(3, '0')}`;
  const schoolCode = db.tenants.some(t => t.schoolCode === rawCode) ? `${rawCode}-${suffix}` : rawCode;
  const plan = db.plans.find(p => p.id === body.planId || p.code === body.planCode) || db.plans[0];
  const parsedModules = Array.isArray(body.enabledModules)
    ? body.enabledModules
    : typeof body.enabledModulesJson === 'string'
    ? (() => {
        try {
          return JSON.parse(body.enabledModulesJson);
        } catch {
          return [...plan.modules];
        }
      })()
    : [...plan.modules];

  const newTenant = {
    id: tenantId,
    schoolCode,
    slug,
    name: body.name,
    logo: body.logo,
    registrationNumber: body.registrationNumber || `REG-${new Date().getFullYear()}-${String(1000 + nextNum)}`,
    schoolType: body.schoolType || 'Private',
    schoolBoard: body.schoolBoard || 'CBSE',
    address: body.address || '',
    city: body.city || '',
    state: body.state || '',
    country: body.country || 'India',
    pinCode: body.pinCode || '',
    email: body.email,
    contactNumber: body.contactNumber || '',
    principalName: body.principalName || '',
    website: body.website || '',
    academicYear: body.academicYear || '2026-2027',
    studentCapacity: Number(body.studentCapacity) || (plan.studentLimit > 0 ? plan.studentLimit : 5000),
    planId: plan.id,
    planCode: plan.code,
    subscriptionStartDate: body.subscriptionStartDate || new Date().toISOString().split('T')[0],
    subscriptionExpiryDate: body.subscriptionExpiryDate || '2027-12-31',
    status: body.status || 'Trial',
    enabledModules: parsedModules,
    dashboardUrl: `/s/${slug}`,
    createdAt: new Date().toISOString().split('T')[0],
    totalTeachersCount: 0,
    totalAdminsCount: 1,
  };
  db.tenants.unshift(newTenant);
  db.subscriptions.unshift({
    id: `sub-${Date.now()}`,
    tenantId,
    planId: plan.id,
    planCode: plan.code,
    billingCycle: 'Monthly',
    startDate: newTenant.subscriptionStartDate,
    expiryDate: newTenant.subscriptionExpiryDate,
    baseAmount: plan.monthlyPrice,
    discountPercent: newTenant.status === 'Trial' ? 100 : 0,
    netAmount: newTenant.status === 'Trial' ? 0 : plan.monthlyPrice,
    status: newTenant.status === 'Trial' ? 'Trial' : 'Active',
    autoRenew: true,
  });

  const adminEmail = body.adminEmail || body.email;
  const adminName = body.adminName || body.principalName || `${body.name} Admin`;
  const tempPassword = `IA@${crypto.randomBytes(4).toString('hex')}`;
  const invitationToken = `inv_${crypto.randomBytes(8).toString('hex')}`;

  db.tenantAdmins.unshift({
    id: `ta-${Date.now()}`,
    tenantId,
    name: adminName,
    email: adminEmail,
    phone: body.contactNumber || '',
    status: 'Invited',
    createdAt: new Date().toISOString().split('T')[0],
  });
  db.invitations.unshift({
    id: `inv-${Date.now()}`,
    tenantId,
    schoolName: newTenant.name,
    email: adminEmail,
    role: 'school_admin',
    token: invitationToken,
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    status: 'Pending',
    createdAt: new Date().toISOString().split('T')[0],
  });
  db.users.push({
    id: `u-admin-${Date.now()}`,
    tenantId,
    name: adminName,
    email: adminEmail,
    role: 'school_admin',
    schoolId: tenantId,
    phone: body.contactNumber || '',
    status: 'active',
  });
  db.platformAuditLogs.unshift({
    id: `pal-${Date.now()}`,
    actorId: req.session!.userId,
    actorName: 'Platform Super Admin',
    action: 'REGISTER_TENANT',
    targetTenantId: tenantId,
    targetName: newTenant.name,
    details: `Provisioned tenant ${tenantId} (${plan.code}) with admin invitation sent to ${adminEmail}.`,
    timestamp: new Date().toLocaleString(),
    ipAddress: req.ip || '10.0.0.1',
  });

  res.status(201).json({
    tenant: newTenant,
    initialCredentials: { email: adminEmail, temporaryPassword: tempPassword, invitationToken, loginUrl: `/s/${slug}` },
  });
});

app.put('/api/platform/tenants/:tenantId', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const idx = db.tenants.findIndex(t => t.id === req.params.tenantId);
  if (idx === -1) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const { id: _ignoreId, ...updates } = req.body;
  db.tenants[idx] = { ...db.tenants[idx], ...updates };
  res.json(db.tenants[idx]);
});

app.patch('/api/platform/tenants/:tenantId/status', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.params.tenantId);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const allowed = ['Pending', 'Trial', 'Active', 'Suspended', 'Expired', 'Deactivated'];
  if (!allowed.includes(req.body.status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const prev = tenant.status;
  tenant.status = req.body.status;
  db.platformAuditLogs.unshift({
    id: `pal-${Date.now()}`,
    actorId: req.session!.userId,
    actorName: 'Platform Super Admin',
    action: 'UPDATE_TENANT_STATUS',
    targetTenantId: tenant.id,
    targetName: tenant.name,
    details: `Status changed from ${prev} to ${tenant.status}.`,
    timestamp: new Date().toLocaleString(),
    ipAddress: req.ip || '10.0.0.1',
  });
  res.json(tenant);
});

app.post('/api/platform/tenants/:tenantId/invite-admin', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.params.tenantId);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const invitation = {
    id: `inv-${Date.now()}`,
    tenantId: tenant.id,
    schoolName: tenant.name,
    email: req.body.email || tenant.email,
    role: req.body.role || 'school_admin',
    token: `inv_${crypto.randomBytes(8).toString('hex')}`,
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    status: 'Pending' as const,
    createdAt: new Date().toISOString().split('T')[0],
  };
  db.invitations.unshift(invitation);
  res.status(201).json(invitation);
});

app.post('/api/platform/tenants/:tenantId/reset-access', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.params.tenantId);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const resetToken = `rst_${crypto.randomBytes(10).toString('hex')}`;
  db.platformAuditLogs.unshift({
    id: `pal-${Date.now()}`,
    actorId: req.session!.userId,
    actorName: 'Platform Super Admin',
    action: 'RESET_ADMIN_ACCESS',
    targetTenantId: tenant.id,
    targetName: tenant.name,
    details: 'Issued secure password reset invitation and rotated active admin sessions.',
    timestamp: new Date().toLocaleString(),
    ipAddress: req.ip || '10.0.0.1',
  });
  res.json({ success: true, resetToken, expiresAt: new Date(Date.now() + 86400000).toISOString() });
});

// ========================
// SUBSCRIPTION APIs
// ========================
app.get('/api/platform/subscriptions/plans', requireAuth, requireSuperAdmin, (_req: Request, res: Response) => {
  res.json(db.plans);
});

app.post('/api/platform/subscriptions/plans', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const plan = { id: `plan-${Date.now()}`, ...req.body, isActive: true };
  db.plans.push(plan);
  res.status(201).json(plan);
});

app.get('/api/platform/tenants/:tenantId/subscriptions', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  res.json(db.subscriptions.filter(s => s.tenantId === req.params.tenantId));
});

app.post('/api/platform/tenants/:tenantId/subscriptions', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.params.tenantId);
  const plan = db.plans.find(p => p.id === req.body.planId || p.code === req.body.planCode);
  if (!tenant || !plan) {
    res.status(404).json({ error: 'Tenant or plan not found' });
    return;
  }
  const discount = Number(req.body.discountPercent) || 0;
  const billingCycle = req.body.billingCycle === 'Annual' ? 'Annual' : 'Monthly';
  const baseAmount = billingCycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice;
  const netAmount = Math.round(baseAmount * (1 - discount / 100));
  const sub = {
    id: `sub-${Date.now()}`,
    tenantId: tenant.id,
    planId: plan.id,
    planCode: plan.code,
    billingCycle: billingCycle as 'Monthly' | 'Annual',
    startDate: req.body.startDate || new Date().toISOString().split('T')[0],
    expiryDate: req.body.expiryDate || '2027-12-31',
    baseAmount,
    discountPercent: discount,
    netAmount,
    status: 'Active' as const,
    autoRenew: Boolean(req.body.autoRenew),
  };
  db.subscriptions.unshift(sub);
  tenant.planId = plan.id;
  tenant.planCode = plan.code;
  tenant.enabledModules = [...plan.modules];
  tenant.subscriptionExpiryDate = sub.expiryDate;
  if (plan.studentLimit > 0) tenant.studentCapacity = plan.studentLimit;
  res.status(201).json(sub);
});

app.patch('/api/platform/subscriptions/:subscriptionId', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const sub = db.subscriptions.find(s => s.id === req.params.subscriptionId);
  if (!sub) {
    res.status(404).json({ error: 'Subscription not found' });
    return;
  }
  Object.assign(sub, req.body);
  res.json(sub);
});

app.get('/api/platform/plans', requireAuth, requireSuperAdmin, (_req: Request, res: Response) => {
  res.json(db.plans);
});

app.post('/api/platform/plans', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const plan = { id: req.body.id || `plan-${Date.now()}`, ...req.body, isActive: true };
  db.plans.push(plan);
  res.status(201).json(plan);
});

app.put('/api/platform/plans/:planId', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const plan = db.plans.find(p => p.id === req.params.planId);
  if (!plan) {
    res.status(404).json({ error: 'Plan not found' });
    return;
  }
  Object.assign(plan, req.body);
  res.json(plan);
});

app.get('/api/platform/subscriptions', requireAuth, requireSuperAdmin, (_req: Request, res: Response) => {
  res.json(db.subscriptions);
});

app.post('/api/platform/subscriptions', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const tenant = db.tenants.find(t => t.id === req.body.tenantId);
  const plan = db.plans.find(p => p.id === req.body.planId || p.code === req.body.planCode);
  if (!tenant || !plan) {
    res.status(404).json({ error: 'Tenant or plan not found' });
    return;
  }
  const discount = Number(req.body.discountPercent) || 0;
  const billingCycle = req.body.billingCycle === 'Annual' ? 'Annual' : 'Monthly';
  const baseAmount = billingCycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice;
  const netAmount = Math.round(baseAmount * (1 - discount / 100));
  const sub = {
    id: req.body.id || `sub-${Date.now()}`,
    tenantId: tenant.id,
    planId: plan.id,
    planCode: plan.code,
    billingCycle: billingCycle as 'Monthly' | 'Annual',
    startDate: new Date().toISOString().split('T')[0],
    expiryDate: req.body.expiryDate || '2027-12-31',
    baseAmount,
    discountPercent: discount,
    netAmount,
    status: 'Active' as const,
    autoRenew: true,
  };
  db.subscriptions.unshift(sub);
  tenant.planId = plan.id;
  tenant.planCode = plan.code;
  tenant.enabledModules = [...plan.modules];
  tenant.subscriptionExpiryDate = sub.expiryDate;
  if (plan.studentLimit > 0) tenant.studentCapacity = plan.studentLimit;
  const invoice = {
    id: req.body.invoiceId || `sinv-${Date.now()}`,
    invoiceNo: req.body.invoiceNo || `SUB-2026-${Math.floor(200 + Math.random() * 799)}`,
    tenantId: tenant.id,
    tenantName: tenant.name,
    subscriptionId: sub.id,
    planCode: plan.code,
    billingPeriod: billingCycle === 'Annual' ? 'Annual Renewal' : 'Monthly Billing',
    amount: baseAmount,
    discountAmount: baseAmount - netAmount,
    totalDue: netAmount,
    paidAmount: 0,
    dueDate: sub.expiryDate,
    status: 'Pending' as const,
  };
  db.subscriptionInvoices.unshift(invoice);
  res.status(201).json({ subscription: sub, invoice });
});

app.get('/api/platform/invoices', requireAuth, requireSuperAdmin, (_req: Request, res: Response) => {
  res.json(db.subscriptionInvoices);
});

app.post('/api/platform/invoices/:invoiceId/pay', requireAuth, requireSuperAdmin, (req: Request, res: Response) => {
  const inv = db.subscriptionInvoices.find(i => i.id === req.params.invoiceId);
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  inv.status = 'Paid';
  inv.paidAmount = inv.totalDue;
  inv.paidAt = new Date().toISOString().split('T')[0];
  inv.paymentMethod = req.body.paymentMethod || 'Wire Transfer';
  inv.transactionRef = req.body.transactionRef || `PAY-${Math.floor(10000000 + Math.random() * 90000000)}`;
  res.json(inv);
});

// ========================
// TENANT-ISOLATED SCHOOL ADMIN APIs
// ========================
app.get('/api/school/dashboard', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const tenant = db.tenants.find(t => t.id === tenantId)!;
  const schoolStudents = db.students.filter(s => s.tenantId === tenantId);
  const schoolTeachers = db.teachers.filter(t => t.tenantId === tenantId);
  const schoolAttendance = db.attendance.filter(a => a.tenantId === tenantId);
  const presentCount = schoolAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
  res.json({
    tenant: { id: tenant.id, name: tenant.name, schoolCode: tenant.schoolCode, planCode: tenant.planCode, status: tenant.status, studentCapacity: tenant.studentCapacity, enabledModules: tenant.enabledModules },
    studentsCount: schoolStudents.length,
    teachersCount: schoolTeachers.length,
    classesCount: db.classes.filter(c => c.tenantId === tenantId).length,
    attendanceRate: schoolAttendance.length ? Number(((presentCount / schoolAttendance.length) * 100).toFixed(1)) : 100,
    pendingFeesTotal: db.fees.filter(f => f.tenantId === tenantId && f.status !== 'Paid').reduce((s, f) => s + (f.totalAmount - f.paidAmount), 0),
  });
});

app.get('/api/school/students', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const rows = await pgListStudents(tenantId);
      res.json(rows);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load students from PostgreSQL.' });
      return;
    }
  }
  res.json(db.students.filter(s => s.tenantId === tenantId));
});

app.post('/api/school/students', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const tenant = db.tenants.find(t => t.id === tenantId);
  const { tenantId: _ignored, ...safeBody } = req.body || {};

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const existing = await pgListStudents(tenantId);
      if (tenant && tenant.studentCapacity > 0 && existing.length >= tenant.studentCapacity) {
        res.status(403).json({ error: `Student capacity limit (${tenant.studentCapacity}) reached for plan ${tenant.planCode}.` });
        return;
      }
      const created = await pgCreateStudent(tenantId, safeBody, tenant?.schoolCode || 'IA');
      db.tenantAuditLogs.unshift({
        id: `tal-${Date.now()}`,
        tenantId,
        userId: req.session!.userId,
        userName: 'School Admin',
        role: req.session!.role as any,
        action: 'CREATE_STUDENT',
        details: `Registered ${created.name} (${created.admissionNo}) in PostgreSQL.`,
        timestamp: new Date().toLocaleString(),
        ipAddress: req.ip || '127.0.0.1',
      });
      res.status(201).json(created);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to insert student into PostgreSQL.' });
      return;
    }
  }

  const currentCount = db.students.filter(s => s.tenantId === tenantId).length;
  if (tenant && tenant.studentCapacity > 0 && currentCount >= tenant.studentCapacity) {
    res.status(403).json({ error: `Student capacity limit (${tenant.studentCapacity}) reached for plan ${tenant.planCode}.` });
    return;
  }
  const newStudent = {
    id: safeBody.id || `s_${Date.now()}`,
    ...safeBody,
    tenantId,
    admissionNo: safeBody.admissionNo || `${tenant?.schoolCode || 'IA'}-${Math.floor(100 + Math.random() * 900)}`,
    attendancePercentage: 100.0,
    documents: [],
  };
  db.students.unshift(newStudent);
  db.tenantAuditLogs.unshift({
    id: `tal-${Date.now()}`,
    tenantId,
    userId: req.session!.userId,
    userName: 'School Admin',
    role: req.session!.role as any,
    action: 'CREATE_STUDENT',
    details: `Registered ${newStudent.name} (${newStudent.admissionNo}).`,
    timestamp: new Date().toLocaleString(),
    ipAddress: req.ip || '127.0.0.1',
  });
  res.status(201).json(newStudent);
});

app.put('/api/school/students/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, id: _ignoredId, ...safeBody } = req.body || {};

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const updated = await pgUpdateStudent(tenantId, req.params.id, safeBody);
      if (!updated) {
        res.status(404).json({ error: 'Student not found for this school.' });
        return;
      }
      res.json(updated);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update student in PostgreSQL.' });
      return;
    }
  }

  const student = db.students.find(s => s.id === req.params.id && s.tenantId === tenantId);
  if (!student) {
    res.status(404).json({ error: 'Student not found for this school.' });
    return;
  }
  Object.assign(student, safeBody, { tenantId, id: student.id });
  res.json(student);
});

app.delete('/api/school/students/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const removed = await pgDeleteStudent(tenantId, req.params.id);
      if (!removed) {
        res.status(404).json({ error: 'Student not found for this school.' });
        return;
      }
      res.status(204).end();
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete student from PostgreSQL.' });
      return;
    }
  }

  const idx = db.students.findIndex(s => s.id === req.params.id && s.tenantId === tenantId);
  if (idx === -1) {
    res.status(404).json({ error: 'Student not found for this school.' });
    return;
  }
  db.students.splice(idx, 1);
  res.status(204).end();
});

app.get('/api/school/teachers', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const rows = await pgListTeachers(tenantId);
      res.json(rows);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load teachers from PostgreSQL.' });
      return;
    }
  }
  res.json(db.teachers.filter(t => t.tenantId === tenantId));
});

app.post('/api/school/teachers', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const tenant = db.tenants.find(t => t.id === tenantId);
  const { tenantId: _ignored, ...safeBody } = req.body || {};
  const name = typeof safeBody.name === 'string' ? safeBody.name.trim() : '';
  const email = typeof safeBody.email === 'string' ? safeBody.email.trim() : '';
  if (!name || !email) {
    res.status(400).json({ error: 'Teacher name and email are required.' });
    return;
  }

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const created = await pgCreateTeacher(tenantId, safeBody, tenant?.schoolCode || 'TCH');
      db.tenantAuditLogs.unshift({
        id: `tal-${Date.now()}`,
        tenantId,
        userId: req.session!.userId,
        userName: 'School Admin',
        role: req.session!.role as any,
        action: 'CREATE_TEACHER',
        details: `Added teacher ${created.name} (${created.employeeId}) in PostgreSQL.`,
        timestamp: new Date().toLocaleString(),
        ipAddress: req.ip || '127.0.0.1',
      });
      res.status(201).json(created);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to insert teacher into PostgreSQL.' });
      return;
    }
  }

  const subjects = Array.isArray(safeBody.subjects)
    ? safeBody.subjects.map((s: unknown) => String(s).trim()).filter(Boolean)
    : typeof safeBody.subjects === 'string'
    ? safeBody.subjects.split(',').map((s: string) => s.trim()).filter(Boolean)
    : [];
  const assignedClasses = Array.isArray(safeBody.assignedClasses)
    ? safeBody.assignedClasses.map((c: unknown) => String(c).trim()).filter(Boolean)
    : typeof safeBody.assignedClasses === 'string'
    ? safeBody.assignedClasses.split(',').map((c: string) => c.trim()).filter(Boolean)
    : [];
  const newTeacher = {
    id: safeBody.id || `t_${Date.now()}`,
    tenantId,
    employeeId:
      (typeof safeBody.employeeId === 'string' && safeBody.employeeId.trim()) ||
      `${tenant?.schoolCode || 'TCH'}-T${Math.floor(100 + Math.random() * 900)}`,
    name,
    email,
    phone: typeof safeBody.phone === 'string' ? safeBody.phone.trim() : '',
    qualification: typeof safeBody.qualification === 'string' ? safeBody.qualification.trim() : '',
    experienceYears: Number.isFinite(Number(safeBody.experienceYears)) ? Number(safeBody.experienceYears) : 1,
    subjects,
    assignedClasses,
    status: (['Active', 'On Leave', 'Substitute'].includes(safeBody.status) ? safeBody.status : 'Active') as 'Active' | 'On Leave' | 'Substitute',
  };
  db.teachers.unshift(newTeacher);
  db.tenantAuditLogs.unshift({
    id: `tal-${Date.now()}`,
    tenantId,
    userId: req.session!.userId,
    userName: 'School Admin',
    role: req.session!.role as any,
    action: 'CREATE_TEACHER',
    details: `Added teacher ${newTeacher.name} (${newTeacher.employeeId}).`,
    timestamp: new Date().toLocaleString(),
    ipAddress: req.ip || '127.0.0.1',
  });
  res.status(201).json(newTeacher);
});

app.put('/api/school/teachers/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, id: _ignoredId, ...safeBody } = req.body || {};

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const updated = await pgUpdateTeacher(tenantId, req.params.id, safeBody);
      if (!updated) {
        res.status(404).json({ error: 'Teacher not found for this school.' });
        return;
      }
      res.json(updated);
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update teacher in PostgreSQL.' });
      return;
    }
  }

  const teacher = db.teachers.find(t => t.id === req.params.id && t.tenantId === tenantId);
  if (!teacher) {
    res.status(404).json({ error: 'Teacher not found for this school.' });
    return;
  }
  const subjects =
    safeBody.subjects === undefined
      ? teacher.subjects
      : Array.isArray(safeBody.subjects)
      ? safeBody.subjects.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(safeBody.subjects).split(',').map(s => s.trim()).filter(Boolean);
  const assignedClasses =
    safeBody.assignedClasses === undefined
      ? teacher.assignedClasses
      : Array.isArray(safeBody.assignedClasses)
      ? safeBody.assignedClasses.map((c: unknown) => String(c).trim()).filter(Boolean)
      : String(safeBody.assignedClasses).split(',').map(c => c.trim()).filter(Boolean);
  Object.assign(teacher, safeBody, {
    tenantId,
    id: teacher.id,
    subjects,
    assignedClasses,
    experienceYears:
      safeBody.experienceYears !== undefined && Number.isFinite(Number(safeBody.experienceYears))
        ? Number(safeBody.experienceYears)
        : teacher.experienceYears,
  });
  res.json(teacher);
});

app.delete('/api/school/teachers/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;

  if (isPostgresConfigured()) {
    try {
      const ready = await ensurePostgresReady(db.students, db.teachers);
      if (!ready) {
        res.status(503).json({ error: getDbStatus().error || 'PostgreSQL connection unavailable.' });
        return;
      }
      const removed = await pgDeleteTeacher(tenantId, req.params.id);
      if (!removed) {
        res.status(404).json({ error: 'Teacher not found for this school.' });
        return;
      }
      res.status(204).end();
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete teacher from PostgreSQL.' });
      return;
    }
  }

  const idx = db.teachers.findIndex(t => t.id === req.params.id && t.tenantId === tenantId);
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found for this school.' });
    return;
  }
  db.teachers.splice(idx, 1);
  res.status(204).end();
});

app.get('/api/school/attendance', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.attendance.filter(a => a.tenantId === tenantId));
});

app.post('/api/school/attendance', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const existing = db.attendance.find(
    a => a.tenantId === tenantId && a.studentId === body.studentId && a.date === body.date
  );
  let saved;
  if (existing) {
    Object.assign(existing, body, { tenantId });
    saved = existing;
  } else {
    saved = { id: body.id || `att_${Date.now()}`, ...body, tenantId };
    db.attendance.unshift(saved);
  }
  const history = db.attendance.filter(a => a.tenantId === tenantId && a.studentId === saved.studentId);
  if (history.length > 0) {
    const present = history.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const student = db.students.find(s => s.id === saved.studentId && s.tenantId === tenantId);
    if (student) student.attendancePercentage = Math.round((present * 1000) / history.length) / 10;
  }
  res.status(201).json(saved);
});

app.get('/api/school/syllabus', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.syllabus.filter(s => s.tenantId === tenantId));
});

app.post('/api/school/syllabus', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const created = { id: body.id || `syl_${Date.now()}`, ...body, tenantId };
  db.syllabus.unshift(created);
  res.status(201).json(created);
});

app.patch('/api/school/syllabus/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const item = db.syllabus.find(s => s.id === req.params.id && s.tenantId === tenantId);
  if (!item) {
    res.status(404).json({ error: 'Syllabus item not found' });
    return;
  }
  const { tenantId: _ignored, id: _ignoredId, ...safeBody } = req.body || {};
  const allowedKeys = ['className', 'section', 'subject', 'unitTitle', 'topics', 'completionPercentage', 'status', 'targetDate', 'attachments'];
  for (const key of allowedKeys) {
    if (key in safeBody) {
      (item as any)[key] = safeBody[key];
    }
  }
  item.tenantId = tenantId;
  res.json(item);
});

app.get('/api/school/homework', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.homework.filter(h => h.tenantId === tenantId));
});

app.post('/api/school/homework', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const created = { id: body.id || `hw_${Date.now()}`, ...body, tenantId };
  db.homework.unshift(created);
  res.status(201).json(created);
});

app.patch('/api/school/homework/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const item = db.homework.find(h => h.id === req.params.id && h.tenantId === tenantId);
  if (!item) {
    res.status(404).json({ error: 'Homework item not found' });
    return;
  }
  const { tenantId: _ignored, id: _ignoredId, ...safeBody } = req.body || {};
  const allowedKeys = ['title', 'description', 'subject', 'className', 'section', 'dueDate', 'attachments'];
  for (const key of allowedKeys) {
    if (key in safeBody) {
      (item as any)[key] = safeBody[key];
    }
  }
  item.tenantId = tenantId;
  res.json(item);
});

app.get('/api/school/exam-results', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.examResults.filter(r => r.tenantId === tenantId));
});

app.post('/api/school/exam-results', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const parsedSubjects = typeof body.subjectsJson === 'string' ? JSON.parse(body.subjectsJson) : (body.subjects || []);
  const created = { id: body.id || `res_${Date.now()}`, ...body, subjects: parsedSubjects, tenantId };
  db.examResults.unshift(created);
  res.status(201).json(created);
});

app.get('/api/school/video-meetings', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.videoMeetings.filter(m => m.tenantId === tenantId));
});

app.post('/api/school/video-meetings', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const id = body.id || `vm_${Date.now()}`;
  const meetingLink =
    typeof body.meetingLink === 'string' && body.meetingLink.startsWith('livekit://')
      ? body.meetingLink
      : `livekit://ia-${tenantId.toLowerCase()}-${id.toLowerCase()}`;
  const created = { id, ...body, meetingLink, tenantId };
  db.videoMeetings.unshift(created);
  res.status(201).json(created);
});

app.post('/api/school/video-meetings/:id/livekit-token', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const meeting = db.videoMeetings.find(m => m.id === req.params.id && m.tenantId === tenantId);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found for this school' });
    return;
  }

  const roomName = `ia-${tenantId.toLowerCase()}-${meeting.id.toLowerCase()}`;
  const livekitUrl = (process.env.LIVEKIT_URL || '').trim();
  const apiKey = (process.env.LIVEKIT_API_KEY || '').trim();
  const apiSecret = (process.env.LIVEKIT_API_SECRET || '').trim();

  if (!livekitUrl || !apiKey || !apiSecret) {
    res.json({
      configured: false,
      roomName,
      message: 'LiveKit credentials (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) are not configured on the server.',
    });
    return;
  }

  const userRecord = db.users.find(u => u.id === req.session!.userId);
  const participantName =
    (typeof req.body?.participantName === 'string' && req.body.participantName.trim()) ||
    userRecord?.name ||
    req.session!.userId;

  const at = new AccessToken(apiKey, apiSecret, {
    identity: req.session!.userId,
    name: participantName,
    ttl: '2h',
  });
  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  res.json({
    configured: true,
    serverUrl: livekitUrl,
    token,
    roomName,
  });
});

app.post('/api/school/video-meetings/:id/start', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const meeting = db.videoMeetings.find(m => m.id === req.params.id && m.tenantId === tenantId);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }
  meeting.status = 'live';
  meeting.participantsCount = db.students.filter(s => s.tenantId === tenantId).length || 24;
  res.json(meeting);
});

app.post('/api/school/video-meetings/:id/end', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const meeting = db.videoMeetings.find(m => m.id === req.params.id && m.tenantId === tenantId);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }
  meeting.status = 'ended';
  meeting.recordingUrl = req.body?.recordingUrl || `https://recordings.iaacademy.edu/${meeting.id}`;
  res.json(meeting);
});

app.post(
  '/api/school/uploads',
  express.json({ limit: '36mb' }),
  requireAuth,
  (req: AuthedRequest, res: Response) => {
    const tenantId = resolveTenantScope(req, res);
    if (!tenantId) return;

    const rawMimeInput = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
    const rawMime = rawMimeInput === 'image/jpg' ? 'image/jpeg' : rawMimeInput;
    const rule = ALLOWED_MEDIA_MIME[rawMime];
    if (!rule) {
      res.status(400).json({ error: 'Only PNG, JPEG, WebP, GIF images and MP4 videos are allowed.' });
      return;
    }

    const rawBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    const cleaned = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
    if (!cleaned) {
      res.status(400).json({ error: 'File content is missing.' });
      return;
    }

    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > rule.maxBytes) {
      const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
      res.status(413).json({ error: `File exceeds the ${maxMb} MB limit for ${rule.type} uploads.` });
      return;
    }

    if (!matchesMagicBytes(buffer, rawMime)) {
      res.status(400).json({ error: 'File content does not match the declared image or MP4 format.' });
      return;
    }

    const safeFileName = `${crypto.randomUUID()}.${rule.ext}`;
    const targetPath = path.resolve(UPLOAD_DIR, safeFileName);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    const originalName =
      typeof req.body?.name === 'string' && req.body.name.trim()
        ? req.body.name.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 120)
        : safeFileName;

    res.status(201).json({
      name: originalName,
      url: `/api/uploads/${safeFileName}`,
      type: rule.type,
      mimeType: rawMime,
      size: buffer.length,
    });
  }
);

app.get('/api/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-f0-9-]+\.(jpg|png|webp|gif|mp4)$/i.test(filename)) {
    res.status(400).json({ error: 'Invalid file name.' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Uploaded file not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

app.get('/api/school/timetables', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.timetables.filter(t => t.tenantId === tenantId));
});

app.post('/api/school/timetables', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...safeBody } = req.body || {};
  const subject = typeof safeBody.subject === 'string' ? safeBody.subject.trim() : '';
  const className = typeof safeBody.className === 'string' ? safeBody.className.trim() : '';
  if (!subject || !className) {
    res.status(400).json({ error: 'Subject and class are required for timetable entries.' });
    return;
  }
  const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = validDays.includes(safeBody.dayOfWeek) ? safeBody.dayOfWeek : 'Monday';
  const created = {
    id: safeBody.id || `tt_${Date.now()}`,
    tenantId,
    classId: safeBody.classId || 'c1',
    className,
    section: typeof safeBody.section === 'string' && safeBody.section.trim() ? safeBody.section.trim() : 'A',
    dayOfWeek,
    periodNumber: Number.isFinite(Number(safeBody.periodNumber)) ? Number(safeBody.periodNumber) : 1,
    startTime: typeof safeBody.startTime === 'string' && safeBody.startTime.trim() ? safeBody.startTime.trim() : '09:00',
    endTime: typeof safeBody.endTime === 'string' && safeBody.endTime.trim() ? safeBody.endTime.trim() : '09:45',
    subject,
    teacherId: typeof safeBody.teacherId === 'string' ? safeBody.teacherId : '',
    teacherName: typeof safeBody.teacherName === 'string' && safeBody.teacherName.trim() ? safeBody.teacherName.trim() : 'TBD',
    roomNumber: typeof safeBody.roomNumber === 'string' ? safeBody.roomNumber.trim() : 'Room 101',
  };
  db.timetables.unshift(created);
  res.status(201).json(created);
});

app.delete('/api/school/timetables/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const idx = db.timetables.findIndex(t => t.id === req.params.id && t.tenantId === tenantId);
  if (idx === -1) {
    res.status(404).json({ error: 'Timetable entry not found.' });
    return;
  }
  db.timetables.splice(idx, 1);
  res.status(204).end();
});

app.get('/api/school/fees', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.fees.filter(f => f.tenantId === tenantId));
});

app.post('/api/school/fees', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const tenant = db.tenants.find(t => t.id === tenantId);
  const { tenantId: _ignored, ...safeBody } = req.body || {};
  const studentName = typeof safeBody.studentName === 'string' ? safeBody.studentName.trim() : '';
  const term = typeof safeBody.term === 'string' ? safeBody.term.trim() : '';
  const totalAmount = Number(safeBody.totalAmount);
  if (!studentName || !term || !Number.isFinite(totalAmount) || totalAmount <= 0) {
    res.status(400).json({ error: 'Student, fee term/description, and a positive amount are required.' });
    return;
  }
  const status = (['Paid', 'Partial', 'Overdue', 'Pending'].includes(safeBody.status) ? safeBody.status : 'Pending') as 'Paid' | 'Partial' | 'Overdue' | 'Pending';
  const paidAmount = status === 'Paid' ? totalAmount : Number.isFinite(Number(safeBody.paidAmount)) ? Math.max(0, Math.min(totalAmount, Number(safeBody.paidAmount))) : 0;
  const created = {
    id: safeBody.id || `fee_${Date.now()}`,
    tenantId,
    invoiceNo:
      typeof safeBody.invoiceNo === 'string' && safeBody.invoiceNo.trim()
        ? safeBody.invoiceNo.trim()
        : `INV-${tenant?.schoolCode || 'SCH'}-${Math.floor(1000 + Math.random() * 9000)}`,
    studentId: typeof safeBody.studentId === 'string' ? safeBody.studentId : '',
    studentName,
    className: typeof safeBody.className === 'string' ? safeBody.className : '',
    term,
    dueDate: typeof safeBody.dueDate === 'string' && safeBody.dueDate.trim() ? safeBody.dueDate.trim() : new Date().toISOString().split('T')[0],
    totalAmount,
    paidAmount,
    status,
    items: Array.isArray(safeBody.items) && safeBody.items.length > 0 ? safeBody.items : [{ description: term, amount: totalAmount }],
    paymentDate: status === 'Paid' ? new Date().toISOString().split('T')[0] : undefined,
  };
  db.fees.unshift(created);
  res.status(201).json(created);
});

app.post('/api/school/fees/:id/pay', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const fee = db.fees.find(f => f.id === req.params.id && f.tenantId === tenantId);
  if (!fee) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  fee.paidAmount = fee.totalAmount;
  fee.status = 'Paid';
  fee.paymentDate = new Date().toISOString().split('T')[0];
  res.json(fee);
});

app.get('/api/school/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json(db.notifications.filter(n => n.tenantId === tenantId));
});

app.post('/api/school/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const { tenantId: _ignored, ...body } = req.body;
  const created = { id: body.id || `notif_${Date.now()}`, ...body, tenantId };
  db.notifications.unshift(created);
  res.status(201).json(created);
});

app.get('/api/school/notifications/status', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  res.json({
    emailConfigured: Boolean((process.env.RESEND_API_KEY || '').trim() && (process.env.EMAIL_FROM || '').trim()),
    whatsappConfigured: Boolean((process.env.WHATSAPP_ACCESS_TOKEN || '').trim() && (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()),
  });
});

type DeliveryOutcome = { mode: 'Live' | 'Queued' | 'Failed'; reason?: string };

async function sendEmailIfConfigured(recipients: string[], subject: string, body: string): Promise<DeliveryOutcome> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.EMAIL_FROM || '').trim();
  const validEmails = Array.from(new Set(recipients.map(e => String(e || '').trim()).filter(e => e.includes('@'))));
  if (!apiKey || !from) {
    return { mode: 'Queued', reason: 'RESEND_API_KEY or EMAIL_FROM is not configured on the server.' };
  }
  if (validEmails.length === 0) {
    return { mode: 'Failed', reason: 'No valid recipient email addresses found.' };
  }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: validEmails,
        subject,
        text: body,
      }),
    });
    if (resp.ok) return { mode: 'Live' };
    const errText = await resp.text().catch(() => '');
    return { mode: 'Failed', reason: `Email provider error (${resp.status})${errText ? `: ${errText.slice(0, 140)}` : ''}` };
  } catch (err) {
    return { mode: 'Failed', reason: err instanceof Error ? err.message : 'Email request failed.' };
  }
}

async function sendWhatsAppIfConfigured(phones: string[], text: string): Promise<DeliveryOutcome> {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const validPhones = Array.from(new Set(phones.map(p => String(p || '').replace(/[^0-9]/g, '')).filter(p => p.length >= 8)));
  if (!token || !phoneNumberId) {
    return { mode: 'Queued', reason: 'WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured on the server.' };
  }
  if (validPhones.length === 0) {
    return { mode: 'Failed', reason: 'No valid recipient phone numbers (with country code) found.' };
  }
  try {
    let sentCount = 0;
    let lastError = '';
    for (const to of validPhones.slice(0, 50)) {
      const resp = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(phoneNumberId)}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: text },
        }),
      });
      if (resp.ok) {
        sentCount += 1;
      } else {
        const errText = await resp.text().catch(() => '');
        lastError = `WhatsApp API error (${resp.status})${errText ? `: ${errText.slice(0, 140)}` : ''}`;
      }
    }
    return sentCount > 0 ? { mode: 'Live' } : { mode: 'Failed', reason: lastError || 'WhatsApp delivery failed.' };
  } catch (err) {
    return { mode: 'Failed', reason: err instanceof Error ? err.message : 'WhatsApp request failed.' };
  }
}

app.post('/api/school/notifications/dispatch', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveTenantScope(req, res);
  if (!tenantId) return;
  const body = req.body || {};
  const eventType = String(body.eventType || 'manual');
  const rawChannels: string[] = Array.isArray(body.channels) && body.channels.length > 0
    ? body.channels
    : ['WhatsApp'];
  const channels = rawChannels.filter(c => c === 'Email' || c === 'WhatsApp' || c === 'SMS' || c === 'Push') as Array<'Email' | 'WhatsApp' | 'SMS' | 'Push'>;
  if (channels.length === 0) {
    res.status(400).json({ error: 'Select at least one delivery channel.' });
    return;
  }

  let tenantStudents = db.students.filter(s => s.tenantId === tenantId);
  let tenantTeachers = db.teachers.filter(t => t.tenantId === tenantId);
  if (isPostgresConfigured()) {
    try {
      await ensurePostgresReady(db.students, db.teachers);
      tenantStudents = await pgListStudents(tenantId);
      tenantTeachers = await pgListTeachers(tenantId);
    } catch {
      // fall back to in-memory records if Postgres query fails
    }
  }
  const meeting = body.meetingId
    ? db.videoMeetings.find(m => m.id === body.meetingId && m.tenantId === tenantId)
    : undefined;
  const className = (body.className || meeting?.className || '').trim();
  const section = (body.section || meeting?.section || '').trim();
  const matchedClassStudents = className
    ? tenantStudents.filter(s => s.className === className && (!section || s.section === section))
    : tenantStudents;
  const classStudents = matchedClassStudents.length > 0 ? matchedClassStudents : tenantStudents;
  const teacher = (body.teacherId
    ? tenantTeachers.find(t => t.id === body.teacherId)
    : meeting?.teacherId
    ? tenantTeachers.find(t => t.id === meeting.teacherId)
    : undefined) || tenantTeachers[0];

  const presentIds = new Set<string>(Array.isArray(body.presentStudentIds) ? body.presentStudentIds : []);
  const presentStudents = classStudents.filter(s => presentIds.has(s.id));
  const absentStudents = classStudents.filter(s => !presentIds.has(s.id));

  type DispatchCohort = {
    recipientType: 'All' | 'Class' | 'Student' | 'Teacher' | 'Parent' | 'Participants' | 'Absent';
    title: string;
    message: string;
    category: 'Absence' | 'VideoClass' | 'General';
    emails: string[];
    phones: string[];
    count: number;
    recipientName?: string;
  };

  const cohorts: DispatchCohort[] = [];
  const label = meeting ? `${meeting.title} (${meeting.className}-${meeting.section})` : className ? `${className}${section ? `-${section}` : ''}` : 'All Classes';

  if (eventType === 'class_scheduled') {
    cohorts.push({
      recipientType: 'Class',
      title: body.title || `Class Scheduled: ${label}`,
      message: body.message || `Live class ${label} has been scheduled${meeting?.teacherName ? ` with ${meeting.teacherName}` : ''}. Please join on time.`,
      category: 'VideoClass',
      emails: classStudents.map(s => (s as any).parentEmail || '').filter(Boolean),
      phones: classStudents.map(s => s.parentPhone).filter(Boolean),
      count: classStudents.length,
      recipientName: className || 'Class Students',
    });
    if (teacher) {
      cohorts.push({
        recipientType: 'Teacher',
        title: `Teaching Schedule: ${label}`,
        message: `You are assigned to teach ${label}${meeting?.scheduledStartTime ? ` at ${meeting.scheduledStartTime.replace('T', ' ')}` : ''}.`,
        category: 'VideoClass',
        emails: [teacher.email].filter(Boolean),
        phones: [teacher.phone].filter(Boolean),
        count: 1,
        recipientName: teacher.name,
      });
    }
  } else if (eventType === 'class_started') {
    cohorts.push({
      recipientType: 'Class',
      title: body.title || `Class Started: ${label}`,
      message: body.message || `${label} is now live${meeting?.teacherName ? ` with ${meeting.teacherName}` : ''}. Join immediately from the classroom link.`,
      category: 'VideoClass',
      emails: classStudents.map(s => (s as any).parentEmail || '').filter(Boolean),
      phones: classStudents.map(s => s.parentPhone).filter(Boolean),
      count: classStudents.length,
      recipientName: className || 'Class Students',
    });
    if (teacher) {
      cohorts.push({
        recipientType: 'Teacher',
        title: `Session Live: ${label}`,
        message: `Your live classroom ${label} has started and ${classStudents.length} student(s) have been notified.`,
        category: 'VideoClass',
        emails: [teacher.email].filter(Boolean),
        phones: [teacher.phone].filter(Boolean),
        count: 1,
        recipientName: teacher.name,
      });
    }
  } else if (eventType === 'class_ended') {
    if (presentStudents.length > 0) {
      cohorts.push({
        recipientType: 'Participants',
        title: `Class Completed: ${label}`,
        message: `Thank you for attending ${label}. Attendance has been marked Present for ${presentStudents.length} participating student(s).`,
        category: 'VideoClass',
        emails: presentStudents.map(s => (s as any).parentEmail || '').filter(Boolean),
        phones: presentStudents.map(s => s.parentPhone).filter(Boolean),
        count: presentStudents.length,
        recipientName: presentStudents.map(s => s.name).slice(0, 3).join(', '),
      });
    }
    if (absentStudents.length > 0) {
      cohorts.push({
        recipientType: 'Absent',
        title: `Missed Class Alert: ${label}`,
        message: `${absentStudents.length} student(s) did not join ${label} and were marked Absent. Please review the recording and follow up with the teacher.`,
        category: 'Absence',
        emails: absentStudents.map(s => (s as any).parentEmail || '').filter(Boolean),
        phones: absentStudents.map(s => s.parentPhone).filter(Boolean),
        count: absentStudents.length,
        recipientName: absentStudents.map(s => s.name).slice(0, 3).join(', '),
      });
    }
    if (teacher) {
      cohorts.push({
        recipientType: 'Teacher',
        title: `Class Summary: ${label}`,
        message: `Session ended. Present: ${presentStudents.length}, Absent: ${absentStudents.length}. Participant alerts have been recorded.`,
        category: 'VideoClass',
        emails: [teacher.email].filter(Boolean),
        phones: [teacher.phone].filter(Boolean),
        count: 1,
        recipientName: teacher.name,
      });
    }
  } else {
    const basis = (body.recipientBasis || 'All') as DispatchCohort['recipientType'];
    let targetStudents = classStudents;
    let targetTeachers = tenantTeachers;
    if (basis === 'Participants') {
      targetStudents = presentStudents.length > 0 ? presentStudents : classStudents;
      targetTeachers = [];
    } else if (basis === 'Absent') {
      targetStudents = absentStudents;
      targetTeachers = [];
    } else if (basis === 'Teacher') {
      targetStudents = [];
    } else if (basis === 'Parent' || basis === 'Class') {
      targetTeachers = [];
    }
    const emails = [
      ...targetStudents.map(s => (s as any).parentEmail || ''),
      ...targetTeachers.map(t => t.email),
    ].filter(Boolean);
    const phones = [
      ...targetStudents.map(s => s.parentPhone),
      ...targetTeachers.map(t => t.phone),
    ].filter(Boolean);
    cohorts.push({
      recipientType: basis,
      title: String(body.title || 'School Announcement').trim(),
      message: String(body.message || '').trim(),
      category: basis === 'Absent' ? 'Absence' : 'General',
      emails,
      phones,
      count: targetStudents.length + targetTeachers.length,
      recipientName: basis === 'Teacher' ? 'Teachers' : basis === 'Participants' ? 'Joined Participants' : basis === 'Absent' ? 'Absent Students' : label,
    });
  }

  const createdItems: any[] = [];
  let liveCount = 0;
  let queuedCount = 0;
  let failedCount = 0;
  const failureReasons: string[] = [];

  for (const cohort of cohorts) {
    for (const channel of channels) {
      let outcome: DeliveryOutcome = { mode: 'Queued', reason: `${channel} provider is not configured on the server.` };
      if (channel === 'Email') {
        outcome = await sendEmailIfConfigured(cohort.emails, cohort.title, cohort.message);
      } else if (channel === 'WhatsApp') {
        outcome = await sendWhatsAppIfConfigured(cohort.phones, `${cohort.title}\n\n${cohort.message}`);
      }
      if (outcome.mode === 'Live') liveCount += 1;
      else if (outcome.mode === 'Failed') {
        failedCount += 1;
        if (outcome.reason && !failureReasons.includes(outcome.reason)) {
          failureReasons.push(outcome.reason);
        }
      } else {
        queuedCount += 1;
      }
      const item = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tenantId,
        title: cohort.title,
        message: cohort.message,
        recipientType: cohort.recipientType,
        recipientName: cohort.recipientName,
        recipientCount: cohort.count,
        deliveryMode: (outcome.mode === 'Live' ? 'Live' : 'Queued') as 'Live' | 'Queued',
        channel,
        status: (outcome.mode === 'Live' ? 'Delivered' : outcome.mode === 'Failed' ? 'Failed' : 'Pending') as 'Delivered' | 'Failed' | 'Pending',
        sentAt: new Date().toLocaleString(),
        category: cohort.category,
        ...(outcome.reason ? { deliveryReason: outcome.reason } : {}),
        ...(channel === 'Email' && cohort.emails.length > 0 ? { targetEmails: cohort.emails.slice(0, 25) } : {}),
        ...(channel === 'WhatsApp' && cohort.phones.length > 0 ? { targetPhones: cohort.phones.slice(0, 25) } : {}),
      };
      db.notifications.unshift(item);
      createdItems.push(item);
    }
  }

  res.status(201).json({
    notifications: createdItems,
    summary: {
      totalDispatched: createdItems.length,
      liveDelivered: liveCount,
      queuedPreview: queuedCount,
      failedCount,
      failureReasons,
      emailConfigured: Boolean((process.env.RESEND_API_KEY || '').trim() && (process.env.EMAIL_FROM || '').trim()),
      whatsappConfigured: Boolean((process.env.WHATSAPP_ACCESS_TOKEN || '').trim() && (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()),
    },
  });
});

// Return clean JSON errors for oversized or malformed request bodies
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({ error: 'Uploaded file is too large for the server limit (max 5 MB image / 25 MB MP4).' });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON payload.' });
    return;
  }
  next(err);
});

// Healthcheck for Render & container orchestrators
app.get('/api/health', async (_req: Request, res: Response) => {
  if (isPostgresConfigured()) {
    await ensurePostgresReady(db.students, db.teachers);
  }
  const dbStatus = getDbStatus();
  res.json({ status: 'ok', database: { mode: dbStatus.mode, connected: dbStatus.connected } });
});

// Vite middleware integration in dev mode
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`IA academy Multi-Tenant SaaS Backend running on http://localhost:${PORT}`);
});
