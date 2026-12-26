import type {
  AttendanceRecord,
  ClassSyllabus,
  ExamResult,
  FeeInvoice,
  Homework,
  MediaAttachment,
  NotificationItem,
  SchoolModuleKey,
  Student,
  SubscriptionInvoice,
  SubscriptionPlan,
  Teacher,
  Tenant,
  TenantStatus,
  TenantSubscription,
  TimetableEntry,
  VideoMeeting,
} from '../types';

const AUTH_TOKEN_KEY = 'ia_academy_auth_token';
const AUTH_EMAIL_KEY = 'ia_academy_auth_email';
const ACTIVE_TENANT_HEADER_KEY = 'ia_academy_active_tenant_header';

export const getApiBaseUrl = (): string => {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (/^wss?:\/\//i.test(raw) || raw.includes('.livekit.cloud')) {
    return '';
  }
  return /^https?:\/\//i.test(raw) ? raw : '';
};

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token: string): void => {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // ignore storage quota errors
  }
};

export const getAuthEmail = (): string | null => {
  try {
    return localStorage.getItem(AUTH_EMAIL_KEY);
  } catch {
    return null;
  }
};

export const setAuthEmail = (email: string): void => {
  try {
    localStorage.setItem(AUTH_EMAIL_KEY, email);
  } catch {
    // ignore storage quota errors
  }
};

export const clearAuthToken = (): void => {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_EMAIL_KEY);
  } catch {
    // ignore storage errors
  }
};

export const setActiveTenantHeader = (tenantId?: string): void => {
  try {
    if (tenantId) {
      localStorage.setItem(ACTIVE_TENANT_HEADER_KEY, tenantId);
    } else {
      localStorage.removeItem(ACTIVE_TENANT_HEADER_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

export const getActiveTenantHeader = (): string | null => {
  try {
    return localStorage.getItem(ACTIVE_TENANT_HEADER_KEY);
  } catch {
    return null;
  }
};

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true,
  networkRetriesLeft = 2
): Promise<ApiResult<T>> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const tenantHeader = getActiveTenantHeader();
  if (tenantHeader && !headers.has('X-Tenant-Id')) {
    headers.set('X-Tenant-Id', tenantHeader);
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (
      (response.status === 401 || response.status === 403) &&
      allowRetry &&
      !normalizedPath.startsWith('/api/auth/')
    ) {
      const savedEmail = getAuthEmail() || 'superadmin@iaacademy.edu';
      const reauth = await loginToBackend(savedEmail);
      if (reauth.ok && reauth.data?.token) {
        return apiFetch<T>(path, options, false, networkRetriesLeft);
      }
    }

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? await response.json() : undefined;

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error:
          (body && typeof body.error === 'string' && body.error) ||
          `Request failed (${response.status})`,
      };
    }

    if (response.status !== 204 && !isJson) {
      return {
        ok: false,
        status: response.status,
        error: 'Backend returned HTML instead of JSON. Verify backend server or VITE_API_BASE_URL.',
      };
    }

    return {
      ok: true,
      status: response.status,
      data: body as T,
    };
  } catch (err) {
    if (networkRetriesLeft > 0) {
      if (baseUrl) {
        try {
          await fetch(`${baseUrl}/api/health`, { mode: 'no-cors' });
        } catch {
          // best-effort wake-up ping
        }
      }
      await sleep(networkRetriesLeft === 2 ? 1200 : 2500);
      return apiFetch<T>(path, options, allowRetry, networkRetriesLeft - 1);
    }

    const detail = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      status: 0,
      error: baseUrl
        ? `Cannot reach backend at ${baseUrl} (${detail}). Wait 30s if the Render server is waking up, then click Retry.`
        : `Cannot reach API server (${detail}).`,
    };
  }
}

export interface LoginResponse {
  token: string;
  role: string;
  tenantId?: string;
  isPlatformSuperAdmin?: boolean;
}

export async function loginToBackend(
  email: string,
  schoolSlug?: string,
  tenantId?: string
): Promise<ApiResult<LoginResponse>> {
  const res = await apiFetch<LoginResponse>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({
        email,
        ...(schoolSlug ? { schoolSlug } : {}),
        ...(tenantId ? { tenantId } : {}),
      }),
    },
    false
  );

  if (res.ok && res.data?.token) {
    setAuthToken(res.data.token);
    setAuthEmail(email);
  }

  return res;
}

const isTokenValidForEmail = (token: string | null, email: string): boolean => {
  if (!token) return false;
  const savedEmail = getAuthEmail();
  if (!savedEmail || savedEmail.toLowerCase() !== email.trim().toLowerCase()) {
    return false;
  }
  try {
    const parts = token.split('.');
    // Support both custom 2-part payload.sig tokens and standard 3-part JWTs
    const payloadPart = parts.length === 2 ? parts[0] : parts.length === 3 ? parts[1] : '';
    if (!payloadPart) return false;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof decoded.exp === 'number') {
      // Standard JWT exp is in seconds; our Spring/Express exp is in ms
      const expMs = decoded.exp < 1e12 ? decoded.exp * 1000 : decoded.exp;
      if (Date.now() >= expMs - 30_000) return false;
    }
    return true;
  } catch {
    return false;
  }
};

const inFlightAuth = new Map<string, Promise<{ ok: boolean; error?: string }>>();

export async function ensureBackendAuthWithError(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const normalized = email.trim().toLowerCase();
  if (isTokenValidForEmail(getAuthToken(), normalized)) {
    return { ok: true };
  }
  clearAuthToken();

  const existing = inFlightAuth.get(normalized);
  if (existing) return existing;

  const promise = loginToBackend(email)
    .then(res => ({
      ok: Boolean(res.ok && res.data?.token),
      error: res.error,
    }))
    .finally(() => {
      inFlightAuth.delete(normalized);
    });

  inFlightAuth.set(normalized, promise);
  return promise;
}

export async function ensureBackendAuth(email: string): Promise<boolean> {
  const res = await ensureBackendAuthWithError(email);
  return res.ok;
}

const safeJsonArray = <T>(raw: unknown, fallback: T[] = []): T[] => {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
};

// ========================
// PLATFORM APIs
// ========================
export async function fetchPlatformTenants(): Promise<ApiResult<Tenant[]>> {
  const res = await apiFetch<any[]>('/api/platform/tenants');
  if (!res.ok || !res.data) return res as ApiResult<Tenant[]>;
  const mapped: Tenant[] = res.data.map(item => ({
    ...item,
    enabledModules: safeJsonArray<SchoolModuleKey>(
      item.enabledModules ?? item.enabledModulesJson,
      ['students', 'teachers', 'attendance', 'examinations', 'homework', 'video_classes', 'fees']
    ),
  }));
  return { ...res, data: mapped };
}

export async function registerPlatformTenant(tenant: Tenant): Promise<ApiResult<Tenant>> {
  const {
    createdAt: _ignoreCreatedAt,
    logo: _ignoreLogo,
    subscriptionStartDate,
    subscriptionExpiryDate,
    ...rest
  } = tenant;

  const res = await apiFetch<any>('/api/platform/tenants', {
    method: 'POST',
    body: JSON.stringify({
      ...rest,
      ...(subscriptionStartDate ? { subscriptionStartDate } : {}),
      ...(subscriptionExpiryDate ? { subscriptionExpiryDate } : {}),
      enabledModulesJson: JSON.stringify(tenant.enabledModules ?? []),
    }),
  });

  if (res.ok && res.data) {
    const saved = (res.data.tenant ?? res.data) as Tenant;
    return {
      ...res,
      data: {
        ...saved,
        enabledModules: safeJsonArray<SchoolModuleKey>(
          (saved as any).enabledModules ?? (saved as any).enabledModulesJson,
          tenant.enabledModules
        ),
      },
    };
  }
  return res as ApiResult<Tenant>;
}

export async function updatePlatformTenant(
  tenantId: string,
  updates: Partial<Tenant>
): Promise<ApiResult<Tenant>> {
  return apiFetch<Tenant>(`/api/platform/tenants/${encodeURIComponent(tenantId)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...updates,
      ...(updates.enabledModules ? { enabledModulesJson: JSON.stringify(updates.enabledModules) } : {}),
    }),
  });
}

export async function updatePlatformTenantStatus(
  tenantId: string,
  status: TenantStatus
): Promise<ApiResult<Tenant>> {
  return apiFetch<Tenant>(`/api/platform/tenants/${encodeURIComponent(tenantId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function fetchPlatformPlans(): Promise<ApiResult<SubscriptionPlan[]>> {
  const res = await apiFetch<any[]>('/api/platform/plans');
  if (!res.ok || !res.data) return res as ApiResult<SubscriptionPlan[]>;
  return {
    ...res,
    data: res.data.map(p => ({
      ...p,
      monthlyPrice: Number(p.monthlyPrice ?? 0),
      annualPrice: Number(p.annualPrice ?? 0),
      studentLimit: Number(p.studentLimit ?? 500),
      modules: safeJsonArray<SchoolModuleKey>(p.modules ?? p.modulesJson, []),
    })),
  };
}

export async function createPlatformPlan(plan: SubscriptionPlan): Promise<ApiResult<SubscriptionPlan>> {
  return apiFetch<SubscriptionPlan>('/api/platform/plans', {
    method: 'POST',
    body: JSON.stringify({
      ...plan,
      modulesJson: JSON.stringify(plan.modules ?? []),
    }),
  });
}

export async function updatePlatformPlan(
  planId: string,
  updates: Partial<SubscriptionPlan>
): Promise<ApiResult<SubscriptionPlan>> {
  return apiFetch<SubscriptionPlan>(`/api/platform/plans/${encodeURIComponent(planId)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...updates,
      ...(updates.modules ? { modulesJson: JSON.stringify(updates.modules) } : {}),
    }),
  });
}

export async function fetchPlatformSubscriptions(): Promise<ApiResult<TenantSubscription[]>> {
  const res = await apiFetch<any[]>('/api/platform/subscriptions');
  if (!res.ok || !res.data) return res as ApiResult<TenantSubscription[]>;
  return {
    ...res,
    data: res.data.map(s => ({
      ...s,
      baseAmount: Number(s.baseAmount ?? 0),
      discountPercent: Number(s.discountPercent ?? 0),
      netAmount: Number(s.netAmount ?? 0),
    })),
  };
}

export async function assignPlatformSubscription(payload: {
  id: string;
  invoiceId: string;
  invoiceNo: string;
  tenantId: string;
  tenantName: string;
  planId: string;
  planCode: string;
  billingCycle: 'Monthly' | 'Annual';
  baseAmount: number;
  discountPercent: number;
  netAmount: number;
  expiryDate: string;
  studentCapacity?: number;
  enabledModules?: SchoolModuleKey[];
}): Promise<ApiResult<{ subscription: TenantSubscription; invoice: SubscriptionInvoice }>> {
  return apiFetch('/api/platform/subscriptions', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      enabledModulesJson: payload.enabledModules ? JSON.stringify(payload.enabledModules) : undefined,
    }),
  });
}

export async function fetchPlatformInvoices(): Promise<ApiResult<SubscriptionInvoice[]>> {
  const res = await apiFetch<any[]>('/api/platform/invoices');
  if (!res.ok || !res.data) return res as ApiResult<SubscriptionInvoice[]>;
  return {
    ...res,
    data: res.data.map(i => ({
      ...i,
      amount: Number(i.amount ?? 0),
      discountAmount: Number(i.discountAmount ?? 0),
      totalDue: Number(i.totalDue ?? 0),
      paidAmount: Number(i.paidAmount ?? 0),
    })),
  };
}

export async function markPlatformInvoicePaid(
  invoiceId: string,
  paymentMethod: string,
  transactionRef?: string
): Promise<ApiResult<SubscriptionInvoice>> {
  return apiFetch<SubscriptionInvoice>(`/api/platform/invoices/${encodeURIComponent(invoiceId)}/pay`, {
    method: 'POST',
    body: JSON.stringify({ paymentMethod, ...(transactionRef ? { transactionRef } : {}) }),
  });
}

// ========================
// SCHOOL-SCOPED APIs
// ========================
export async function fetchSchoolStudents(): Promise<ApiResult<Student[]>> {
  return apiFetch<Student[]>('/api/school/students');
}

export async function createSchoolStudent(student: Partial<Student>): Promise<ApiResult<Student>> {
  const { dob, admissionDate, ...rest } = student;
  return apiFetch<Student>('/api/school/students', {
    method: 'POST',
    body: JSON.stringify({
      ...rest,
      ...(dob ? { dob } : {}),
      ...(admissionDate ? { admissionDate } : {}),
    }),
  });
}

export async function updateSchoolStudent(
  id: string,
  student: Partial<Student>
): Promise<ApiResult<Student>> {
  const { dob, admissionDate, ...rest } = student;
  return apiFetch<Student>(`/api/school/students/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...rest,
      ...(dob ? { dob } : {}),
      ...(admissionDate ? { admissionDate } : {}),
    }),
  });
}

export async function deleteSchoolStudent(id: string): Promise<ApiResult<void>> {
  return apiFetch<void>(`/api/school/students/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function updateSchoolTeacher(
  id: string,
  teacher: Partial<Teacher>
): Promise<ApiResult<Teacher>> {
  return apiFetch<Teacher>(`/api/school/teachers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(teacher),
  });
}

export async function deleteSchoolTeacher(id: string): Promise<ApiResult<void>> {
  return apiFetch<void>(`/api/school/teachers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchSchoolAttendance(): Promise<ApiResult<AttendanceRecord[]>> {
  return apiFetch<AttendanceRecord[]>('/api/school/attendance');
}

export async function markSchoolAttendance(
  record: Partial<AttendanceRecord>
): Promise<ApiResult<AttendanceRecord>> {
  return apiFetch<AttendanceRecord>('/api/school/attendance', {
    method: 'POST',
    body: JSON.stringify(record),
  });
}

export async function fetchSchoolSyllabus(): Promise<ApiResult<ClassSyllabus[]>> {
  return apiFetch<ClassSyllabus[]>('/api/school/syllabus');
}

export async function createSchoolSyllabus(
  syllabus: Partial<ClassSyllabus>
): Promise<ApiResult<ClassSyllabus>> {
  return apiFetch<ClassSyllabus>('/api/school/syllabus', {
    method: 'POST',
    body: JSON.stringify(syllabus),
  });
}

export async function updateSchoolSyllabus(
  id: string,
  updates: Partial<ClassSyllabus>
): Promise<ApiResult<ClassSyllabus>> {
  return apiFetch<ClassSyllabus>(`/api/school/syllabus/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function fetchSchoolHomework(): Promise<ApiResult<Homework[]>> {
  return apiFetch<Homework[]>('/api/school/homework');
}

export async function createSchoolHomework(homework: Partial<Homework>): Promise<ApiResult<Homework>> {
  return apiFetch<Homework>('/api/school/homework', {
    method: 'POST',
    body: JSON.stringify(homework),
  });
}

export async function updateSchoolHomework(
  id: string,
  updates: Partial<Homework>
): Promise<ApiResult<Homework>> {
  return apiFetch<Homework>(`/api/school/homework/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function fetchSchoolExamResults(): Promise<ApiResult<ExamResult[]>> {
  const res = await apiFetch<any[]>('/api/school/exam-results');
  if (!res.ok || !res.data) return res as ApiResult<ExamResult[]>;
  return {
    ...res,
    data: res.data.map(r => ({
      ...r,
      subjects: safeJsonArray(r.subjects ?? r.subjectsJson, []),
      remarks: r.remarks || '',
    })),
  };
}

export async function saveSchoolExamResult(result: ExamResult): Promise<ApiResult<ExamResult>> {
  return apiFetch<ExamResult>('/api/school/exam-results', {
    method: 'POST',
    body: JSON.stringify({
      ...result,
      subjectsJson: JSON.stringify(result.subjects),
    }),
  });
}

export async function fetchSchoolVideoMeetings(): Promise<ApiResult<VideoMeeting[]>> {
  return apiFetch<VideoMeeting[]>('/api/school/video-meetings');
}

export async function scheduleSchoolVideoMeeting(
  meeting: Partial<VideoMeeting>
): Promise<ApiResult<VideoMeeting>> {
  return apiFetch<VideoMeeting>('/api/school/video-meetings', {
    method: 'POST',
    body: JSON.stringify(meeting),
  });
}

export async function startSchoolVideoMeeting(id: string): Promise<ApiResult<VideoMeeting>> {
  return apiFetch<VideoMeeting>(`/api/school/video-meetings/${encodeURIComponent(id)}/start`, {
    method: 'POST',
  });
}

export interface LiveKitTokenResponse {
  configured: boolean;
  serverUrl?: string;
  token?: string;
  roomName: string;
  message?: string;
}

export async function fetchLiveKitToken(
  meetingId: string,
  participantName?: string
): Promise<ApiResult<LiveKitTokenResponse>> {
  return apiFetch<LiveKitTokenResponse>(
    `/api/school/video-meetings/${encodeURIComponent(meetingId)}/livekit-token`,
    {
      method: 'POST',
      body: JSON.stringify({ ...(participantName ? { participantName } : {}) }),
    }
  );
}

export async function endSchoolVideoMeeting(
  id: string,
  recordingUrl?: string
): Promise<ApiResult<VideoMeeting>> {
  return apiFetch<VideoMeeting>(`/api/school/video-meetings/${encodeURIComponent(id)}/end`, {
    method: 'POST',
    body: JSON.stringify({ ...(recordingUrl ? { recordingUrl } : {}) }),
  });
}

export async function fetchSchoolFees(): Promise<ApiResult<FeeInvoice[]>> {
  return apiFetch<FeeInvoice[]>('/api/school/fees');
}

export async function createSchoolFee(fee: Partial<FeeInvoice>): Promise<ApiResult<FeeInvoice>> {
  return apiFetch<FeeInvoice>('/api/school/fees', {
    method: 'POST',
    body: JSON.stringify(fee),
  });
}

export async function fetchSchoolTimetables(): Promise<ApiResult<TimetableEntry[]>> {
  return apiFetch<TimetableEntry[]>('/api/school/timetables');
}

export async function createSchoolTimetable(
  entry: Partial<TimetableEntry>
): Promise<ApiResult<TimetableEntry>> {
  return apiFetch<TimetableEntry>('/api/school/timetables', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export async function deleteSchoolTimetable(id: string): Promise<ApiResult<void>> {
  return apiFetch<void>(`/api/school/timetables/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadSchoolMedia(file: File): Promise<ApiResult<MediaAttachment>> {
  const extMimeMap: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    mp4: 'video/mp4',
  };
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const rawType = (file.type || '').trim().toLowerCase();
  const normalizedType = rawType === 'image/jpg' ? 'image/jpeg' : rawType || extMimeMap[ext] || '';

  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4'];
  if (!allowed.includes(normalizedType)) {
    return {
      ok: false,
      status: 400,
      error: 'Only PNG, JPEG, WebP, GIF images and MP4 videos are supported.',
    };
  }
  const maxBytes = normalizedType === 'video/mp4' ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `File exceeds the ${normalizedType === 'video/mp4' ? 25 : 5} MB upload limit.`,
    };
  }

  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  const res = await apiFetch<MediaAttachment>('/api/school/uploads', {
    method: 'POST',
    body: JSON.stringify({
      name: file.name,
      mimeType: normalizedType,
      dataBase64,
    }),
  });
  if (res.ok && res.data && res.data.url.startsWith('/api/')) {
    const base = getApiBaseUrl();
    return { ...res, data: { ...res.data, url: `${base}${res.data.url}` } };
  }
  return res;
}

export async function paySchoolFee(id: string): Promise<ApiResult<FeeInvoice>> {
  return apiFetch<FeeInvoice>(`/api/school/fees/${encodeURIComponent(id)}/pay`, {
    method: 'POST',
  });
}

export async function fetchSchoolNotifications(): Promise<ApiResult<NotificationItem[]>> {
  return apiFetch<NotificationItem[]>('/api/school/notifications');
}

export async function sendSchoolNotification(
  notification: Partial<NotificationItem>
): Promise<ApiResult<NotificationItem>> {
  return apiFetch<NotificationItem>('/api/school/notifications', {
    method: 'POST',
    body: JSON.stringify(notification),
  });
}

export async function fetchSchoolTeachers(): Promise<ApiResult<Teacher[]>> {
  return apiFetch<Teacher[]>('/api/school/teachers');
}

export async function createSchoolTeacher(teacher: Partial<Teacher>): Promise<ApiResult<Teacher>> {
  return apiFetch<Teacher>('/api/school/teachers', {
    method: 'POST',
    body: JSON.stringify(teacher),
  });
}

export interface DispatchNotificationsPayload {
  eventType: 'class_scheduled' | 'class_started' | 'class_ended' | 'manual';
  channels: Array<'Email' | 'WhatsApp' | 'SMS' | 'Push'>;
  recipientBasis?: NotificationItem['recipientType'];
  meetingId?: string;
  className?: string;
  section?: string;
  title?: string;
  message?: string;
  teacherId?: string;
  presentStudentIds?: string[];
}

export interface NotificationProviderStatus {
  emailConfigured: boolean;
  whatsappConfigured: boolean;
}

export async function fetchNotificationProviderStatus(): Promise<ApiResult<NotificationProviderStatus>> {
  return apiFetch<NotificationProviderStatus>('/api/school/notifications/status');
}

export interface DispatchNotificationsResponse {
  notifications: NotificationItem[];
  summary: {
    totalDispatched: number;
    liveDelivered: number;
    queuedPreview: number;
    failedCount?: number;
    failureReasons?: string[];
    emailConfigured: boolean;
    whatsappConfigured: boolean;
  };
}

export async function dispatchSchoolNotifications(
  payload: DispatchNotificationsPayload
): Promise<ApiResult<DispatchNotificationsResponse>> {
  return apiFetch<DispatchNotificationsResponse>('/api/school/notifications/dispatch', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
