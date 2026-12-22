import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Users,
  Calendar,
  Video,
  BookOpen,
  DollarSign,
  Bell,
  Database,
  Shield,
  Plus,
  Play,
  Download,
  UserCheck,
  Award,
  FileCheck,
  BarChart2,
  CreditCard,
  LogIn,
  ArrowLeft,
  Lock,
  Send,
  X,
  Menu,
} from 'lucide-react';
import type {
  User,
  UserRole,
  Tenant,
  TenantStatus,
  TenantAdmin,
  TenantInvitation,
  SubscriptionPlan,
  TenantSubscription,
  SubscriptionInvoice,
  PlatformUser,
  PlatformAuditLog,
  TenantAuditLog,
  Student,
  Teacher,
  ClassRoom,
  TimetableEntry,
  VideoMeeting,
  AttendanceRecord,
  AttendanceStatus,
  Homework,
  ClassSyllabus,
  ExamResult,
  FeeInvoice,
  NotificationItem,
  SchoolModuleKey,
} from './types';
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
  initialExamResults,
  initialFees,
  initialNotifications,
} from './data/platformSeed';
import { SuperAdminDashboard } from './components/platform/SuperAdminDashboard';
import { SchoolsManager } from './components/platform/SchoolsManager';
import { SubscriptionsManager } from './components/platform/SubscriptionsManager';
import { PlatformUsersManager } from './components/platform/PlatformUsersManager';
import { TenantLoginModal } from './components/platform/TenantLoginModal';
import { MultiTenantArchitectureView } from './components/platform/MultiTenantArchitectureView';
import { VideoClassroomModal, toLiveKitRoomName } from './components/school/VideoClassroomModal';
import {
  assignPlatformSubscription,
  createPlatformPlan,
  createSchoolHomework,
  createSchoolStudent,
  createSchoolSyllabus,
  endSchoolVideoMeeting,
  ensureBackendAuth,
  ensureBackendAuthWithError,
  fetchPlatformInvoices,
  fetchPlatformPlans,
  fetchPlatformSubscriptions,
  fetchPlatformTenants,
  fetchSchoolAttendance,
  fetchSchoolExamResults,
  fetchSchoolFees,
  fetchSchoolHomework,
  fetchSchoolNotifications,
  fetchSchoolStudents,
  fetchSchoolSyllabus,
  fetchSchoolVideoMeetings,
  markPlatformInvoicePaid,
  markSchoolAttendance,
  paySchoolFee,
  registerPlatformTenant,
  saveSchoolExamResult,
  scheduleSchoolVideoMeeting,
  sendSchoolNotification,
  setActiveTenantHeader,
  startSchoolVideoMeeting,
  updatePlatformPlan,
  updatePlatformTenant,
  updatePlatformTenantStatus,
  updateSchoolSyllabus,
  type ApiResult,
} from './lib/apiClient';

const STORAGE_KEY = 'ia_academy_multitenant_v1';

interface PersistedState {
  plans: SubscriptionPlan[];
  tenants: Tenant[];
  tenantAdmins: TenantAdmin[];
  invitations: TenantInvitation[];
  subscriptions: TenantSubscription[];
  invoices: SubscriptionInvoice[];
  platformUsers: PlatformUser[];
  platformAuditLogs: PlatformAuditLog[];
  tenantAuditLogs: TenantAuditLog[];
  users: User[];
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  timetables: TimetableEntry[];
  videoMeetings: VideoMeeting[];
  attendance: AttendanceRecord[];
  homework: Homework[];
  syllabus: ClassSyllabus[];
  examResults: ExamResult[];
  fees: FeeInvoice[];
  notifications: NotificationItem[];
}

const loadInitialState = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        plans: parsed.plans ?? initialSubscriptionPlans,
        tenants: parsed.tenants ?? initialTenants,
        tenantAdmins: parsed.tenantAdmins ?? initialTenantAdmins,
        invitations: parsed.invitations ?? initialTenantInvitations,
        subscriptions: parsed.subscriptions ?? initialTenantSubscriptions,
        invoices: parsed.invoices ?? initialSubscriptionInvoices,
        platformUsers: parsed.platformUsers ?? initialPlatformUsers,
        platformAuditLogs: parsed.platformAuditLogs ?? initialPlatformAuditLogs,
        tenantAuditLogs: parsed.tenantAuditLogs ?? initialTenantAuditLogs,
        users: parsed.users ?? initialUsers,
        students: parsed.students ?? initialStudents,
        teachers: parsed.teachers ?? initialTeachers,
        classes: parsed.classes ?? initialClasses,
        timetables: parsed.timetables ?? initialTimetables,
        videoMeetings: (parsed.videoMeetings ?? initialVideoMeetings).map(m =>
          m.meetingLink && m.meetingLink.startsWith('livekit://')
            ? m
            : {
                ...m,
                meetingLink: `livekit://ia-${(m.tenantId || 'school').toLowerCase()}-${(m.id || 'room').toLowerCase()}`,
              }
        ),
        attendance: parsed.attendance ?? initialAttendance,
        homework: parsed.homework ?? initialHomework,
        syllabus: parsed.syllabus ?? initialSyllabus,
        examResults: parsed.examResults ?? initialExamResults,
        fees: parsed.fees ?? initialFees,
        notifications: parsed.notifications ?? initialNotifications,
      };
    }
  } catch {
    // ignore corrupt storage and fall back to seed
  }
  return {
    plans: initialSubscriptionPlans,
    tenants: initialTenants,
    tenantAdmins: initialTenantAdmins,
    invitations: initialTenantInvitations,
    subscriptions: initialTenantSubscriptions,
    invoices: initialSubscriptionInvoices,
    platformUsers: initialPlatformUsers,
    platformAuditLogs: initialPlatformAuditLogs,
    tenantAuditLogs: initialTenantAuditLogs,
    users: initialUsers,
    students: initialStudents,
    teachers: initialTeachers,
    classes: initialClasses,
    timetables: initialTimetables,
    videoMeetings: initialVideoMeetings,
    attendance: initialAttendance,
    homework: initialHomework,
    syllabus: initialSyllabus,
    examResults: initialExamResults,
    fees: initialFees,
    notifications: initialNotifications,
  };
};

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase())
    .join('') || 'IA';

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'school';

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Platform Super Admin',
  school_admin: 'School Admin',
  principal: 'Principal',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
  accountant: 'Accountant',
  librarian: 'Librarian',
  transport_manager: 'Transport Manager',
  reception: 'Receptionist',
};

export default function App() {
  const [store, setStore] = useState<PersistedState>(loadInitialState);
  const [currentUser, setCurrentUser] = useState<User>(initialUsers[0]);
  const [mode, setMode] = useState<'platform' | 'school'>('platform');
  const [activeTenantId, setActiveTenantId] = useState<string>(initialTenants[0].id);
  const [activeTab, setActiveTab] = useState<string>('platform_dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [openRegisterSchool, setOpenRegisterSchool] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showScheduleVideo, setShowScheduleVideo] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showSyllabusModal, setShowSyllabusModal] = useState(false);
  const [showHomeworkModal, setShowHomeworkModal] = useState(false);
  const [showMarksModal, setShowMarksModal] = useState(false);
  const [activeVideoRoom, setActiveVideoRoom] = useState<VideoMeeting | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    gender: 'Female' as 'Male' | 'Female' | 'Other',
    dob: '2010-06-15',
    className: 'Grade 10',
    section: 'A',
    rollNo: 18,
    parentName: '',
    parentPhone: '',
    address: '',
    emergencyContact: '',
  });

  const [newVideoForm, setNewVideoForm] = useState({
    title: '',
    subject: 'Advanced Mathematics',
    className: 'Grade 10',
    section: 'A',
    scheduledStartTime: '2026-12-22T10:00:00',
    durationMinutes: 45,
  });

  const [newNotifForm, setNewNotifForm] = useState({
    title: '',
    message: '',
    recipientType: 'All' as NotificationItem['recipientType'],
    channel: 'WhatsApp' as NotificationItem['channel'],
  });

  const [newAttendanceForm, setNewAttendanceForm] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Present' as AttendanceStatus,
    method: 'Manual' as AttendanceRecord['method'],
  });

  const [newSyllabusForm, setNewSyllabusForm] = useState({
    className: 'Grade 10',
    section: 'A',
    subject: 'Advanced Mathematics',
    unitTitle: '',
    topics: '',
    completionPercentage: 25,
    status: 'In Progress' as ClassSyllabus['status'],
    targetDate: '2027-01-15',
  });

  const [newHomeworkForm, setNewHomeworkForm] = useState({
    title: '',
    subject: 'Advanced Mathematics',
    className: 'Grade 10',
    section: 'A',
    description: '',
    dueDate: '2026-12-30',
  });

  const [newMarksForm, setNewMarksForm] = useState({
    studentId: '',
    examTitle: 'Mid-Term Assessment 2026',
    mathMarks: 88,
    physicsMarks: 84,
    englishMarks: 91,
    remarks: 'Consistent progress.',
  });

  // Persist every change locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

  const retryBackendSync = async () => {
    setBannerError(null);
    const auth = await ensureBackendAuthWithError(currentUser.email);
    if (auth.ok) {
      if (currentUser.role === 'super_admin') void syncPlatformFromBackend();
      if (mode === 'school' && activeTenantId) void syncSchoolFromBackend(activeTenantId);
    } else if (auth.error) {
      setBannerError(auth.error);
    }
  };

  // Ensure a backend JWT session exists on startup so initial reads & writes reach the database
  useEffect(() => {
    if (mode === 'platform') {
      setActiveTenantHeader(undefined);
    } else if (activeTenantId) {
      setActiveTenantHeader(activeTenantId);
    }
    void ensureBackendAuthWithError(currentUser.email).then(auth => {
      if (auth.ok) {
        if (currentUser.role === 'super_admin') void syncPlatformFromBackend();
        if (mode === 'school' && activeTenantId) void syncSchoolFromBackend(activeTenantId);
      } else if (auth.error) {
        setBannerError(auth.error);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isSuperAdmin = currentUser.role === 'super_admin';
  const activeTenant = useMemo(
    () => store.tenants.find(t => t.id === activeTenantId) ?? store.tenants[0],
    [store.tenants, activeTenantId]
  );

  // STRICT TENANT ISOLATION: every school record is filtered by activeTenant.id
  const scopedStudents = useMemo(
    () => store.students.filter(s => s.tenantId === activeTenant.id),
    [store.students, activeTenant.id]
  );
  const scopedTeachers = useMemo(
    () => store.teachers.filter(t => t.tenantId === activeTenant.id),
    [store.teachers, activeTenant.id]
  );
  const scopedClasses = useMemo(
    () => store.classes.filter(c => c.tenantId === activeTenant.id),
    [store.classes, activeTenant.id]
  );
  const scopedTimetables = useMemo(
    () => store.timetables.filter(t => t.tenantId === activeTenant.id),
    [store.timetables, activeTenant.id]
  );
  const scopedMeetings = useMemo(
    () => store.videoMeetings.filter(m => m.tenantId === activeTenant.id),
    [store.videoMeetings, activeTenant.id]
  );
  const scopedAttendance = useMemo(
    () => store.attendance.filter(a => a.tenantId === activeTenant.id),
    [store.attendance, activeTenant.id]
  );
  const scopedHomework = useMemo(
    () => store.homework.filter(h => h.tenantId === activeTenant.id),
    [store.homework, activeTenant.id]
  );
  const scopedSyllabus = useMemo(
    () => store.syllabus.filter(s => s.tenantId === activeTenant.id),
    [store.syllabus, activeTenant.id]
  );
  const scopedExamResults = useMemo(
    () => store.examResults.filter(r => r.tenantId === activeTenant.id),
    [store.examResults, activeTenant.id]
  );
  const scopedFees = useMemo(
    () => store.fees.filter(f => f.tenantId === activeTenant.id),
    [store.fees, activeTenant.id]
  );
  const scopedNotifications = useMemo(
    () => store.notifications.filter(n => n.tenantId === activeTenant.id),
    [store.notifications, activeTenant.id]
  );

  const hasModule = (key: SchoolModuleKey) => activeTenant.enabledModules.includes(key);

  const persistOrReport = <T,>(
    action: () => Promise<ApiResult<T>>,
    onSuccess?: (data: T) => void
  ) => {
    void (async () => {
      const auth = await ensureBackendAuthWithError(currentUser.email);
      if (!auth.ok) {
        setBannerError(
          `Authentication failed: ${auth.error || 'Unable to obtain backend session token.'}`
        );
        return;
      }
      const res = await action();
      if (res.ok) {
        setBannerError(null);
        if (res.data !== undefined && onSuccess) {
          onSuccess(res.data);
        }
      } else {
        setBannerError(
          `Database sync error${res.status ? ` (${res.status})` : ''}: ${res.error || 'Failed to save change.'}`
        );
      }
    })();
  };

  const syncPlatformFromBackend = async () => {
    const authed = await ensureBackendAuth(currentUser.email);
    if (!authed) return;
    void fetchPlatformTenants().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const existingById = new Map(prev.tenants.map(t => [t.id, t]));
          const merged = res.data!.map(remote => ({
            ...(existingById.get(remote.id) ?? prev.tenants[0]),
            ...remote,
          }));
          const remoteIds = new Set(merged.map(t => t.id));
          return { ...prev, tenants: [...merged, ...prev.tenants.filter(t => !remoteIds.has(t.id))] };
        });
      }
    });
    void fetchPlatformPlans().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(p => p.id));
          return { ...prev, plans: [...res.data!, ...prev.plans.filter(p => !ids.has(p.id))] };
        });
      }
    });
    void fetchPlatformSubscriptions().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(s => s.id));
          return { ...prev, subscriptions: [...res.data!, ...prev.subscriptions.filter(s => !ids.has(s.id))] };
        });
      }
    });
    void fetchPlatformInvoices().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(i => i.id));
          return { ...prev, invoices: [...res.data!, ...prev.invoices.filter(i => !ids.has(i.id))] };
        });
      }
    });
  };

  const syncSchoolFromBackend = async (tenantId: string) => {
    if (!tenantId) return;
    const authed = await ensureBackendAuth(currentUser.email);
    if (!authed) return;
    setActiveTenantHeader(tenantId);

    void fetchSchoolStudents().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(s => s.id));
          return { ...prev, students: [...res.data!, ...prev.students.filter(s => !ids.has(s.id))] };
        });
      }
    });
    void fetchSchoolAttendance().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(a => a.id));
          return { ...prev, attendance: [...res.data!, ...prev.attendance.filter(a => !ids.has(a.id))] };
        });
      }
    });
    void fetchSchoolSyllabus().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(s => s.id));
          return { ...prev, syllabus: [...res.data!, ...prev.syllabus.filter(s => !ids.has(s.id))] };
        });
      }
    });
    void fetchSchoolHomework().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(h => h.id));
          return { ...prev, homework: [...res.data!, ...prev.homework.filter(h => !ids.has(h.id))] };
        });
      }
    });
    void fetchSchoolExamResults().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(r => r.id));
          return { ...prev, examResults: [...res.data!, ...prev.examResults.filter(r => !ids.has(r.id))] };
        });
      }
    });
    void fetchSchoolVideoMeetings().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(m => m.id));
          return { ...prev, videoMeetings: [...res.data!, ...prev.videoMeetings.filter(m => !ids.has(m.id))] };
        });
      }
    });
    void fetchSchoolFees().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(f => f.id));
          return { ...prev, fees: [...res.data!, ...prev.fees.filter(f => !ids.has(f.id))] };
        });
      }
    });
    void fetchSchoolNotifications().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => {
          const ids = new Set(res.data!.map(n => n.id));
          return { ...prev, notifications: [...res.data!, ...prev.notifications.filter(n => !ids.has(n.id))] };
        });
      }
    });
  };

  const openSchoolWorkspace = (tenantId: string) => {
    setActiveTenantId(tenantId);
    setActiveTenantHeader(tenantId);
    setMode('school');
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
    setBannerError(null);
    syncSchoolFromBackend(tenantId);
  };

  const returnToPlatform = () => {
    if (!isSuperAdmin) return;
    setActiveTenantHeader(undefined);
    setMode('platform');
    setActiveTab('platform_dashboard');
    setMobileMenuOpen(false);
    setBannerError(null);
  };

  const handleAuthenticated = (user: User, tenantId?: string) => {
    setCurrentUser(user);
    setBannerError(null);
    const resolvedTenantId = user.role === 'super_admin' ? tenantId : user.tenantId;
    setActiveTenantHeader(resolvedTenantId);

    if (user.role === 'super_admin') {
      if (tenantId) {
        setActiveTenantId(tenantId);
        setMode('school');
        setActiveTab('dashboard');
      } else {
        setMode('platform');
        setActiveTab('platform_dashboard');
      }
      syncPlatformFromBackend();
    } else if (user.tenantId) {
      setActiveTenantId(user.tenantId);
      setMode('school');
      setActiveTab('dashboard');
    }

    if (resolvedTenantId) {
      syncSchoolFromBackend(resolvedTenantId);
    }
  };

  // ========================
  // PLATFORM MUTATIONS
  // ========================
  const handleCreateTenant = (payload: any) => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const nextNum = store.tenants.length + 1;
    const candidateId = `TEN-2026-${String(nextNum).padStart(4, '0')}`;
    const tenantId = store.tenants.some(t => t.id === candidateId)
      ? `TEN-2026-${uniqueSuffix}`
      : candidateId;
    const baseSlug = slugify(payload.name);
    const slug = store.tenants.some(t => t.slug === baseSlug)
      ? `${baseSlug}-${uniqueSuffix.slice(-4)}`
      : baseSlug;
    const rawCode =
      payload.schoolCode?.trim() ||
      `${
        payload.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'SCH'
      }-${String(nextNum).padStart(3, '0')}`;
    const schoolCode = store.tenants.some(t => t.schoolCode === rawCode)
      ? `${rawCode.slice(0, 6)}-${uniqueSuffix.slice(-3)}`
      : rawCode;
    const plan = store.plans.find(p => p.id === payload.planId) ?? store.plans[0];
    const adminEmail = payload.adminEmail?.trim() || payload.email.trim();
    const adminName = payload.adminName?.trim() || payload.principalName?.trim() || `${payload.name} Admin`;
    const tempPassword = `IA@${Math.random().toString(36).slice(2, 10)}`;
    const invitationToken = `inv_${Math.random().toString(36).slice(2, 14)}`;

    const tenant: Tenant = {
      id: tenantId,
      schoolCode,
      slug,
      name: payload.name.trim(),
      logo: payload.logo || undefined,
      registrationNumber: payload.registrationNumber || `REG-2026-${1000 + nextNum}`,
      schoolType: payload.schoolType || 'Private',
      schoolBoard: payload.schoolBoard || 'CBSE',
      address: payload.address || '',
      city: payload.city || 'City',
      state: payload.state || '',
      country: payload.country || 'India',
      pinCode: payload.pinCode || '',
      email: payload.email.trim(),
      contactNumber: payload.contactNumber || '',
      principalName: payload.principalName || adminName,
      website: payload.website || '',
      academicYear: payload.academicYear || '2026-2027',
      studentCapacity: Number(payload.studentCapacity) || (plan.studentLimit > 0 ? plan.studentLimit : 5000),
      planId: plan.id,
      planCode: plan.code,
      subscriptionStartDate: payload.subscriptionStartDate || new Date().toISOString().split('T')[0],
      subscriptionExpiryDate: payload.subscriptionExpiryDate || '2027-12-21',
      status: payload.status || 'Trial',
      enabledModules: [...plan.modules],
      dashboardUrl: `/s/${slug}`,
      createdAt: new Date().toISOString().split('T')[0],
      totalTeachersCount: 0,
      totalAdminsCount: 1,
    };

    const today = new Date().toISOString().split('T')[0];
    const adminRecord: TenantAdmin = {
      id: `ta-${Date.now()}`,
      tenantId,
      name: adminName,
      email: adminEmail,
      phone: payload.contactNumber || '',
      status: 'Invited',
      createdAt: today,
    };
    const invitation: TenantInvitation = {
      id: `inv-${Date.now()}`,
      tenantId,
      schoolName: tenant.name,
      email: adminEmail,
      role: 'school_admin',
      token: invitationToken,
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString().split('T')[0],
      status: 'Pending',
      createdAt: today,
    };
    const schoolUser: User = {
      id: `u-admin-${Date.now()}`,
      tenantId,
      name: adminName,
      email: adminEmail,
      role: 'school_admin',
      schoolId: tenantId,
      phone: payload.contactNumber || '',
      status: 'active',
    };
    const newSub: TenantSubscription = {
      id: `sub-${Date.now()}`,
      tenantId,
      planId: plan.id,
      planCode: plan.code,
      billingCycle: 'Monthly',
      startDate: tenant.subscriptionStartDate,
      expiryDate: tenant.subscriptionExpiryDate,
      baseAmount: plan.monthlyPrice,
      discountPercent: tenant.status === 'Trial' ? 100 : 0,
      netAmount: tenant.status === 'Trial' ? 0 : plan.monthlyPrice,
      status: tenant.status === 'Trial' ? 'Trial' : 'Active',
      autoRenew: true,
    };
    const audit: PlatformAuditLog = {
      id: `pal-${Date.now()}`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      action: 'REGISTER_TENANT',
      targetTenantId: tenantId,
      targetName: tenant.name,
      details: `Registered ${tenant.name} (${plan.code}) and issued admin invite to ${adminEmail}.`,
      timestamp: new Date().toLocaleString(),
      ipAddress: '10.24.18.4',
    };

    setStore(prev => ({
      ...prev,
      tenants: [tenant, ...prev.tenants],
      tenantAdmins: [adminRecord, ...prev.tenantAdmins],
      invitations: [invitation, ...prev.invitations],
      users: [...prev.users, schoolUser],
      subscriptions: [newSub, ...prev.subscriptions],
      platformAuditLogs: [audit, ...prev.platformAuditLogs],
    }));

    persistOrReport(
      () => registerPlatformTenant(tenant),
      saved => {
        setStore(prev => ({
          ...prev,
          tenants: prev.tenants.map(t => (t.id === tenantId ? { ...t, ...saved } : t)),
          tenantAdmins: prev.tenantAdmins.map(a =>
            a.tenantId === tenantId ? { ...a, tenantId: saved.id } : a
          ),
          invitations: prev.invitations.map(i =>
            i.tenantId === tenantId ? { ...i, tenantId: saved.id } : i
          ),
          users: prev.users.map(u =>
            u.tenantId === tenantId ? { ...u, tenantId: saved.id, schoolId: saved.id } : u
          ),
          subscriptions: prev.subscriptions.map(s =>
            s.tenantId === tenantId ? { ...s, tenantId: saved.id } : s
          ),
        }));
      }
    );

    return {
      tenant,
      credentials: { email: adminEmail, tempPassword, invitationToken, loginUrl: `/s/${slug}` },
    };
  };

  const handleUpdateTenant = (tenantId: string, updates: Partial<Tenant>) => {
    setStore(prev => ({
      ...prev,
      tenants: prev.tenants.map(t => (t.id === tenantId ? { ...t, ...updates } : t)),
    }));
    persistOrReport(() => updatePlatformTenant(tenantId, updates));
  };

  const handleChangeTenantStatus = (tenantId: string, status: TenantStatus) => {
    const target = store.tenants.find(t => t.id === tenantId);
    if (!target) return;
    setStore(prev => ({
      ...prev,
      tenants: prev.tenants.map(t => (t.id === tenantId ? { ...t, status } : t)),
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'UPDATE_TENANT_STATUS',
          targetTenantId: tenantId,
          targetName: target.name,
          details: `Changed tenant status from ${target.status} to ${status}.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
    persistOrReport(() => updatePlatformTenantStatus(tenantId, status));
  };

  const handleInviteAdmin = (tenantId: string, email: string, name: string): TenantInvitation => {
    const target = store.tenants.find(t => t.id === tenantId)!;
    const inv: TenantInvitation = {
      id: `inv-${Date.now()}`,
      tenantId,
      schoolName: target.name,
      email,
      role: 'school_admin',
      token: `inv_${Math.random().toString(36).slice(2, 14)}`,
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString().split('T')[0],
      status: 'Pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setStore(prev => ({
      ...prev,
      invitations: [inv, ...prev.invitations],
      tenantAdmins: [
        {
          id: `ta-${Date.now()}`,
          tenantId,
          name,
          email,
          phone: '',
          status: 'Invited',
          createdAt: inv.createdAt,
        },
        ...prev.tenantAdmins,
      ],
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'INVITE_TENANT_ADMIN',
          targetTenantId: tenantId,
          targetName: target.name,
          details: `Invited ${email} as school administrator.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
    return inv;
  };

  const handleResetTenantAccess = (tenantId: string): string => {
    const target = store.tenants.find(t => t.id === tenantId)!;
    const token = `rst_${Math.random().toString(36).slice(2, 14)}`;
    setStore(prev => ({
      ...prev,
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'RESET_ADMIN_ACCESS',
          targetTenantId: tenantId,
          targetName: target.name,
          details: 'Rotated active admin sessions and issued password reset token.',
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
    return token;
  };

  const handleCreatePlan = (planData: Omit<SubscriptionPlan, 'id' | 'isActive'>) => {
    const newPlan: SubscriptionPlan = { ...planData, id: `plan-${Date.now()}`, isActive: true };
    setStore(prev => ({ ...prev, plans: [...prev.plans, newPlan] }));
    persistOrReport(() => createPlatformPlan(newPlan));
  };

  const handleUpdatePlan = (planId: string, updates: Partial<SubscriptionPlan>) => {
    setStore(prev => ({
      ...prev,
      plans: prev.plans.map(p => (p.id === planId ? { ...p, ...updates } : p)),
    }));
    persistOrReport(() => updatePlatformPlan(planId, updates));
  };

  const handleAssignSubscription = (payload: {
    tenantId: string;
    planId: string;
    billingCycle: 'Monthly' | 'Annual';
    discountPercent: number;
    expiryDate: string;
  }) => {
    const tenant = store.tenants.find(t => t.id === payload.tenantId);
    const plan = store.plans.find(p => p.id === payload.planId);
    if (!tenant || !plan) return;
    const baseAmount = payload.billingCycle === 'Annual' ? plan.annualPrice : plan.monthlyPrice;
    const discountAmount = Math.round((baseAmount * payload.discountPercent) / 100);
    const netAmount = baseAmount - discountAmount;
    const subId = `sub-${Date.now()}`;
    const invoiceId = `sinv-${Date.now()}`;
    const invoiceNo = `SUB-2026-${Math.floor(200 + Math.random() * 799)}`;
    const today = new Date().toISOString().split('T')[0];

    const newSub: TenantSubscription = {
      id: subId,
      tenantId: tenant.id,
      planId: plan.id,
      planCode: plan.code,
      billingCycle: payload.billingCycle,
      startDate: today,
      expiryDate: payload.expiryDate,
      baseAmount,
      discountPercent: payload.discountPercent,
      netAmount,
      status: 'Active',
      autoRenew: true,
    };
    const newInv: SubscriptionInvoice = {
      id: invoiceId,
      invoiceNo,
      tenantId: tenant.id,
      tenantName: tenant.name,
      subscriptionId: subId,
      planCode: plan.code,
      billingPeriod: payload.billingCycle === 'Annual' ? 'Annual Renewal' : 'Monthly Billing',
      amount: baseAmount,
      discountAmount,
      totalDue: netAmount,
      paidAmount: 0,
      dueDate: payload.expiryDate,
      status: 'Pending',
    };

    const nextCapacity = plan.studentLimit > 0 ? plan.studentLimit : tenant.studentCapacity;

    setStore(prev => ({
      ...prev,
      subscriptions: [newSub, ...prev.subscriptions],
      invoices: [newInv, ...prev.invoices],
      tenants: prev.tenants.map(t =>
        t.id === tenant.id
          ? {
              ...t,
              planId: plan.id,
              planCode: plan.code,
              enabledModules: [...plan.modules],
              subscriptionExpiryDate: payload.expiryDate,
              studentCapacity: nextCapacity,
              status: t.status === 'Expired' ? 'Active' : t.status,
            }
          : t
      ),
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'ASSIGN_SUBSCRIPTION',
          targetTenantId: tenant.id,
          targetName: tenant.name,
          details: `Assigned ${plan.code} (${payload.billingCycle}, ${payload.discountPercent}% discount).`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));

    persistOrReport(() =>
      assignPlatformSubscription({
        id: subId,
        invoiceId,
        invoiceNo,
        tenantId: tenant.id,
        tenantName: tenant.name,
        planId: plan.id,
        planCode: plan.code,
        billingCycle: payload.billingCycle,
        baseAmount,
        discountPercent: payload.discountPercent,
        netAmount,
        expiryDate: payload.expiryDate,
        studentCapacity: nextCapacity,
        enabledModules: [...plan.modules],
      })
    );
  };

  const handleMarkInvoicePaid = (invoiceId: string, method: string) => {
    const inv = store.invoices.find(i => i.id === invoiceId);
    if (!inv) return;
    const txRef = `PAY-${Math.floor(10000000 + Math.random() * 90000000)}`;
    setStore(prev => ({
      ...prev,
      invoices: prev.invoices.map(i =>
        i.id === invoiceId
          ? {
              ...i,
              status: 'Paid',
              paidAmount: i.totalDue,
              paidAt: new Date().toISOString().split('T')[0],
              paymentMethod: method,
              transactionRef: txRef,
            }
          : i
      ),
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'RECORD_PAYMENT',
          targetTenantId: inv.tenantId,
          targetName: inv.tenantName,
          details: `Marked ${inv.invoiceNo} ($${inv.totalDue}) as Paid via ${method}.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
    persistOrReport(() => markPlatformInvoicePaid(invoiceId, method, txRef));
  };

  const handleCreatePlatformUser = (data: Omit<PlatformUser, 'id' | 'status' | 'createdAt'>) => {
    const newUser: PlatformUser = {
      ...data,
      id: `pu-${Date.now()}`,
      status: 'Active',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setStore(prev => ({
      ...prev,
      platformUsers: [...prev.platformUsers, newUser],
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'CREATE_PLATFORM_ADMIN',
          targetName: newUser.name,
          details: `Added platform admin ${newUser.email} (${newUser.roleName}).`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
  };

  const handleUpdatePlatformUser = (id: string, updates: Partial<PlatformUser>) => {
    setStore(prev => ({
      ...prev,
      platformUsers: prev.platformUsers.map(u => (u.id === id ? { ...u, ...updates } : u)),
    }));
  };

  const handleResetPlatformAccess = (id: string) => {
    const target = store.platformUsers.find(u => u.id === id);
    if (!target) return;
    setStore(prev => ({
      ...prev,
      platformAuditLogs: [
        {
          id: `pal-${Date.now()}`,
          actorId: currentUser.id,
          actorName: currentUser.name,
          action: 'RESET_PLATFORM_ACCESS',
          targetName: target.name,
          details: `Issued password reset link for platform administrator ${target.email}.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '10.24.18.4',
        },
        ...prev.platformAuditLogs,
      ],
    }));
  };

  // ========================
  // TENANT-SCOPED SCHOOL MUTATIONS
  // ========================
  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTenant.studentCapacity > 0 && scopedStudents.length >= activeTenant.studentCapacity) {
      setBannerError(
        `Student capacity limit (${activeTenant.studentCapacity}) reached for ${activeTenant.name} (${activeTenant.planCode}).`
      );
      setShowAddStudent(false);
      return;
    }
    const student: Student = {
      id: `s_${Date.now()}`,
      tenantId: activeTenant.id,
      admissionNo: `${activeTenant.schoolCode}-${Math.floor(100 + Math.random() * 900)}`,
      name: newStudentForm.name,
      gender: newStudentForm.gender,
      dob: newStudentForm.dob,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newStudentForm.className,
      section: newStudentForm.section,
      rollNo: newStudentForm.rollNo,
      parentId: 'u6',
      parentName: newStudentForm.parentName,
      parentPhone: newStudentForm.parentPhone,
      address: newStudentForm.address,
      emergencyContact: newStudentForm.emergencyContact,
      admissionDate: new Date().toISOString().split('T')[0],
      documents: [],
      attendancePercentage: 100.0,
    };
    setStore(prev => ({
      ...prev,
      students: [student, ...prev.students],
      tenantAuditLogs: [
        {
          id: `tal-${Date.now()}`,
          tenantId: activeTenant.id,
          userId: currentUser.id,
          userName: currentUser.name,
          role: currentUser.role,
          action: 'CREATE_STUDENT',
          details: `Registered ${student.name} (${student.admissionNo}) in ${student.className}-${student.section}.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '192.168.10.21',
        },
        ...prev.tenantAuditLogs,
      ],
    }));
    persistOrReport(() => createSchoolStudent(student));
    setNewStudentForm(f => ({ ...f, name: '', parentName: '', parentPhone: '', address: '', emergencyContact: '' }));
    setShowAddStudent(false);
  };

  const handleScheduleVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const meetingId = `vm_${Date.now()}`;
    const meeting: VideoMeeting = {
      id: meetingId,
      tenantId: activeTenant.id,
      title: newVideoForm.title,
      subject: newVideoForm.subject,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newVideoForm.className,
      section: newVideoForm.section,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      scheduledStartTime: newVideoForm.scheduledStartTime,
      durationMinutes: newVideoForm.durationMinutes,
      meetingLink: `livekit://ia-${activeTenant.id.toLowerCase()}-${meetingId.toLowerCase()}`,
      status: 'scheduled',
      participantsCount: 0,
    };
    setStore(prev => ({ ...prev, videoMeetings: [meeting, ...prev.videoMeetings] }));
    persistOrReport(() => scheduleSchoolVideoMeeting(meeting));
    setShowScheduleVideo(false);
    setNewVideoForm(f => ({ ...f, title: '' }));
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const notif: NotificationItem = {
      id: `notif_${Date.now()}`,
      tenantId: activeTenant.id,
      title: newNotifForm.title,
      message: newNotifForm.message,
      recipientType: newNotifForm.recipientType,
      channel: newNotifForm.channel,
      status: 'Delivered',
      sentAt: new Date().toLocaleString(),
      category: 'General',
    };
    setStore(prev => ({ ...prev, notifications: [notif, ...prev.notifications] }));
    persistOrReport(() => sendSchoolNotification(notif));
    setShowNotificationModal(false);
    setNewNotifForm(f => ({ ...f, title: '', message: '' }));
  };

  const startVideoMeeting = (id: string) => {
    let target: VideoMeeting | null = null;
    setStore(prev => ({
      ...prev,
      videoMeetings: prev.videoMeetings.map(m => {
        if (m.id === id && m.tenantId === activeTenant.id) {
          target = { ...m, status: 'live', participantsCount: scopedStudents.length };
          return target;
        }
        return m;
      }),
    }));
    persistOrReport(() => startSchoolVideoMeeting(id));
    if (target) setActiveVideoRoom(target);
  };

  const endVideoMeeting = (id: string) => {
    const recordingUrl = `https://recordings.${activeTenant.slug}.edu/${id}`;
    setStore(prev => ({
      ...prev,
      videoMeetings: prev.videoMeetings.map(m =>
        m.id === id && m.tenantId === activeTenant.id
          ? { ...m, status: 'ended', recordingUrl }
          : m
      ),
    }));
    persistOrReport(() => endSchoolVideoMeeting(id, recordingUrl));
    setActiveVideoRoom(null);
  };

  const payFeeInvoice = (id: string) => {
    setStore(prev => ({
      ...prev,
      fees: prev.fees.map(f =>
        f.id === id && f.tenantId === activeTenant.id
          ? { ...f, paidAmount: f.totalAmount, status: 'Paid', paymentDate: new Date().toISOString().split('T')[0] }
          : f
      ),
    }));
    persistOrReport(() => paySchoolFee(id));
  };

  const handleMarkAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = scopedStudents.find(s => s.id === newAttendanceForm.studentId) ?? scopedStudents[0];
    if (!targetStudent) return;

    const record: AttendanceRecord = {
      id: `att_${Date.now()}`,
      tenantId: activeTenant.id,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      classId: targetStudent.classId,
      className: targetStudent.className,
      section: targetStudent.section,
      date: newAttendanceForm.date,
      status: newAttendanceForm.status,
      recordedBy: currentUser.name,
      method: newAttendanceForm.method,
    };

    setStore(prev => {
      const filtered = prev.attendance.filter(
        a => !(a.tenantId === activeTenant.id && a.studentId === record.studentId && a.date === record.date)
      );
      const nextAttendance = [record, ...filtered];
      const studentHistory = nextAttendance.filter(
        a => a.tenantId === activeTenant.id && a.studentId === record.studentId
      );
      const presentCount = studentHistory.filter(a => a.status === 'Present' || a.status === 'Late').length;
      const pct = studentHistory.length ? Math.round((presentCount * 1000) / studentHistory.length) / 10 : 100;

      return {
        ...prev,
        attendance: nextAttendance,
        students: prev.students.map(s =>
          s.id === record.studentId && s.tenantId === activeTenant.id ? { ...s, attendancePercentage: pct } : s
        ),
      };
    });

    persistOrReport(() => markSchoolAttendance(record));
    setShowAttendanceModal(false);
  };

  const handleCreateSyllabus = (e: React.FormEvent) => {
    e.preventDefault();
    const syllabusItem: ClassSyllabus = {
      id: `syl_${Date.now()}`,
      tenantId: activeTenant.id,
      className: newSyllabusForm.className,
      section: newSyllabusForm.section,
      subject: newSyllabusForm.subject,
      unitTitle: newSyllabusForm.unitTitle,
      topics: newSyllabusForm.topics,
      teacherName: currentUser.name,
      completionPercentage: Number(newSyllabusForm.completionPercentage),
      status: newSyllabusForm.status,
      targetDate: newSyllabusForm.targetDate,
    };
    setStore(prev => ({ ...prev, syllabus: [syllabusItem, ...prev.syllabus] }));
    persistOrReport(() => createSchoolSyllabus(syllabusItem));
    setNewSyllabusForm(f => ({ ...f, unitTitle: '', topics: '' }));
    setShowSyllabusModal(false);
  };

  const handleUpdateSyllabusProgress = (id: string, completionPercentage: number) => {
    const status: ClassSyllabus['status'] =
      completionPercentage >= 100 ? 'Completed' : completionPercentage > 0 ? 'In Progress' : 'Planned';
    setStore(prev => ({
      ...prev,
      syllabus: prev.syllabus.map(s =>
        s.id === id && s.tenantId === activeTenant.id ? { ...s, completionPercentage, status } : s
      ),
    }));
    persistOrReport(() => updateSchoolSyllabus(id, { completionPercentage, status }));
  };

  const handleCreateHomework = (e: React.FormEvent) => {
    e.preventDefault();
    const hw: Homework = {
      id: `hw_${Date.now()}`,
      tenantId: activeTenant.id,
      title: newHomeworkForm.title,
      description: newHomeworkForm.description,
      subject: newHomeworkForm.subject,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newHomeworkForm.className,
      section: newHomeworkForm.section,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      assignedDate: new Date().toISOString().split('T')[0],
      dueDate: newHomeworkForm.dueDate,
      attachments: [],
      submissionsCount: 0,
      totalStudents: scopedStudents.length,
    };
    setStore(prev => ({ ...prev, homework: [hw, ...prev.homework] }));
    persistOrReport(() => createSchoolHomework(hw));
    setNewHomeworkForm(f => ({ ...f, title: '', description: '' }));
    setShowHomeworkModal(false);
  };

  const gradeFor = (score: number) =>
    score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : 'D';

  const handleSaveMarks = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = scopedStudents.find(s => s.id === newMarksForm.studentId) ?? scopedStudents[0];
    if (!targetStudent) return;

    const subjects = [
      { subject: 'Advanced Mathematics', maxMarks: 100, obtainedMarks: Number(newMarksForm.mathMarks), grade: gradeFor(Number(newMarksForm.mathMarks)) },
      { subject: 'Physics', maxMarks: 100, obtainedMarks: Number(newMarksForm.physicsMarks), grade: gradeFor(Number(newMarksForm.physicsMarks)) },
      { subject: 'English Literature', maxMarks: 100, obtainedMarks: Number(newMarksForm.englishMarks), grade: gradeFor(Number(newMarksForm.englishMarks)) },
    ];
    const totalObtained = subjects.reduce((sum, s) => sum + s.obtainedMarks, 0);
    const totalMax = subjects.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage = Math.round((totalObtained * 1000) / totalMax) / 10;

    const result: ExamResult = {
      id: `res_${Date.now()}`,
      tenantId: activeTenant.id,
      examId: `exam_${Date.now()}`,
      examTitle: newMarksForm.examTitle,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      className: `${targetStudent.className}-${targetStudent.section}`,
      subjects,
      totalMax,
      totalObtained,
      percentage,
      finalGrade: gradeFor(percentage),
      remarks: newMarksForm.remarks,
    };

    setStore(prev => ({ ...prev, examResults: [result, ...prev.examResults] }));
    persistOrReport(() => saveSchoolExamResult(result));
    setShowMarksModal(false);
  };

  const platformNav = [
    { id: 'platform_dashboard', label: 'Platform Overview', icon: BarChart2 },
    { id: 'platform_schools', label: 'Client Schools', icon: Building2 },
    { id: 'platform_subscriptions', label: 'Subscriptions & Billing', icon: CreditCard },
    { id: 'platform_users', label: 'Platform Admins', icon: Shield },
    { id: 'platform_architecture', label: 'Schema, RLS & APIs', icon: Database },
  ];

  const schoolNav: { id: string; label: string; icon: any; moduleKey?: SchoolModuleKey }[] = [
    { id: 'dashboard', label: 'School Overview', icon: BarChart2 },
    { id: 'students', label: 'Students', icon: Users, moduleKey: 'students' },
    { id: 'teachers', label: 'Teachers', icon: Award, moduleKey: 'teachers' },
    { id: 'video', label: 'Video Classes', icon: Video, moduleKey: 'video_classes' },
    { id: 'timetable', label: 'Timetable', icon: Calendar, moduleKey: 'timetable' },
    { id: 'attendance', label: 'Attendance', icon: UserCheck, moduleKey: 'attendance' },
    { id: 'homework', label: 'Syllabus & Homework', icon: BookOpen, moduleKey: 'homework' },
    { id: 'examinations', label: 'Examinations & Marks', icon: FileCheck, moduleKey: 'examinations' },
    { id: 'fees', label: 'Fee Management', icon: DollarSign, moduleKey: 'fees' },
    { id: 'notifications', label: 'Notifications', icon: Bell, moduleKey: 'whatsapp_notifications' },
  ];

  const activeNavModule = schoolNav.find(n => n.id === activeTab)?.moduleKey;
  const isCurrentModuleLocked =
    mode === 'school' && activeNavModule ? !hasModule(activeNavModule) : false;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-5 h-14 flex items-center justify-between gap-6 sticky top-0 z-40">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(v => !v)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
            aria-label="Toggle menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            IA academy
          </span>
        </div>

        <div className="hidden md:flex items-center gap-5 text-xs text-slate-400 min-w-0 truncate">
          {mode === 'platform' ? (
            <span className="whitespace-nowrap">Platform Super Admin Console · {store.tenants.length} schools</span>
          ) : (
            <span className="whitespace-nowrap truncate">
              {activeTenant.name} · {activeTenant.schoolCode} · {activeTenant.planCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isSuperAdmin && mode === 'school' && (
            <button
              onClick={returnToPlatform}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Platform Console</span>
            </button>
          )}
          <button
            onClick={() => setShowLoginModal(true)}
            className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-500 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Switch Account</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'flex absolute inset-y-0 left-0 z-30 shadow-2xl' : 'hidden lg:flex'
          } w-64 bg-slate-900 border-r border-slate-800 flex-col p-4 shrink-0 overflow-y-auto`}
        >
          {mode === 'platform' && isSuperAdmin ? (
            <>
              <div className="px-3 pb-3 mb-2 border-b border-slate-800">
                <p className="text-xs font-medium text-slate-400">Platform Management</p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{currentUser.name}</p>
              </div>
              <nav className="space-y-1 flex-1">
                {platformNav.map(item => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 pt-4 border-t border-slate-800">
                <p className="px-3 text-xs text-slate-500 mb-2">Enter school workspace</p>
                <div className="space-y-1">
                  {store.tenants.slice(0, 4).map(t => (
                    <button
                      key={t.id}
                      onClick={() => openSchoolWorkspace(t.id)}
                      className="w-full text-left px-3 py-1.5 rounded-md text-xs text-slate-400 hover:text-white hover:bg-slate-800 truncate"
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="px-3 pb-3 mb-2 border-b border-slate-800">
                <p className="text-xs font-medium text-white truncate">{activeTenant.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {ROLE_LABELS[currentUser.role]} · {activeTenant.id}
                </p>
              </div>
              <nav className="space-y-1 flex-1">
                {schoolNav.map(item => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const locked = item.moduleKey ? !hasModule(item.moduleKey) : false;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {locked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </>
          )}
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto">
            {bannerError && (
              <div className="mb-6 bg-rose-950/60 border border-rose-800 text-rose-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3">
                <span>{bannerError}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void retryBackendSync()}
                    className="px-2.5 py-1 text-xs font-medium bg-rose-900/80 hover:bg-rose-800 border border-rose-700 rounded text-white"
                  >
                    Retry
                  </button>
                  <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* PLATFORM SUPER ADMIN VIEWS */}
            {mode === 'platform' && isSuperAdmin && activeTab === 'platform_dashboard' && (
              <SuperAdminDashboard
                tenants={store.tenants}
                tenantAdmins={store.tenantAdmins}
                subscriptions={store.subscriptions}
                invoices={store.invoices}
                onRegisterSchool={() => {
                  setOpenRegisterSchool(true);
                  setActiveTab('platform_schools');
                }}
                onNavigateTab={setActiveTab}
                onOpenSchoolWorkspace={openSchoolWorkspace}
              />
            )}

            {mode === 'platform' && isSuperAdmin && activeTab === 'platform_schools' && (
              <SchoolsManager
                tenants={store.tenants}
                plans={store.plans}
                tenantAdmins={store.tenantAdmins}
                invitations={store.invitations}
                tenantAuditLogs={store.tenantAuditLogs}
                openRegisterOnMount={openRegisterSchool}
                onRegisterClosed={() => setOpenRegisterSchool(false)}
                onCreateTenant={handleCreateTenant}
                onUpdateTenant={handleUpdateTenant}
                onChangeStatus={handleChangeTenantStatus}
                onInviteAdmin={handleInviteAdmin}
                onResetAccess={handleResetTenantAccess}
                onOpenSchoolWorkspace={openSchoolWorkspace}
              />
            )}

            {mode === 'platform' && isSuperAdmin && activeTab === 'platform_subscriptions' && (
              <SubscriptionsManager
                plans={store.plans}
                tenants={store.tenants}
                subscriptions={store.subscriptions}
                invoices={store.invoices}
                onCreatePlan={handleCreatePlan}
                onUpdatePlan={handleUpdatePlan}
                onAssignSubscription={handleAssignSubscription}
                onMarkInvoicePaid={handleMarkInvoicePaid}
              />
            )}

            {mode === 'platform' && isSuperAdmin && activeTab === 'platform_users' && (
              <PlatformUsersManager
                platformUsers={store.platformUsers}
                auditLogs={store.platformAuditLogs}
                onCreatePlatformUser={handleCreatePlatformUser}
                onUpdatePlatformUser={handleUpdatePlatformUser}
                onResetPlatformAccess={handleResetPlatformAccess}
              />
            )}

            {mode === 'platform' && isSuperAdmin && activeTab === 'platform_architecture' && (
              <MultiTenantArchitectureView />
            )}

            {/* SCHOOL WORKSPACE VIEWS (STRICTLY TENANT-ISOLATED) */}
            {mode === 'school' && (activeTenant.status === 'Suspended' || activeTenant.status === 'Deactivated') && !isSuperAdmin ? (
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-10 text-center max-w-lg mx-auto mt-12">
                <h2 className="text-xl font-semibold text-white">School Access {activeTenant.status}</h2>
                <p className="text-sm text-slate-400 mt-2">
                  {activeTenant.name} ({activeTenant.schoolCode}) is currently {activeTenant.status.toLowerCase()}. Please contact the Platform Super Admin to restore access.
                </p>
              </div>
            ) : mode === 'school' && isCurrentModuleLocked ? (
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-10 text-center max-w-lg mx-auto mt-12 space-y-3">
                <Lock className="w-8 h-8 text-amber-400 mx-auto" />
                <h2 className="text-lg font-semibold text-white">Module Restricted by Subscription Plan</h2>
                <p className="text-sm text-slate-400">
                  This module is not enabled on {activeTenant.name}&apos;s current {activeTenant.planCode} plan.
                  {isSuperAdmin ? ' Open the Platform Console to upgrade or toggle module access.' : ' Contact your Platform Super Admin to upgrade.'}
                </p>
              </div>
            ) : (
              mode === 'school' && (
                <div className="space-y-6">
                  {activeTab === 'dashboard' && (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
                        <div>
                          <p className="text-xs text-slate-400 font-mono">
                            {activeTenant.id} · {activeTenant.schoolBoard} · {activeTenant.planCode} plan
                          </p>
                          <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
                            {activeTenant.name}
                          </h2>
                          <p className="text-sm text-slate-400 mt-1">
                            Tenant-isolated workspace. Showing records scoped strictly to {activeTenant.schoolCode}.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => setShowAddStudent(true)}
                            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 flex items-center gap-2 whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Admit Student</span>
                          </button>
                          {hasModule('video_classes') && (
                            <button
                              onClick={() => setShowScheduleVideo(true)}
                              className="px-4 py-2 text-sm font-medium text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                            >
                              Schedule Class
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-800 border border-slate-800 rounded-lg overflow-hidden">
                        {[
                          { label: 'Students (Isolated)', value: `${scopedStudents.length} / ${activeTenant.studentCapacity}` },
                          { label: 'Teachers', value: scopedTeachers.length },
                          { label: 'Classes', value: scopedClasses.length },
                          { label: 'Live Video Classes', value: scopedMeetings.filter(m => m.status === 'live').length },
                        ].map(stat => (
                          <div key={stat.label} className="bg-slate-900 p-5">
                            <p className="text-xs text-slate-400">{stat.label}</p>
                            <p className="text-2xl font-semibold text-white tabular-nums mt-2">{stat.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-white">Video Classes</h3>
                          {scopedMeetings.length === 0 ? (
                            <p className="text-xs text-slate-500">No video classes scheduled for this school yet.</p>
                          ) : (
                            scopedMeetings.map(m => (
                              <div key={m.id} className="flex items-center justify-between py-2.5 border-b border-slate-800 last:border-b-0">
                                <div>
                                  <p className="text-sm font-medium text-white">{m.title}</p>
                                  <p className="text-xs text-slate-400">{m.subject} · {m.className}-{m.section} · {m.teacherName}</p>
                                </div>
                                {m.status === 'live' ? (
                                  <button onClick={() => setActiveVideoRoom(m)} className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-500 flex items-center gap-1 whitespace-nowrap">
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Join</span>
                                  </button>
                                ) : (
                                  <button onClick={() => startVideoMeeting(m.id)} className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-500 whitespace-nowrap">
                                    Start
                                  </button>
                                )}
                              </div>
                            ))
                          )}
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-white">Recent Notifications</h3>
                            <button onClick={() => setShowNotificationModal(true)} className="text-xs text-indigo-400 hover:text-indigo-300">
                              Broadcast
                            </button>
                          </div>
                          {scopedNotifications.length === 0 ? (
                            <p className="text-xs text-slate-500">No notifications sent for this school yet.</p>
                          ) : (
                            scopedNotifications.slice(0, 4).map(n => (
                              <div key={n.id} className="py-2.5 border-b border-slate-800 last:border-b-0 text-xs">
                                <div className="flex justify-between">
                                  <span className="font-medium text-white">{n.title}</span>
                                  <span className="text-slate-500">{n.channel}</span>
                                </div>
                                <p className="text-slate-400 mt-1">{n.message}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'students' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-semibold text-white">Students</h2>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Scoped to {activeTenant.name} · {scopedStudents.length} / {activeTenant.studentCapacity} capacity
                          </p>
                        </div>
                        <button onClick={() => setShowAddStudent(true)} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2">
                          <Plus className="w-4 h-4" />
                          <span>Admit Student</span>
                        </button>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-800 text-xs text-slate-400">
                              <th className="py-3 px-5 font-medium">Student</th>
                              <th className="py-3 px-4 font-medium">Admission No</th>
                              <th className="py-3 px-4 font-medium">Class</th>
                              <th className="py-3 px-4 font-medium">Guardian</th>
                              <th className="py-3 px-5 font-medium text-right">Attendance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {scopedStudents.length === 0 ? (
                              <tr><td colSpan={5} className="py-8 text-center text-sm text-slate-400">No students enrolled yet in this tenant.</td></tr>
                            ) : (
                              scopedStudents.map(s => (
                                <tr key={s.id} className="hover:bg-slate-800/40">
                                  <td className="py-3 px-5 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold text-indigo-300 flex items-center justify-center shrink-0">
                                      {getInitials(s.name)}
                                    </div>
                                    <div>
                                      <p className="font-medium text-white">{s.name}</p>
                                      <p className="text-xs text-slate-400">Roll #{s.rollNo} · {s.gender}</p>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 font-mono text-xs text-indigo-300">{s.admissionNo}</td>
                                  <td className="py-3 px-4 text-xs text-slate-300">{s.className}-{s.section}</td>
                                  <td className="py-3 px-4 text-xs text-slate-300">{s.parentName} · {s.parentPhone}</td>
                                  <td className="py-3 px-5 text-right font-mono text-xs tabular-nums text-emerald-400">{s.attendancePercentage}%</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'teachers' && (
                    <div className="space-y-5">
                      <h2 className="text-2xl font-semibold text-white">Teachers</h2>
                      {scopedTeachers.length === 0 ? (
                        <p className="text-sm text-slate-400">No teachers assigned to this school yet.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {scopedTeachers.map(t => (
                            <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex gap-4">
                              <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 text-sm font-semibold text-indigo-300 flex items-center justify-center shrink-0">
                                {getInitials(t.name)}
                              </div>
                              <div>
                                <p className="font-semibold text-white">{t.name}</p>
                                <p className="text-xs font-mono text-slate-400">{t.employeeId} · {t.status}</p>
                                <p className="text-xs text-slate-300 mt-2">{t.qualification} · {t.experienceYears} yrs</p>
                                <p className="text-xs text-slate-400 mt-1">{t.subjects.join(', ')}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'video' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-semibold text-white">Live Video Classes</h2>
                        <button onClick={() => setShowScheduleVideo(true)} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500">Schedule Class</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {scopedMeetings.map(m => (
                          <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-400">{m.subject} · {m.className}-{m.section}</span>
                              <span className={m.status === 'live' ? 'text-emerald-400 font-medium' : 'text-slate-400'}>{m.status}</span>
                            </div>
                            <h3 className="font-semibold text-white">{m.title}</h3>
                            <p className="text-xs text-slate-400">{m.teacherName}</p>
                            <p className="text-xs font-mono text-indigo-400 truncate">
                              LiveKit Room: {toLiveKitRoomName(m, activeTenant.id)}
                            </p>
                            <div className="pt-2 border-t border-slate-800 flex justify-between items-center gap-2">
                              <span className="text-xs font-mono text-slate-500">{m.participantsCount} participants</span>
                              {m.status === 'live' ? (
                                <button onClick={() => setActiveVideoRoom(m)} className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md">Join</button>
                              ) : m.status === 'ended' ? (
                                <span className="text-xs font-mono text-indigo-400 truncate max-w-[180px]">{m.recordingUrl || 'Recorded'}</span>
                              ) : (
                                <button onClick={() => startVideoMeeting(m.id)} className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-md">Start</button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'timetable' && (
                    <div className="space-y-5">
                      <h2 className="text-2xl font-semibold text-white">Smart Timetable</h2>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-800 text-xs text-slate-400">
                              <th className="py-3 px-5 font-medium">Day</th>
                              <th className="py-3 px-4 font-medium">Time</th>
                              <th className="py-3 px-4 font-medium">Class</th>
                              <th className="py-3 px-4 font-medium">Subject</th>
                              <th className="py-3 px-5 font-medium">Teacher</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80 text-xs">
                            {scopedTimetables.map(t => (
                              <tr key={t.id}>
                                <td className="py-3 px-5 text-white font-medium">{t.dayOfWeek}</td>
                                <td className="py-3 px-4 font-mono text-slate-300">{t.startTime} – {t.endTime}</td>
                                <td className="py-3 px-4 text-slate-300">{t.className}-{t.section}</td>
                                <td className="py-3 px-4 text-indigo-300">{t.subject}</td>
                                <td className="py-3 px-5 text-slate-300">{t.teacherName}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'attendance' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-semibold text-white">Attendance Monitoring</h2>
                        <button
                          onClick={() => {
                            if (scopedStudents[0] && !newAttendanceForm.studentId) {
                              setNewAttendanceForm(f => ({ ...f, studentId: scopedStudents[0].id }));
                            }
                            setShowAttendanceModal(true);
                          }}
                          className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Mark Attendance</span>
                        </button>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-3 px-5 font-medium">Student</th>
                              <th className="py-3 px-4 font-medium">Class</th>
                              <th className="py-3 px-4 font-medium">Date</th>
                              <th className="py-3 px-4 font-medium">Method</th>
                              <th className="py-3 px-5 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {scopedAttendance.map(a => (
                              <tr key={a.id}>
                                <td className="py-3 px-5 text-white font-medium">{a.studentName}</td>
                                <td className="py-3 px-4 text-slate-300">{a.className}-{a.section}</td>
                                <td className="py-3 px-4 font-mono text-slate-400">{a.date}</td>
                                <td className="py-3 px-4 text-slate-300">{a.method}</td>
                                <td className={`py-3 px-5 font-medium ${a.status === 'Absent' ? 'text-rose-400' : a.status === 'Late' ? 'text-amber-400' : 'text-emerald-400'}`}>{a.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'homework' && (
                    <div className="space-y-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-2xl font-semibold text-white">Class Syllabus & Homework</h2>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setShowSyllabusModal(true)}
                            className="px-4 py-2 text-sm font-medium bg-slate-800 border border-slate-700 text-white rounded-lg hover:bg-slate-700 flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add Syllabus Unit</span>
                          </button>
                          <button
                            onClick={() => setShowHomeworkModal(true)}
                            className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Assign Homework</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-300">Class Syllabus Units</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {scopedSyllabus.map(s => (
                            <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
                              <div className="flex justify-between text-xs">
                                <span className="text-indigo-300">{s.subject} · {s.className}-{s.section}</span>
                                <span className={s.status === 'Completed' ? 'text-emerald-400 font-medium' : 'text-amber-400'}>{s.status} ({s.completionPercentage}%)</span>
                              </div>
                              <h4 className="font-semibold text-white">{s.unitTitle}</h4>
                              <p className="text-xs text-slate-300">{s.topics}</p>
                              <div className="flex items-center gap-3 pt-1">
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={25}
                                  value={s.completionPercentage}
                                  onChange={e => handleUpdateSyllabusProgress(s.id, Number(e.target.value))}
                                  className="flex-1 accent-indigo-500"
                                />
                                <span className="text-xs font-mono text-slate-400">Due {s.targetDate}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-300">Homework Assignments</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {scopedHomework.map(h => (
                            <div key={h.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-2">
                              <p className="text-xs text-slate-400">{h.subject} · {h.className}-{h.section} · Due {h.dueDate}</p>
                              <h3 className="font-semibold text-white">{h.title}</h3>
                              <p className="text-xs text-slate-300">{h.description}</p>
                              <p className="text-xs text-slate-400 pt-2">Submissions: {h.submissionsCount} / {h.totalStudents}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'examinations' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-semibold text-white">Examinations & Student Marks</h2>
                        <button
                          onClick={() => {
                            if (scopedStudents[0] && !newMarksForm.studentId) {
                              setNewMarksForm(f => ({ ...f, studentId: scopedStudents[0].id }));
                            }
                            setShowMarksModal(true);
                          }}
                          className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Enter Student Marks</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {scopedExamResults.map(r => (
                          <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-3">
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-400">{r.examTitle}</span>
                              <span className="text-emerald-400 font-semibold">Grade {r.finalGrade} ({r.percentage}%)</span>
                            </div>
                            <h3 className="font-semibold text-white">{r.studentName} · {r.className}</h3>
                            <div className="divide-y divide-slate-800 text-xs">
                              {r.subjects.map(sub => (
                                <div key={sub.subject} className="py-2 flex justify-between">
                                  <span className="text-slate-300">{sub.subject}</span>
                                  <span className="font-mono text-white">{sub.obtainedMarks} / {sub.maxMarks} ({sub.grade})</span>
                                </div>
                              ))}
                            </div>
                            <button className="w-full py-2 text-xs font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-500 flex items-center justify-center gap-1.5">
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Report Card</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'fees' && (
                    <div className="space-y-5">
                      <h2 className="text-2xl font-semibold text-white">Fee Management</h2>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-3 px-5 font-medium">Invoice</th>
                              <th className="py-3 px-4 font-medium">Student</th>
                              <th className="py-3 px-4 font-medium">Term</th>
                              <th className="py-3 px-4 font-medium text-right">Amount</th>
                              <th className="py-3 px-4 font-medium">Status</th>
                              <th className="py-3 px-5 font-medium text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {scopedFees.map(f => (
                              <tr key={f.id}>
                                <td className="py-3 px-5 font-mono text-indigo-300">{f.invoiceNo}</td>
                                <td className="py-3 px-4 text-white font-medium">{f.studentName}</td>
                                <td className="py-3 px-4 text-slate-300">{f.term}</td>
                                <td className="py-3 px-4 font-mono text-right text-white">${f.totalAmount.toFixed(2)}</td>
                                <td className="py-3 px-4 font-medium">
                                  <span className={f.status === 'Paid' ? 'text-emerald-400' : 'text-amber-400'}>{f.status}</span>
                                </td>
                                <td className="py-3 px-5 text-right">
                                  {f.status !== 'Paid' ? (
                                    <button onClick={() => payFeeInvoice(f.id)} className="text-emerald-400 hover:text-emerald-300 font-medium">Mark Paid</button>
                                  ) : (
                                    <span className="text-slate-500">Settled</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'notifications' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-semibold text-white">Notifications</h2>
                        <button onClick={() => setShowNotificationModal(true)} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg flex items-center gap-2">
                          <Send className="w-4 h-4" />
                          <span>Broadcast</span>
                        </button>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg divide-y divide-slate-800/80">
                        {scopedNotifications.map(n => (
                          <div key={n.id} className="p-4 text-xs flex justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-white">{n.title}</p>
                              <p className="text-slate-400 mt-1">{n.message}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-slate-300">{n.channel} · {n.status}</p>
                              <p className="font-mono text-slate-500 mt-1">{n.sentAt}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </main>
      </div>

      {/* Tenant-Bound Login Modal */}
      {showLoginModal && (
        <TenantLoginModal
          tenants={store.tenants}
          users={store.users}
          onAuthenticated={handleAuthenticated}
          onClose={() => setShowLoginModal(false)}
        />
      )}

      {/* Active Video Class Overlay */}
      {activeVideoRoom && (
        <VideoClassroomModal
          meeting={activeVideoRoom}
          tenantName={activeTenant.name}
          tenantSlug={activeTenant.slug}
          currentUserEmail={currentUser.email}
          currentUserName={currentUser.name}
          students={scopedStudents}
          onEndMeeting={endVideoMeeting}
          onCloseOnly={() => setActiveVideoRoom(null)}
        />
      )}

      {/* Admit Student Modal */}
      {showAddStudent && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Admit Student — {activeTenant.name}</h3>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-sm">
              <input required placeholder="Student full name" value={newStudentForm.name} onChange={e => setNewStudentForm({ ...newStudentForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Class" value={newStudentForm.className} onChange={e => setNewStudentForm({ ...newStudentForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Section" value={newStudentForm.section} onChange={e => setNewStudentForm({ ...newStudentForm, section: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Parent name" value={newStudentForm.parentName} onChange={e => setNewStudentForm({ ...newStudentForm, parentName: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Parent phone" value={newStudentForm.parentPhone} onChange={e => setNewStudentForm({ ...newStudentForm, parentPhone: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAddStudent(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Complete Admission</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Video Modal */}
      {showScheduleVideo && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Schedule Video Class</h3>
            <form onSubmit={handleScheduleVideo} className="space-y-3 text-sm">
              <input required placeholder="Class title" value={newVideoForm.title} onChange={e => setNewVideoForm({ ...newVideoForm, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Subject" value={newVideoForm.subject} onChange={e => setNewVideoForm({ ...newVideoForm, subject: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Class" value={newVideoForm.className} onChange={e => setNewVideoForm({ ...newVideoForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowScheduleVideo(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification Broadcast Modal */}
      {showNotificationModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Broadcast Notification</h3>
            <form onSubmit={handleSendNotification} className="space-y-3 text-sm">
              <input required placeholder="Title" value={newNotifForm.title} onChange={e => setNewNotifForm({ ...newNotifForm, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <textarea required rows={3} placeholder="Message" value={newNotifForm.message} onChange={e => setNewNotifForm({ ...newNotifForm, message: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <select value={newNotifForm.channel} onChange={e => setNewNotifForm({ ...newNotifForm, channel: e.target.value as NotificationItem['channel'] })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="SMS">SMS</option>
                  <option value="Email">Email</option>
                  <option value="Push">Push</option>
                </select>
                <select value={newNotifForm.recipientType} onChange={e => setNewNotifForm({ ...newNotifForm, recipientType: e.target.value as NotificationItem['recipientType'] })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="All">All</option>
                  <option value="Parent">Parents</option>
                  <option value="Teacher">Teachers</option>
                  <option value="Class">Class</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowNotificationModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Mark Attendance Modal */}
      {showAttendanceModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-white">Mark Student Attendance</h3>
            <form onSubmit={handleMarkAttendance} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Student</label>
                <select
                  required
                  value={newAttendanceForm.studentId || scopedStudents[0]?.id || ''}
                  onChange={e => setNewAttendanceForm({ ...newAttendanceForm, studentId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {scopedStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.className}-{s.section})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={newAttendanceForm.date}
                    onChange={e => setNewAttendanceForm({ ...newAttendanceForm, date: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status</label>
                  <select
                    value={newAttendanceForm.status}
                    onChange={e => setNewAttendanceForm({ ...newAttendanceForm, status: e.target.value as AttendanceStatus })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Late">Late</option>
                    <option value="Half Day">Half Day</option>
                    <option value="Leave Approved">Leave Approved</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Method</label>
                <select
                  value={newAttendanceForm.method}
                  onChange={e => setNewAttendanceForm({ ...newAttendanceForm, method: e.target.value as AttendanceRecord['method'] })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="Manual">Manual</option>
                  <option value="Video Session">Video Session</option>
                  <option value="QR Code">QR Code</option>
                  <option value="Biometric">Biometric</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAttendanceModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Save Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Class Syllabus Unit Modal */}
      {showSyllabusModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Add Class Syllabus Unit</h3>
            <form onSubmit={handleCreateSyllabus} className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <input required placeholder="Class (e.g. Grade 10)" value={newSyllabusForm.className} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Section" value={newSyllabusForm.section} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, section: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Subject" value={newSyllabusForm.subject} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, subject: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <input required placeholder="Unit title (e.g. Unit 5: Integral Calculus)" value={newSyllabusForm.unitTitle} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, unitTitle: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <textarea required rows={3} placeholder="Topics covered" value={newSyllabusForm.topics} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, topics: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={0} max={100} placeholder="Completion %" value={newSyllabusForm.completionPercentage} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, completionPercentage: Number(e.target.value) })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input type="date" value={newSyllabusForm.targetDate} onChange={e => setNewSyllabusForm({ ...newSyllabusForm, targetDate: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowSyllabusModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Save Syllabus</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Homework Modal */}
      {showHomeworkModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Assign Homework</h3>
            <form onSubmit={handleCreateHomework} className="space-y-3 text-sm">
              <input required placeholder="Assignment title" value={newHomeworkForm.title} onChange={e => setNewHomeworkForm({ ...newHomeworkForm, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-3 gap-3">
                <input required placeholder="Subject" value={newHomeworkForm.subject} onChange={e => setNewHomeworkForm({ ...newHomeworkForm, subject: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Class" value={newHomeworkForm.className} onChange={e => setNewHomeworkForm({ ...newHomeworkForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input type="date" required value={newHomeworkForm.dueDate} onChange={e => setNewHomeworkForm({ ...newHomeworkForm, dueDate: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <textarea required rows={3} placeholder="Instructions & problem set" value={newHomeworkForm.description} onChange={e => setNewHomeworkForm({ ...newHomeworkForm, description: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowHomeworkModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Publish Homework</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enter Student Marks Modal */}
      {showMarksModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-white">Enter Student Marks</h3>
            <form onSubmit={handleSaveMarks} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Student</label>
                <select
                  required
                  value={newMarksForm.studentId || scopedStudents[0]?.id || ''}
                  onChange={e => setNewMarksForm({ ...newMarksForm, studentId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {scopedStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.className}-{s.section})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Examination Title</label>
                <input required value={newMarksForm.examTitle} onChange={e => setNewMarksForm({ ...newMarksForm, examTitle: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Math / 100</label>
                  <input type="number" min={0} max={100} required value={newMarksForm.mathMarks} onChange={e => setNewMarksForm({ ...newMarksForm, mathMarks: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Physics / 100</label>
                  <input type="number" min={0} max={100} required value={newMarksForm.physicsMarks} onChange={e => setNewMarksForm({ ...newMarksForm, physicsMarks: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">English / 100</label>
                  <input type="number" min={0} max={100} required value={newMarksForm.englishMarks} onChange={e => setNewMarksForm({ ...newMarksForm, englishMarks: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Remarks</label>
                <input value={newMarksForm.remarks} onChange={e => setNewMarksForm({ ...newMarksForm, remarks: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowMarksModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Save Marks</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
