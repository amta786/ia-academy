import pg from 'pg';
import crypto from 'crypto';
import type { Student, Teacher } from './src/types.ts';

const { Pool } = pg;

function resolveDatabaseConfig(): pg.PoolConfig | null {
  const rawUrl = (process.env.DATABASE_URL || process.env.DB_URL || '').trim();
  if (!rawUrl) return null;

  // Support both postgresql:// and jdbc:postgresql:// formats
  const normalizedUrl = rawUrl.replace(/^jdbc:/i, '');
  const needsSsl =
    /sslmode=(require|verify-ca|verify-full)/i.test(normalizedUrl) ||
    /neon\.tech|render\.com|supabase\.co|amazonaws\.com/i.test(normalizedUrl);

  const user = (process.env.DB_USER || '').trim() || undefined;
  const password = (process.env.DB_PASSWORD || '').trim() || undefined;

  return {
    connectionString: normalizedUrl,
    ...(user && !/^postgres(ql)?:\/\/[^/@]+@/i.test(normalizedUrl) ? { user } : {}),
    ...(password && !/^postgres(ql)?:\/\/[^:@]+:[^@]+@/i.test(normalizedUrl) ? { password } : {}),
    ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

let pool: pg.Pool | null = null;
let initPromise: Promise<boolean> | null = null;
let lastDbError: string | null = null;
let dbReady = false;

export function isPostgresConfigured(): boolean {
  return Boolean((process.env.DATABASE_URL || process.env.DB_URL || '').trim());
}

export function getDbStatus(): { mode: 'postgres' | 'memory'; connected: boolean; error?: string } {
  if (!isPostgresConfigured()) {
    return { mode: 'memory', connected: false };
  }
  return {
    mode: 'postgres',
    connected: dbReady,
    ...(lastDbError ? { error: lastDbError } : {}),
  };
}

export async function ensurePostgresReady(
  seedStudents: Student[] = [],
  seedTeachers: Teacher[] = []
): Promise<boolean> {
  if (!isPostgresConfigured()) return false;
  if (dbReady && pool) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const cfg = resolveDatabaseConfig();
      if (!cfg) return false;
      pool = new Pool(cfg);

      // Ensure tables match Spring Boot JPA schema (students & teachers)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS students (
          id VARCHAR(128) PRIMARY KEY,
          tenant_id VARCHAR(128) NOT NULL,
          admission_no VARCHAR(128) UNIQUE NOT NULL,
          name VARCHAR(255) NOT NULL,
          gender VARCHAR(32),
          dob DATE,
          class_id VARCHAR(128),
          class_name VARCHAR(128),
          section VARCHAR(64),
          roll_no INTEGER,
          parent_id VARCHAR(128),
          parent_name VARCHAR(255),
          parent_phone VARCHAR(64),
          parent_email VARCHAR(255),
          address TEXT,
          emergency_contact VARCHAR(128),
          admission_date DATE,
          attendance_percentage DOUBLE PRECISION DEFAULT 100.0
        )
      `);

      await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_email VARCHAR(255)`);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS teachers (
          id VARCHAR(128) PRIMARY KEY,
          tenant_id VARCHAR(128) NOT NULL,
          employee_id VARCHAR(128) NOT NULL,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL,
          phone VARCHAR(64),
          qualification VARCHAR(255),
          experience_years INTEGER DEFAULT 1,
          subjects_json TEXT DEFAULT '[]',
          assigned_classes_json TEXT DEFAULT '[]',
          status VARCHAR(64) DEFAULT 'Active'
        )
      `);

      const sc = await pool.query('SELECT COUNT(*)::int AS cnt FROM students');
      if (sc.rows[0]?.cnt === 0 && seedStudents.length > 0) {
        for (const s of seedStudents) {
          await pool.query(
            `INSERT INTO students (
              id, tenant_id, admission_no, name, gender, dob, class_id, class_name,
              section, roll_no, parent_id, parent_name, parent_phone, parent_email,
              address, emergency_contact, admission_date, attendance_percentage
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
            ON CONFLICT (id) DO NOTHING`,
            [
              s.id,
              s.tenantId,
              s.admissionNo,
              s.name,
              s.gender || null,
              s.dob || null,
              s.classId || null,
              s.className || null,
              s.section || null,
              s.rollNo ?? null,
              s.parentId || null,
              s.parentName || null,
              s.parentPhone || null,
              s.parentEmail || null,
              s.address || null,
              s.emergencyContact || null,
              s.admissionDate || null,
              s.attendancePercentage ?? 100.0,
            ]
          );
        }
      }

      const tc = await pool.query('SELECT COUNT(*)::int AS cnt FROM teachers');
      if (tc.rows[0]?.cnt === 0 && seedTeachers.length > 0) {
        for (const t of seedTeachers) {
          await pool.query(
            `INSERT INTO teachers (
              id, tenant_id, employee_id, name, email, phone, qualification,
              experience_years, subjects_json, assigned_classes_json, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            ON CONFLICT (id) DO NOTHING`,
            [
              t.id,
              t.tenantId,
              t.employeeId,
              t.name,
              t.email,
              t.phone || null,
              t.qualification || null,
              t.experienceYears ?? 1,
              JSON.stringify(t.subjects || []),
              JSON.stringify(t.assignedClasses || []),
              t.status || 'Active',
            ]
          );
        }
      }

      dbReady = true;
      lastDbError = null;
      return true;
    } catch (err) {
      lastDbError = err instanceof Error ? err.message : 'PostgreSQL connection failed';
      dbReady = false;
      pool = null;
      return false;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

const formatIsoDate = (val: unknown): string => {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  return String(val).slice(0, 10);
};

const safeJsonArray = (raw: unknown): string[] => {
  if (Array.isArray(raw)) return raw.map(v => String(v).trim()).filter(Boolean);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(v => String(v).trim()).filter(Boolean);
    } catch {
      return raw.split(',').map(v => v.trim()).filter(Boolean);
    }
  }
  return [];
};

const rowToStudent = (r: Record<string, any>): Student => ({
  id: r.id,
  tenantId: r.tenant_id,
  admissionNo: r.admission_no,
  name: r.name,
  gender: (r.gender || 'Other') as Student['gender'],
  dob: formatIsoDate(r.dob),
  classId: r.class_id || '',
  className: r.class_name || '',
  section: r.section || '',
  rollNo: r.roll_no != null ? Number(r.roll_no) : 0,
  parentId: r.parent_id || '',
  parentName: r.parent_name || '',
  parentPhone: r.parent_phone || '',
  parentEmail: r.parent_email || undefined,
  address: r.address || '',
  emergencyContact: r.emergency_contact || '',
  admissionDate: formatIsoDate(r.admission_date),
  documents: [],
  attendancePercentage: r.attendance_percentage != null ? Number(r.attendance_percentage) : 100.0,
});

const rowToTeacher = (r: Record<string, any>): Teacher => ({
  id: r.id,
  tenantId: r.tenant_id,
  employeeId: r.employee_id,
  name: r.name,
  email: r.email,
  phone: r.phone || '',
  qualification: r.qualification || '',
  experienceYears: r.experience_years != null ? Number(r.experience_years) : 1,
  subjects: safeJsonArray(r.subjects_json),
  assignedClasses: safeJsonArray(r.assigned_classes_json),
  status: (['Active', 'On Leave', 'Substitute'].includes(r.status) ? r.status : 'Active') as Teacher['status'],
});

const genId = (prefix: string) => `${prefix}_${crypto.randomBytes(6).toString('hex')}`;

export async function pgListStudents(tenantId: string): Promise<Student[]> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const res = await pool.query(
    'SELECT * FROM students WHERE tenant_id = $1 ORDER BY admission_date DESC NULLS LAST, name ASC',
    [tenantId]
  );
  return res.rows.map(rowToStudent);
}

export async function pgCreateStudent(tenantId: string, body: Record<string, any>, schoolCode = 'IA'): Promise<Student> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : genId('s');
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw new Error('Student name is required.');

  let admissionNo =
    typeof body.admissionNo === 'string' && body.admissionNo.trim()
      ? body.admissionNo.trim()
      : `${schoolCode}-${crypto.randomInt(1000, 9999)}`;

  // Ensure admissionNo uniqueness
  const dup = await pool.query('SELECT id FROM students WHERE admission_no = $1 LIMIT 1', [admissionNo]);
  if (dup.rows.length > 0) {
    admissionNo = `${schoolCode}-${crypto.randomInt(1000, 9999)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  }

  const dob = typeof body.dob === 'string' && body.dob.trim() ? body.dob.trim() : null;
  const admissionDate =
    typeof body.admissionDate === 'string' && body.admissionDate.trim()
      ? body.admissionDate.trim()
      : new Date().toISOString().split('T')[0];

  const res = await pool.query(
    `INSERT INTO students (
      id, tenant_id, admission_no, name, gender, dob, class_id, class_name,
      section, roll_no, parent_id, parent_name, parent_phone, parent_email,
      address, emergency_contact, admission_date, attendance_percentage
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
    RETURNING *`,
    [
      id,
      tenantId,
      admissionNo,
      name,
      body.gender || 'Other',
      dob,
      body.classId || null,
      body.className || null,
      body.section || null,
      Number.isFinite(Number(body.rollNo)) ? Number(body.rollNo) : null,
      body.parentId || null,
      body.parentName || null,
      body.parentPhone || null,
      typeof body.parentEmail === 'string' && body.parentEmail.trim() ? body.parentEmail.trim() : null,
      body.address || null,
      body.emergencyContact || null,
      admissionDate,
      Number.isFinite(Number(body.attendancePercentage)) ? Number(body.attendancePercentage) : 100.0,
    ]
  );
  return rowToStudent(res.rows[0]);
}

export async function pgUpdateStudent(tenantId: string, id: string, body: Record<string, any>): Promise<Student | null> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const existing = await pool.query('SELECT * FROM students WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
  if (existing.rows.length === 0) return null;
  const cur = existing.rows[0];

  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : cur.name;
  const dob =
    body.dob === undefined
      ? cur.dob
      : typeof body.dob === 'string' && body.dob.trim()
      ? body.dob.trim()
      : null;
  const admissionDate =
    body.admissionDate === undefined
      ? cur.admission_date
      : typeof body.admissionDate === 'string' && body.admissionDate.trim()
      ? body.admissionDate.trim()
      : cur.admission_date;

  const res = await pool.query(
    `UPDATE students SET
      name = $1,
      gender = $2,
      dob = $3,
      class_name = $4,
      section = $5,
      roll_no = $6,
      parent_name = $7,
      parent_phone = $8,
      parent_email = $9,
      address = $10,
      emergency_contact = $11,
      admission_date = $12,
      attendance_percentage = $13
     WHERE id = $14 AND tenant_id = $15
     RETURNING *`,
    [
      name,
      body.gender ?? cur.gender,
      dob,
      body.className ?? cur.class_name,
      body.section ?? cur.section,
      body.rollNo !== undefined && Number.isFinite(Number(body.rollNo)) ? Number(body.rollNo) : cur.roll_no,
      body.parentName ?? cur.parent_name,
      body.parentPhone ?? cur.parent_phone,
      body.parentEmail !== undefined
        ? (typeof body.parentEmail === 'string' && body.parentEmail.trim() ? body.parentEmail.trim() : null)
        : cur.parent_email,
      body.address ?? cur.address,
      body.emergencyContact ?? cur.emergency_contact,
      admissionDate,
      body.attendancePercentage !== undefined && Number.isFinite(Number(body.attendancePercentage))
        ? Number(body.attendancePercentage)
        : cur.attendance_percentage,
      id,
      tenantId,
    ]
  );
  return rowToStudent(res.rows[0]);
}

export async function pgDeleteStudent(tenantId: string, id: string): Promise<boolean> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const res = await pool.query('DELETE FROM students WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
  return (res.rowCount ?? 0) > 0;
}

export async function pgListTeachers(tenantId: string): Promise<Teacher[]> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const res = await pool.query(
    'SELECT * FROM teachers WHERE tenant_id = $1 ORDER BY name ASC',
    [tenantId]
  );
  return res.rows.map(rowToTeacher);
}

export async function pgCreateTeacher(tenantId: string, body: Record<string, any>, schoolCode = 'TCH'): Promise<Teacher> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : genId('t');
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!name || !email) throw new Error('Teacher name and email are required.');

  const employeeId =
    typeof body.employeeId === 'string' && body.employeeId.trim()
      ? body.employeeId.trim()
      : `${schoolCode}-T${crypto.randomInt(100, 999)}`;

  const status = ['Active', 'On Leave', 'Substitute'].includes(body.status) ? body.status : 'Active';

  const res = await pool.query(
    `INSERT INTO teachers (
      id, tenant_id, employee_id, name, email, phone, qualification,
      experience_years, subjects_json, assigned_classes_json, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *`,
    [
      id,
      tenantId,
      employeeId,
      name,
      email,
      typeof body.phone === 'string' ? body.phone.trim() : null,
      typeof body.qualification === 'string' ? body.qualification.trim() : null,
      Number.isFinite(Number(body.experienceYears)) ? Number(body.experienceYears) : 1,
      JSON.stringify(safeJsonArray(body.subjects)),
      JSON.stringify(safeJsonArray(body.assignedClasses)),
      status,
    ]
  );
  return rowToTeacher(res.rows[0]);
}

export async function pgUpdateTeacher(tenantId: string, id: string, body: Record<string, any>): Promise<Teacher | null> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const existing = await pool.query('SELECT * FROM teachers WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
  if (existing.rows.length === 0) return null;
  const cur = existing.rows[0];

  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : cur.name;
  const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim() : cur.email;
  const status =
    body.status !== undefined && ['Active', 'On Leave', 'Substitute'].includes(body.status)
      ? body.status
      : cur.status;

  const res = await pool.query(
    `UPDATE teachers SET
      name = $1,
      email = $2,
      phone = $3,
      qualification = $4,
      experience_years = $5,
      subjects_json = $6,
      assigned_classes_json = $7,
      status = $8
     WHERE id = $9 AND tenant_id = $10
     RETURNING *`,
    [
      name,
      email,
      body.phone !== undefined ? (typeof body.phone === 'string' ? body.phone.trim() : null) : cur.phone,
      body.qualification !== undefined
        ? (typeof body.qualification === 'string' ? body.qualification.trim() : null)
        : cur.qualification,
      body.experienceYears !== undefined && Number.isFinite(Number(body.experienceYears))
        ? Number(body.experienceYears)
        : cur.experience_years,
      body.subjects !== undefined ? JSON.stringify(safeJsonArray(body.subjects)) : cur.subjects_json,
      body.assignedClasses !== undefined
        ? JSON.stringify(safeJsonArray(body.assignedClasses))
        : cur.assigned_classes_json,
      status,
      id,
      tenantId,
    ]
  );
  return rowToTeacher(res.rows[0]);
}

export async function pgDeleteTeacher(tenantId: string, id: string): Promise<boolean> {
  if (!pool) throw new Error('PostgreSQL pool not initialized');
  const res = await pool.query('DELETE FROM teachers WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
  return (res.rowCount ?? 0) > 0;
}
