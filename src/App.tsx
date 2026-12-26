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
  Pencil,
  Trash2,
  Upload,
  Image as ImageIcon,
  Film,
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
  MediaAttachment,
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
  createSchoolFee,
  createSchoolHomework,
  createSchoolStudent,
  createSchoolSyllabus,
  createSchoolTeacher,
  createSchoolTimetable,
  deleteSchoolStudent,
  deleteSchoolTeacher,
  deleteSchoolTimetable,
  dispatchSchoolNotifications,
  endSchoolVideoMeeting,
  ensureBackendAuth,
  ensureBackendAuthWithError,
  fetchNotificationProviderStatus,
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
  fetchSchoolTeachers,
  fetchSchoolTimetables,
  fetchSchoolVideoMeetings,
  markPlatformInvoicePaid,
  markSchoolAttendance,
  paySchoolFee,
  registerPlatformTenant,
  saveSchoolExamResult,
  scheduleSchoolVideoMeeting,
  setActiveTenantHeader,
  startSchoolVideoMeeting,
  updatePlatformPlan,
  updatePlatformTenant,
  updatePlatformTenantStatus,
  updateSchoolHomework,
  updateSchoolStudent,
  updateSchoolSyllabus,
  updateSchoolTeacher,
  uploadSchoolMedia,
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
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [showScheduleVideo, setShowScheduleVideo] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showSyllabusModal, setShowSyllabusModal] = useState(false);
  const [showHomeworkModal, setShowHomeworkModal] = useState(false);
  const [showMarksModal, setShowMarksModal] = useState(false);
  const [showTimetableModal, setShowTimetableModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [uploadingSyllabusMedia, setUploadingSyllabusMedia] = useState(false);
  const [uploadingHomeworkMedia, setUploadingHomeworkMedia] = useState(false);
  const [uploadingCardId, setUploadingCardId] = useState<string | null>(null);
  const [mediaUploadError, setMediaUploadError] = useState<string | null>(null);
  const [notifProviderStatus, setNotifProviderStatus] = useState<{ emailConfigured: boolean; whatsappConfigured: boolean } | null>(null);
  const [activeVideoRoom, setActiveVideoRoom] = useState<VideoMeeting | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    gender: 'Female' as 'Male' | 'Female' | 'Other',
    dob: '2010-06-15',
    className: 'Grade 10',
    section: 'A',
    rollNo: 18,
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    address: '',
    emergencyContact: '',
  });

  const [newTeacherForm, setNewTeacherForm] = useState({
    name: '',
    email: '',
    phone: '',
    qualification: 'M.Sc, B.Ed',
    experienceYears: 5,
    subjects: 'Mathematics, Physics',
    assignedClasses: 'Grade 10-A',
    status: 'Active' as Teacher['status'],
  });

  const [newVideoForm, setNewVideoForm] = useState({
    title: '',
    subject: 'Advanced Mathematics',
    className: 'Grade 10',
    section: 'A',
    teacherId: '',
    scheduledStartTime: '2026-12-22T10:00:00',
    durationMinutes: 45,
    notifyEmail: true,
    notifyWhatsApp: true,
  });

  const [newNotifForm, setNewNotifForm] = useState({
    title: '',
    message: '',
    recipientType: 'All' as NotificationItem['recipientType'],
    channelMode: 'Both' as 'WhatsApp' | 'Email' | 'Both' | 'SMS',
    className: '',
    meetingId: '',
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
    attachments: [] as MediaAttachment[],
  });

  const [newHomeworkForm, setNewHomeworkForm] = useState({
    title: '',
    subject: 'Advanced Mathematics',
    className: 'Grade 10',
    section: 'A',
    description: '',
    dueDate: '2026-12-30',
    attachments: [] as MediaAttachment[],
  });

  const [newTimetableForm, setNewTimetableForm] = useState({
    dayOfWeek: 'Monday' as TimetableEntry['dayOfWeek'],
    periodNumber: 1,
    startTime: '09:00',
    endTime: '09:45',
    className: 'Grade 10',
    section: 'A',
    subject: 'Advanced Mathematics',
    teacherId: '',
    roomNumber: 'Room 101',
  });

  const [newFeeForm, setNewFeeForm] = useState({
    studentId: '',
    term: 'Term 2 Tuition Fee 2026-27',
    dueDate: '2027-01-15',
    totalAmount: 1200,
    status: 'Pending' as FeeInvoice['status'],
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

  const hasModule = (key: SchoolModuleKey) =>
    activeTenant.enabledModules.includes(key) ||
    (key === 'video_classes' && activeTenant.status === 'Trial');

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
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => {
          const remoteMap = new Map(res.data!.map(t => [t.id, t]));
          const merged = prev.tenants.map(t => ({
            ...t,
            ...(remoteMap.get(t.id) ?? {}),
          }));
          const remoteIds = new Set(remoteMap.keys());
          const newOnes = res.data!.filter(t => !prev.tenants.some(existing => existing.id === t.id));
          return { ...prev, tenants: [...newOnes, ...merged] };
        });
      }
    });
    void fetchPlatformPlans().then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setStore(prev => ({ ...prev, plans: res.data! }));
      }
    });
    void fetchPlatformSubscriptions().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, subscriptions: res.data! }));
      }
    });
    void fetchPlatformInvoices().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, invoices: res.data! }));
      }
    });
  };

  const syncSchoolFromBackend = async (tenantId: string) => {
    if (!tenantId) return;
    const authed = await ensureBackendAuth(currentUser.email);
    if (!authed) return;
    setActiveTenantHeader(tenantId);

    void fetchSchoolStudents().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({
          ...prev,
          students: [...res.data!, ...prev.students.filter(s => s.tenantId !== tenantId)],
        }));
      }
    });
    void fetchSchoolTeachers().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({
          ...prev,
          teachers: [...res.data!, ...prev.teachers.filter(t => t.tenantId !== tenantId)],
        }));
      }
    });
    void fetchSchoolAttendance().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, attendance: res.data! }));
      }
    });
    void fetchSchoolSyllabus().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, syllabus: res.data! }));
      }
    });
    void fetchSchoolHomework().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, homework: res.data! }));
      }
    });
    void fetchSchoolExamResults().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, examResults: res.data! }));
      }
    });
    void fetchSchoolVideoMeetings().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, videoMeetings: res.data! }));
      }
    });
    void fetchSchoolFees().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, fees: res.data! }));
      }
    });
    void fetchSchoolTimetables().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({
          ...prev,
          timetables: [...res.data!, ...prev.timetables.filter(t => t.tenantId !== tenantId)],
        }));
      }
    });
    void fetchSchoolNotifications().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setStore(prev => ({ ...prev, notifications: res.data! }));
      }
    });
    void fetchNotificationProviderStatus().then(res => {
      if (res.ok && res.data) {
        setNotifProviderStatus(res.data);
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
      enabledModules:
        (payload.status || 'Trial') === 'Trial' && !plan.modules.includes('video_classes')
          ? [...plan.modules, 'video_classes']
          : [...plan.modules],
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
    if (editingStudentId) {
      const targetId = editingStudentId;
      const updates: Partial<Student> = {
        name: newStudentForm.name.trim(),
        gender: newStudentForm.gender,
        dob: newStudentForm.dob,
        className: newStudentForm.className,
        section: newStudentForm.section,
        rollNo: newStudentForm.rollNo,
        parentName: newStudentForm.parentName.trim(),
        parentPhone: newStudentForm.parentPhone.trim(),
        parentEmail: newStudentForm.parentEmail.trim() || undefined,
        address: newStudentForm.address,
        emergencyContact: newStudentForm.emergencyContact,
      };
      setStore(prev => ({
        ...prev,
        students: prev.students.map(s => (s.id === targetId && s.tenantId === activeTenant.id ? { ...s, ...updates } : s)),
      }));
      persistOrReport(
        () => updateSchoolStudent(targetId, updates),
        saved => {
          setStore(prev => ({
            ...prev,
            students: prev.students.map(s => (s.id === targetId ? { ...s, ...saved } : s)),
          }));
          setStatusNotice(`Updated student ${saved.name} in database.`);
        }
      );
      setEditingStudentId(null);
      setNewStudentForm(f => ({ ...f, name: '', parentName: '', parentPhone: '', parentEmail: '', address: '', emergencyContact: '' }));
      setShowAddStudent(false);
      return;
    }

    if (activeTenant.studentCapacity > 0 && scopedStudents.length >= activeTenant.studentCapacity) {
      setBannerError(
        `Student capacity limit (${activeTenant.studentCapacity}) reached for ${activeTenant.name} (${activeTenant.planCode}).`
      );
      setShowAddStudent(false);
      return;
    }
    const tempId = `s_${Date.now()}`;
    const student: Student = {
      id: tempId,
      tenantId: activeTenant.id,
      admissionNo: `${activeTenant.schoolCode}-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newStudentForm.name.trim(),
      gender: newStudentForm.gender,
      dob: newStudentForm.dob,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newStudentForm.className,
      section: newStudentForm.section,
      rollNo: newStudentForm.rollNo,
      parentId: 'u6',
      parentName: newStudentForm.parentName.trim(),
      parentPhone: newStudentForm.parentPhone.trim(),
      parentEmail: newStudentForm.parentEmail.trim() || undefined,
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
    persistOrReport(
      () => createSchoolStudent(student),
      saved => {
        setStore(prev => ({
          ...prev,
          students: prev.students.map(s => (s.id === tempId ? { ...s, ...saved } : s)),
        }));
        setStatusNotice(`Saved student ${saved.name} (${saved.admissionNo}).`);
      }
    );
    setNewStudentForm(f => ({ ...f, name: '', parentName: '', parentPhone: '', parentEmail: '', address: '', emergencyContact: '' }));
    setShowAddStudent(false);
  };

  const openEditStudent = (s: Student) => {
    setEditingStudentId(s.id);
    setNewStudentForm({
      name: s.name,
      gender: s.gender || 'Other',
      dob: s.dob || '2010-06-15',
      className: s.className || 'Grade 10',
      section: s.section || 'A',
      rollNo: s.rollNo || 1,
      parentName: s.parentName || '',
      parentPhone: s.parentPhone || '',
      parentEmail: s.parentEmail || '',
      address: s.address || '',
      emergencyContact: s.emergencyContact || '',
    });
    setShowAddStudent(true);
  };

  const handleDeleteStudent = (s: Student) => {
    setStore(prev => ({
      ...prev,
      students: prev.students.filter(x => !(x.id === s.id && x.tenantId === activeTenant.id)),
    }));
    persistOrReport(
      () => deleteSchoolStudent(s.id),
      () => setStatusNotice(`Removed student ${s.name}.`)
    );
  };

  const handleCreateTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = newTeacherForm.subjects
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const assignedClasses = newTeacherForm.assignedClasses
      .split(',')
      .map(c => c.trim())
      .filter(Boolean);

    if (editingTeacherId) {
      const targetId = editingTeacherId;
      const updates: Partial<Teacher> = {
        name: newTeacherForm.name.trim(),
        email: newTeacherForm.email.trim(),
        phone: newTeacherForm.phone.trim(),
        qualification: newTeacherForm.qualification.trim(),
        experienceYears: Number(newTeacherForm.experienceYears) || 1,
        subjects: subjects.length > 0 ? subjects : ['General'],
        assignedClasses,
        status: newTeacherForm.status,
      };
      setStore(prev => ({
        ...prev,
        teachers: prev.teachers.map(t => (t.id === targetId && t.tenantId === activeTenant.id ? { ...t, ...updates } : t)),
      }));
      persistOrReport(
        () => updateSchoolTeacher(targetId, updates),
        saved => {
          setStore(prev => ({
            ...prev,
            teachers: prev.teachers.map(t => (t.id === targetId ? { ...t, ...saved } : t)),
          }));
          setStatusNotice(`Updated teacher ${saved.name} in database.`);
        }
      );
      setEditingTeacherId(null);
      setNewTeacherForm({
        name: '',
        email: '',
        phone: '',
        qualification: 'M.Sc, B.Ed',
        experienceYears: 5,
        subjects: 'Mathematics, Physics',
        assignedClasses: 'Grade 10-A',
        status: 'Active',
      });
      setShowAddTeacher(false);
      return;
    }

    const tempId = `t_${Date.now()}`;
    const teacher: Teacher = {
      id: tempId,
      tenantId: activeTenant.id,
      employeeId: `${activeTenant.schoolCode}-T${Math.floor(100 + Math.random() * 900)}`,
      name: newTeacherForm.name.trim(),
      email: newTeacherForm.email.trim(),
      phone: newTeacherForm.phone.trim(),
      qualification: newTeacherForm.qualification.trim(),
      experienceYears: Number(newTeacherForm.experienceYears) || 1,
      subjects: subjects.length > 0 ? subjects : ['General'],
      assignedClasses,
      status: newTeacherForm.status,
    };
    setStore(prev => ({
      ...prev,
      teachers: [teacher, ...prev.teachers],
      tenantAuditLogs: [
        {
          id: `tal-${Date.now()}`,
          tenantId: activeTenant.id,
          userId: currentUser.id,
          userName: currentUser.name,
          role: currentUser.role,
          action: 'CREATE_TEACHER',
          details: `Added teacher ${teacher.name} (${teacher.employeeId}).`,
          timestamp: new Date().toLocaleString(),
          ipAddress: '192.168.10.21',
        },
        ...prev.tenantAuditLogs,
      ],
    }));
    persistOrReport(
      () => createSchoolTeacher(teacher),
      saved => {
        setStore(prev => ({
          ...prev,
          teachers: prev.teachers.map(t => (t.id === tempId ? { ...t, ...saved } : t)),
        }));
        setStatusNotice(`Saved teacher ${saved.name} (${saved.employeeId}).`);
      }
    );
    setNewTeacherForm({
      name: '',
      email: '',
      phone: '',
      qualification: 'M.Sc, B.Ed',
      experienceYears: 5,
      subjects: 'Mathematics, Physics',
      assignedClasses: 'Grade 10-A',
      status: 'Active',
    });
    setShowAddTeacher(false);
  };

  const openEditTeacher = (t: Teacher) => {
    setEditingTeacherId(t.id);
    setNewTeacherForm({
      name: t.name,
      email: t.email,
      phone: t.phone || '',
      qualification: t.qualification || '',
      experienceYears: t.experienceYears || 1,
      subjects: (t.subjects || []).join(', '),
      assignedClasses: (t.assignedClasses || []).join(', '),
      status: t.status || 'Active',
    });
    setShowAddTeacher(true);
  };

  const handleDeleteTeacher = (t: Teacher) => {
    setStore(prev => ({
      ...prev,
      teachers: prev.teachers.filter(x => !(x.id === t.id && x.tenantId === activeTenant.id)),
    }));
    persistOrReport(
      () => deleteSchoolTeacher(t.id),
      () => setStatusNotice(`Removed teacher ${t.name}.`)
    );
  };

  const handleDispatchSummary = (res: { notifications: NotificationItem[]; summary: { totalDispatched: number; liveDelivered: number; queuedPreview: number; failedCount?: number; failureReasons?: string[]; emailConfigured: boolean; whatsappConfigured: boolean } }) => {
    setNotifProviderStatus({
      emailConfigured: res.summary.emailConfigured,
      whatsappConfigured: res.summary.whatsappConfigured,
    });
    setStore(prev => ({
      ...prev,
      notifications: [...res.notifications, ...prev.notifications],
    }));
    const failed = res.summary.failedCount || 0;
    const reasonText = res.summary.failureReasons?.length ? ` Reason: ${res.summary.failureReasons[0]}` : '';
    if (res.summary.liveDelivered > 0) {
      setBannerError(null);
      setStatusNotice(`Sent ${res.summary.liveDelivered} live notification(s)${res.summary.queuedPreview > 0 ? ` (${res.summary.queuedPreview} pending provider keys)` : ''}${failed > 0 ? ` (${failed} failed).${reasonText}` : '.'}`);
    } else if (failed > 0) {
      setBannerError(`Live delivery failed for ${failed} notification(s).${reasonText}`);
      setStatusNotice(null);
    } else {
      setStatusNotice(`Saved ${res.summary.totalDispatched} notification(s) as Pending. Server Email/WhatsApp API keys are not set—use the Open Email / Open WhatsApp buttons below to send immediately.`);
    }
  };

  const handleScheduleVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const meetingId = `vm_${Date.now()}`;
    const assignedTeacher = scopedTeachers.find(t => t.id === newVideoForm.teacherId) ?? scopedTeachers[0];
    const meeting: VideoMeeting = {
      id: meetingId,
      tenantId: activeTenant.id,
      title: newVideoForm.title,
      subject: newVideoForm.subject,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newVideoForm.className,
      section: newVideoForm.section,
      teacherId: assignedTeacher?.id || currentUser.id,
      teacherName: assignedTeacher?.name || currentUser.name,
      scheduledStartTime: newVideoForm.scheduledStartTime,
      durationMinutes: newVideoForm.durationMinutes,
      meetingLink: `livekit://ia-${activeTenant.id.toLowerCase()}-${meetingId.toLowerCase()}`,
      status: 'scheduled',
      participantsCount: 0,
    };
    setStore(prev => ({ ...prev, videoMeetings: [meeting, ...prev.videoMeetings] }));
    const channels: Array<'Email' | 'WhatsApp'> = [];
    if (newVideoForm.notifyEmail) channels.push('Email');
    if (newVideoForm.notifyWhatsApp) channels.push('WhatsApp');
    persistOrReport(
      () => scheduleSchoolVideoMeeting(meeting),
      () => {
        if (channels.length > 0) {
          persistOrReport(
            () =>
              dispatchSchoolNotifications({
                eventType: 'class_scheduled',
                channels,
                meetingId: meeting.id,
                className: meeting.className,
                section: meeting.section,
                teacherId: meeting.teacherId,
              }),
            handleDispatchSummary
          );
        }
      }
    );
    setShowScheduleVideo(false);
    setNewVideoForm(f => ({ ...f, title: '' }));
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const channels: Array<'Email' | 'WhatsApp' | 'SMS' | 'Push'> =
      newNotifForm.channelMode === 'Both'
        ? ['Email', 'WhatsApp']
        : [newNotifForm.channelMode];
    const selectedMeeting = scopedMeetings.find(m => m.id === newNotifForm.meetingId);
    persistOrReport(
      () =>
        dispatchSchoolNotifications({
          eventType: 'manual',
          channels,
          recipientBasis: newNotifForm.recipientType,
          title: newNotifForm.title,
          message: newNotifForm.message,
          className: newNotifForm.className || selectedMeeting?.className || undefined,
          section: selectedMeeting?.section || undefined,
          meetingId: selectedMeeting?.id || undefined,
        }),
      handleDispatchSummary
    );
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
    persistOrReport(
      () => startSchoolVideoMeeting(id),
      updated => {
        const ref = updated || target;
        if (ref) {
          persistOrReport(
            () =>
              dispatchSchoolNotifications({
                eventType: 'class_started',
                channels: ['Email', 'WhatsApp'],
                meetingId: ref.id,
                className: ref.className,
                section: ref.section,
                teacherId: ref.teacherId,
              }),
            handleDispatchSummary
          );
        }
      }
    );
    if (target) setActiveVideoRoom(target);
  };

  const endVideoMeeting = (id: string, presentStudentIds: string[] = []) => {
    const recordingUrl = `https://recordings.${activeTenant.slug}.edu/${id}`;
    const meeting = scopedMeetings.find(m => m.id === id);
    const today = new Date().toISOString().split('T')[0];
    setStore(prev => ({
      ...prev,
      videoMeetings: prev.videoMeetings.map(m =>
        m.id === id && m.tenantId === activeTenant.id
          ? { ...m, status: 'ended', recordingUrl, participantsCount: presentStudentIds.length }
          : m
      ),
    }));
    persistOrReport(() => endSchoolVideoMeeting(id, recordingUrl));

    if (meeting) {
      const classStudents = scopedStudents.filter(
        s => s.className === meeting.className && (!meeting.section || s.section === meeting.section)
      );
      const roster = classStudents.length > 0 ? classStudents : scopedStudents;
      const presentSet = new Set(presentStudentIds);
      const generatedAttendance: AttendanceRecord[] = roster.map(st => ({
        id: `att_vs_${Date.now()}_${st.id}`,
        tenantId: activeTenant.id,
        studentId: st.id,
        studentName: st.name,
        classId: st.classId,
        className: st.className,
        section: st.section,
        date: today,
        status: presentSet.has(st.id) ? 'Present' : 'Absent',
        recordedBy: currentUser.name,
        method: 'Video Session',
      }));
      if (generatedAttendance.length > 0) {
        setStore(prev => ({
          ...prev,
          attendance: [
            ...generatedAttendance,
            ...prev.attendance.filter(
              a => !(a.tenantId === activeTenant.id && a.date === today && roster.some(r => r.id === a.studentId))
            ),
          ],
        }));
        generatedAttendance.forEach(rec => {
          persistOrReport(() => markSchoolAttendance(rec));
        });
      }
      persistOrReport(
        () =>
          dispatchSchoolNotifications({
            eventType: 'class_ended',
            channels: ['Email', 'WhatsApp'],
            meetingId: meeting.id,
            className: meeting.className,
            section: meeting.section,
            teacherId: meeting.teacherId,
            presentStudentIds,
          }),
        handleDispatchSummary
      );
    }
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

  const handleCreateFee = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent = scopedStudents.find(s => s.id === newFeeForm.studentId) ?? scopedStudents[0];
    if (!targetStudent) {
      setBannerError('Please add a student before creating a fee invoice.');
      return;
    }
    const amount = Number(newFeeForm.totalAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setBannerError('Fee amount must be greater than 0.');
      return;
    }
    const isPaid = newFeeForm.status === 'Paid';
    const invoice: FeeInvoice = {
      id: `fee_${Date.now()}`,
      tenantId: activeTenant.id,
      invoiceNo: `INV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      className: `${targetStudent.className}-${targetStudent.section}`,
      term: newFeeForm.term.trim(),
      dueDate: newFeeForm.dueDate,
      totalAmount: amount,
      paidAmount: isPaid ? amount : 0,
      status: newFeeForm.status,
      items: [{ description: newFeeForm.term.trim(), amount }],
      ...(isPaid ? { paymentDate: new Date().toISOString().split('T')[0] } : {}),
    };
    setStore(prev => ({ ...prev, fees: [invoice, ...prev.fees] }));
    persistOrReport(
      () => createSchoolFee(invoice),
      saved => {
        setStore(prev => ({
          ...prev,
          fees: prev.fees.map(f => (f.id === invoice.id ? { ...f, ...saved } : f)),
        }));
      }
    );
    setStatusNotice(`Created fee invoice for ${targetStudent.name}.`);
    setShowFeeModal(false);
    setNewFeeForm(f => ({ ...f, term: 'Term 2 Tuition Fee 2026-27', totalAmount: 1200, status: 'Pending' }));
  };

  const handleCreateTimetable = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = scopedTeachers.find(t => t.id === newTimetableForm.teacherId) ?? scopedTeachers[0];
    const entry: TimetableEntry = {
      id: `tt_${Date.now()}`,
      tenantId: activeTenant.id,
      classId: scopedClasses[0]?.id ?? 'c1',
      className: newTimetableForm.className.trim(),
      section: newTimetableForm.section.trim(),
      dayOfWeek: newTimetableForm.dayOfWeek,
      periodNumber: Number(newTimetableForm.periodNumber) || 1,
      startTime: newTimetableForm.startTime,
      endTime: newTimetableForm.endTime,
      subject: newTimetableForm.subject.trim(),
      teacherId: teacher?.id ?? 'unassigned',
      teacherName: teacher?.name ?? 'TBD',
      roomNumber: newTimetableForm.roomNumber.trim() || 'Room 101',
    };
    setStore(prev => ({ ...prev, timetables: [...prev.timetables, entry] }));
    persistOrReport(
      () => createSchoolTimetable(entry),
      saved => {
        setStore(prev => ({
          ...prev,
          timetables: prev.timetables.map(t => (t.id === entry.id ? { ...t, ...saved } : t)),
        }));
      }
    );
    setStatusNotice(`Added ${entry.subject} on ${entry.dayOfWeek} (${entry.startTime}–${entry.endTime}).`);
    setShowTimetableModal(false);
    setNewTimetableForm(f => ({ ...f, periodNumber: f.periodNumber + 1 }));
  };

  const handleDeleteTimetable = (id: string) => {
    setStore(prev => ({ ...prev, timetables: prev.timetables.filter(t => t.id !== id) }));
    persistOrReport(() => deleteSchoolTimetable(id));
  };

  const isSafeMediaUrl = (url: string) =>
    url.startsWith('/api/uploads/') || url.startsWith('https://') || url.startsWith('http://');

  const handleUploadMediaFiles = async (
    files: FileList | null,
    target: 'syllabus' | 'homework'
  ) => {
    if (!files || files.length === 0) return;
    setMediaUploadError(null);
    if (target === 'syllabus') setUploadingSyllabusMedia(true);
    else setUploadingHomeworkMedia(true);

    try {
      const auth = await ensureBackendAuthWithError(currentUser.email);
      if (!auth.ok) {
        setMediaUploadError(auth.error || 'Authentication failed before upload.');
        return;
      }
      setActiveTenantHeader(activeTenant.id);

      const uploaded: MediaAttachment[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadSchoolMedia(file);
        if (!res.ok || !res.data) {
          setMediaUploadError(res.error || `Failed to upload ${file.name}.`);
          continue;
        }
        uploaded.push(res.data);
      }

      if (uploaded.length > 0) {
        if (target === 'syllabus') {
          setNewSyllabusForm(prev => ({ ...prev, attachments: [...prev.attachments, ...uploaded] }));
        } else {
          setNewHomeworkForm(prev => ({ ...prev, attachments: [...prev.attachments, ...uploaded] }));
        }
      }
    } catch (err) {
      setMediaUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      if (target === 'syllabus') setUploadingSyllabusMedia(false);
      else setUploadingHomeworkMedia(false);
    }
  };

  const handleAttachToExistingCard = async (
    files: FileList | null,
    kind: 'syllabus' | 'homework',
    itemId: string
  ) => {
    if (!files || files.length === 0) return;
    setBannerError(null);
    setUploadingCardId(itemId);
    try {
      const auth = await ensureBackendAuthWithError(currentUser.email);
      if (!auth.ok) {
        setBannerError(auth.error || 'Authentication failed before upload.');
        return;
      }
      setActiveTenantHeader(activeTenant.id);
      const uploaded: MediaAttachment[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadSchoolMedia(file);
        if (!res.ok || !res.data) {
          setBannerError(res.error || `Failed to upload ${file.name}.`);
          continue;
        }
        uploaded.push(res.data);
      }
      if (uploaded.length === 0) return;

      if (kind === 'syllabus') {
        const existing = store.syllabus.find(s => s.id === itemId && s.tenantId === activeTenant.id);
        const nextAttachments = [...(existing?.attachments || []), ...uploaded];
        setStore(prev => ({
          ...prev,
          syllabus: prev.syllabus.map(s =>
            s.id === itemId && s.tenantId === activeTenant.id ? { ...s, attachments: nextAttachments } : s
          ),
        }));
        persistOrReport(() => updateSchoolSyllabus(itemId, { attachments: nextAttachments }));
      } else {
        const existing = store.homework.find(h => h.id === itemId && h.tenantId === activeTenant.id);
        const nextAttachments = [...(existing?.attachments || []), ...uploaded];
        setStore(prev => ({
          ...prev,
          homework: prev.homework.map(h =>
            h.id === itemId && h.tenantId === activeTenant.id ? { ...h, attachments: nextAttachments } : h
          ),
        }));
        persistOrReport(() => updateSchoolHomework(itemId, { attachments: nextAttachments }));
      }
      setStatusNotice(`Attached ${uploaded.length} file(s).`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to upload attachment.');
    } finally {
      setUploadingCardId(null);
    }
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
      attachments: newSyllabusForm.attachments,
    };
    setStore(prev => ({ ...prev, syllabus: [syllabusItem, ...prev.syllabus] }));
    persistOrReport(() => createSchoolSyllabus(syllabusItem));
    setNewSyllabusForm(f => ({ ...f, unitTitle: '', topics: '', attachments: [] }));
    setMediaUploadError(null);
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
      attachments: newHomeworkForm.attachments,
      submissionsCount: 0,
      totalStudents: scopedStudents.length,
    };
    setStore(prev => ({ ...prev, homework: [hw, ...prev.homework] }));
    persistOrReport(() => createSchoolHomework(hw));
    setNewHomeworkForm(f => ({ ...f, title: '', description: '', attachments: [] }));
    setMediaUploadError(null);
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
            {statusNotice && (
              <div className="mb-6 bg-emerald-950/60 border border-emerald-800 text-emerald-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3">
                <span>{statusNotice}</span>
                <button type="button" onClick={() => setStatusNotice(null)} aria-label="Dismiss notice">
                  <X className="w-4 h-4" />
                </button>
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
                        <button onClick={() => { setEditingStudentId(null); setNewStudentForm(f => ({ ...f, name: '', parentName: '', parentPhone: '', parentEmail: '', address: '', emergencyContact: '' })); setShowAddStudent(true); }} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2">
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
                              <th className="py-3 px-4 font-medium text-right">Attendance</th>
                              <th className="py-3 px-5 font-medium text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {scopedStudents.length === 0 ? (
                              <tr><td colSpan={6} className="py-8 text-center text-sm text-slate-400">No students enrolled yet in this tenant.</td></tr>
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
                                  <td className="py-3 px-4 text-xs text-slate-300">{s.parentName} · {s.parentPhone}{s.parentEmail ? ` · ${s.parentEmail}` : ''}</td>
                                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-emerald-400">{s.attendancePercentage}%</td>
                                  <td className="py-3 px-5 text-right">
                                    <div className="inline-flex items-center gap-2">
                                      <button type="button" onClick={() => openEditStudent(s)} className="p-1.5 rounded hover:bg-slate-700 text-slate-300 hover:text-white" aria-label={`Edit ${s.name}`}>
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button type="button" onClick={() => handleDeleteStudent(s)} className="p-1.5 rounded hover:bg-rose-950/60 text-slate-400 hover:text-rose-400" aria-label={`Delete ${s.name}`}>
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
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
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="text-2xl font-semibold text-white">Teachers</h2>
                        <button
                          onClick={() => { setEditingTeacherId(null); setShowAddTeacher(true); }}
                          className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Teacher</span>
                        </button>
                      </div>
                      {scopedTeachers.length === 0 ? (
                        <p className="text-sm text-slate-400">No teachers assigned to this school yet.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {scopedTeachers.map(t => (
                            <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex gap-4 justify-between">
                              <div className="flex gap-4 min-w-0">
                                <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 text-sm font-semibold text-indigo-300 flex items-center justify-center shrink-0">
                                  {getInitials(t.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">{t.name}</p>
                                  <p className="text-xs font-mono text-slate-400">{t.employeeId} · {t.status}</p>
                                  <p className="text-xs text-slate-300 mt-2">{t.qualification} · {t.experienceYears} yrs</p>
                                  <p className="text-xs text-indigo-300 mt-1 truncate">{t.email}{t.phone ? ` · ${t.phone}` : ''}</p>
                                  <p className="text-xs text-slate-400 mt-1">{t.subjects.join(', ')}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-1 shrink-0">
                                <button type="button" onClick={() => openEditTeacher(t)} className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white" aria-label={`Edit ${t.name}`}>
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => handleDeleteTeacher(t)} className="p-1.5 rounded hover:bg-rose-950/60 text-slate-400 hover:text-rose-400" aria-label={`Delete ${t.name}`}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'video' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-2xl font-semibold text-white">Live Video Classes</h2>
                          {activeTenant.status === 'Trial' && (
                            <p className="text-xs text-emerald-400 mt-1">Included during your Trial period.</p>
                          )}
                        </div>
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
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-2xl font-semibold text-white">Smart Timetable</h2>
                        <button
                          onClick={() => {
                            if (scopedTeachers[0] && !newTimetableForm.teacherId) {
                              setNewTimetableForm(f => ({ ...f, teacherId: scopedTeachers[0].id }));
                            }
                            setShowTimetableModal(true);
                          }}
                          className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Period</span>
                        </button>
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-800 text-xs text-slate-400">
                              <th className="py-3 px-5 font-medium">Day</th>
                              <th className="py-3 px-4 font-medium">Time</th>
                              <th className="py-3 px-4 font-medium">Class</th>
                              <th className="py-3 px-4 font-medium">Subject</th>
                              <th className="py-3 px-4 font-medium">Teacher</th>
                              <th className="py-3 px-4 font-medium">Room</th>
                              <th className="py-3 px-5 font-medium text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80 text-xs">
                            {scopedTimetables.map(t => (
                              <tr key={t.id}>
                                <td className="py-3 px-5 text-white font-medium">{t.dayOfWeek}</td>
                                <td className="py-3 px-4 font-mono text-slate-300">{t.startTime} – {t.endTime}</td>
                                <td className="py-3 px-4 text-slate-300">{t.className}-{t.section}</td>
                                <td className="py-3 px-4 text-indigo-300">{t.subject}</td>
                                <td className="py-3 px-4 text-slate-300">{t.teacherName}</td>
                                <td className="py-3 px-4 text-slate-400">{t.roomNumber}</td>
                                <td className="py-3 px-5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTimetable(t.id)}
                                    className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                                    title="Delete period"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {scopedTimetables.length === 0 && (
                              <tr>
                                <td colSpan={7} className="py-6 px-5 text-center text-slate-500">
                                  No timetable periods added yet. Click &ldquo;Add Period&rdquo; to schedule classes.
                                </td>
                              </tr>
                            )}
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
                              {s.attachments && s.attachments.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                                  {s.attachments.map((att, idx) => {
                                    const safeUrl = att?.url && isSafeMediaUrl(att.url) ? att.url : '';
                                    const isVideo = att.type === 'video' || att.mimeType === 'video/mp4' || /\.mp4(\?|$)/i.test(safeUrl);
                                    const isImage = att.type === 'image' || (att.mimeType?.startsWith('image/') ?? false) || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(safeUrl);
                                    if (!safeUrl || (!isVideo && !isImage)) {
                                      return (
                                        <div key={`${att.name}-${idx}`} className="bg-slate-950 border border-slate-800 rounded-md px-2.5 py-2 text-xs text-slate-300 flex items-center gap-1.5">
                                          <FileCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                          <span className="truncate">{att.name}</span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div key={`${att.url}-${idx}`} className="bg-slate-950 border border-slate-800 rounded-md overflow-hidden">
                                        {isVideo ? (
                                          <video src={safeUrl} controls preload="metadata" className="w-full h-36 object-cover bg-black" />
                                        ) : (
                                          <img src={safeUrl} alt={att.name} className="w-full h-36 object-cover" />
                                        )}
                                        <div className="px-2 py-1.5 text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                                          {isVideo ? <Film className="w-3 h-3 text-indigo-400 shrink-0" /> : <ImageIcon className="w-3 h-3 text-emerald-400 shrink-0" />}
                                          <span className="truncate">{att.name}</span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                                <label className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{uploadingCardId === s.id ? 'Uploading...' : 'Attach Image / MP4'}</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,.jpg,.jpeg,.png,.webp,.gif,.mp4"
                                    multiple
                                    disabled={uploadingCardId === s.id}
                                    onChange={e => {
                                      void handleAttachToExistingCard(e.target.files, 'syllabus', s.id);
                                      e.target.value = '';
                                    }}
                                    className="hidden"
                                  />
                                </label>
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
                              {h.attachments && h.attachments.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                                  {h.attachments.map((att, idx) => {
                                    const safeUrl = att?.url && isSafeMediaUrl(att.url) ? att.url : '';
                                    const isVideo = att.type === 'video' || att.mimeType === 'video/mp4' || /\.mp4(\?|$)/i.test(safeUrl);
                                    const isImage = att.type === 'image' || (att.mimeType?.startsWith('image/') ?? false) || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(safeUrl);
                                    if (!safeUrl || (!isVideo && !isImage)) {
                                      return (
                                        <div key={`${att.name}-${idx}`} className="bg-slate-950 border border-slate-800 rounded-md px-2.5 py-2 text-xs text-slate-300 flex items-center gap-1.5">
                                          <FileCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                          <span className="truncate">{att.name}</span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div key={`${att.url}-${idx}`} className="bg-slate-950 border border-slate-800 rounded-md overflow-hidden">
                                        {isVideo ? (
                                          <video src={safeUrl} controls preload="metadata" className="w-full h-36 object-cover bg-black" />
                                        ) : (
                                          <img src={safeUrl} alt={att.name} className="w-full h-36 object-cover" />
                                        )}
                                        <div className="px-2 py-1.5 text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                                          {isVideo ? <Film className="w-3 h-3 text-indigo-400 shrink-0" /> : <ImageIcon className="w-3 h-3 text-emerald-400 shrink-0" />}
                                          <span className="truncate">{att.name}</span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                                <p className="text-xs text-slate-400">Submissions: {h.submissionsCount} / {h.totalStudents}</p>
                                <label className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{uploadingCardId === h.id ? 'Uploading...' : 'Attach Image / MP4'}</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,.jpg,.jpeg,.png,.webp,.gif,.mp4"
                                    multiple
                                    disabled={uploadingCardId === h.id}
                                    onChange={e => {
                                      void handleAttachToExistingCard(e.target.files, 'homework', h.id);
                                      e.target.value = '';
                                    }}
                                    className="hidden"
                                  />
                                </label>
                              </div>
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
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-2xl font-semibold text-white">Fee Management</h2>
                        <button
                          onClick={() => {
                            if (scopedStudents[0] && !newFeeForm.studentId) {
                              setNewFeeForm(f => ({ ...f, studentId: scopedStudents[0].id }));
                            }
                            setShowFeeModal(true);
                          }}
                          className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Fee Invoice</span>
                        </button>
                      </div>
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
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-2xl font-semibold text-white">Notifications</h2>
                          <p className="text-xs text-slate-400 mt-1">Email & WhatsApp alerts for class schedule, start, end, and participant attendance.</p>
                        </div>
                        <button onClick={() => setShowNotificationModal(true)} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-2">
                          <Send className="w-4 h-4" />
                          <span>Send Notification</span>
                        </button>
                      </div>
                      {notifProviderStatus && (!notifProviderStatus.emailConfigured || !notifProviderStatus.whatsappConfigured) && (
                        <div className="bg-amber-950/40 border border-amber-800/60 rounded-lg px-4 py-3 text-xs text-amber-200 space-y-1">
                          <p className="font-medium">Automatic server delivery needs provider keys:</p>
                          <p className="text-amber-300/90">
                            {!notifProviderStatus.emailConfigured && 'Email: add RESEND_API_KEY and EMAIL_FROM on the server. '}
                            {!notifProviderStatus.whatsappConfigured && 'WhatsApp: add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the server.'}
                          </p>
                          <p className="text-amber-300/80">Until then, use the Open Email / Open WhatsApp links on each pending message to send directly.</p>
                        </div>
                      )}
                      <div className="bg-slate-900 border border-slate-800 rounded-lg divide-y divide-slate-800/80">
                        {scopedNotifications.length === 0 ? (
                          <p className="p-5 text-xs text-slate-400">No notifications sent yet.</p>
                        ) : (
                          scopedNotifications.map(n => {
                            const emailList = n.targetEmails?.length ? n.targetEmails : [];
                            const phoneList = n.targetPhones?.length ? n.targetPhones.map(p => p.replace(/[^0-9]/g, '')).filter(p => p.length >= 8) : [];
                            const mailtoHref = emailList.length > 0
                              ? `mailto:${encodeURIComponent(emailList[0])}?${emailList.length > 1 ? `bcc=${encodeURIComponent(emailList.slice(1).join(','))}&` : ''}subject=${encodeURIComponent(n.title)}&body=${encodeURIComponent(n.message)}`
                              : '';
                            const waHref = phoneList.length > 0
                              ? `https://wa.me/${phoneList[0]}?text=${encodeURIComponent(`${n.title}\n\n${n.message}`)}`
                              : `https://wa.me/?text=${encodeURIComponent(`${n.title}\n\n${n.message}`)}`;
                            return (
                              <div key={n.id} className="p-4 text-xs flex flex-wrap justify-between gap-4">
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-medium text-white">{n.title}</p>
                                    <span className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 text-[10px] font-medium">
                                      {n.recipientType}{n.recipientCount ? ` (${n.recipientCount})` : ''}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                                      {n.category}
                                    </span>
                                  </div>
                                  <p className="text-slate-400">{n.message}</p>
                                  {n.recipientName && (
                                    <p className="text-[11px] text-slate-500">Recipients: {n.recipientName}</p>
                                  )}
                                  {n.deliveryReason && n.status !== 'Delivered' && (
                                    <p className="text-[11px] text-amber-400/90">{n.deliveryReason}</p>
                                  )}
                                  {n.status !== 'Delivered' && (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                      {n.channel === 'Email' && mailtoHref && (
                                        <a href={mailtoHref} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 text-[11px] font-medium">
                                          Open Email App
                                        </a>
                                      )}
                                      {n.channel === 'WhatsApp' && (
                                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-900/50 hover:bg-emerald-800/60 text-emerald-300 text-[11px] font-medium">
                                          Open WhatsApp
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <p className={n.status === 'Delivered' ? 'text-emerald-400 font-medium' : n.status === 'Failed' ? 'text-rose-400 font-medium' : 'text-amber-400 font-medium'}>
                                    {n.channel} · {n.status}
                                  </p>
                                  <p className="font-mono text-slate-500 mt-1">{n.sentAt}</p>
                                </div>
                              </div>
                            );
                          })
                        )}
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
            <h3 className="text-lg font-semibold text-white">{editingStudentId ? 'Edit Student' : 'Admit Student'} — {activeTenant.name}</h3>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-sm">
              <input required placeholder="Student full name" value={newStudentForm.name} onChange={e => setNewStudentForm({ ...newStudentForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Class" value={newStudentForm.className} onChange={e => setNewStudentForm({ ...newStudentForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Section" value={newStudentForm.section} onChange={e => setNewStudentForm({ ...newStudentForm, section: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Parent name" value={newStudentForm.parentName} onChange={e => setNewStudentForm({ ...newStudentForm, parentName: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Parent WhatsApp / phone" value={newStudentForm.parentPhone} onChange={e => setNewStudentForm({ ...newStudentForm, parentPhone: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <input type="email" placeholder="Parent / student email (for class notifications)" value={newStudentForm.parentEmail} onChange={e => setNewStudentForm({ ...newStudentForm, parentEmail: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowAddStudent(false); setEditingStudentId(null); }} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">{editingStudentId ? 'Update Student' : 'Complete Admission'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Teacher Modal */}
      {showAddTeacher && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">{editingTeacherId ? 'Edit Teacher' : 'Add Teacher'} — {activeTenant.name}</h3>
            <form onSubmit={handleCreateTeacher} className="space-y-3 text-sm">
              <input required placeholder="Teacher full name" value={newTeacherForm.name} onChange={e => setNewTeacherForm({ ...newTeacherForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input required type="email" placeholder="Email address" value={newTeacherForm.email} onChange={e => setNewTeacherForm({ ...newTeacherForm, email: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="WhatsApp / phone (+1...)" value={newTeacherForm.phone} onChange={e => setNewTeacherForm({ ...newTeacherForm, phone: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Qualification (e.g. M.Sc, B.Ed)" value={newTeacherForm.qualification} onChange={e => setNewTeacherForm({ ...newTeacherForm, qualification: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input type="number" min={0} placeholder="Experience (years)" value={newTeacherForm.experienceYears} onChange={e => setNewTeacherForm({ ...newTeacherForm, experienceYears: Number(e.target.value) })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Subjects (comma-separated)" value={newTeacherForm.subjects} onChange={e => setNewTeacherForm({ ...newTeacherForm, subjects: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Assigned classes (e.g. Grade 10-A)" value={newTeacherForm.assignedClasses} onChange={e => setNewTeacherForm({ ...newTeacherForm, assignedClasses: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <select value={newTeacherForm.status} onChange={e => setNewTeacherForm({ ...newTeacherForm, status: e.target.value as Teacher['status'] })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Substitute">Substitute</option>
              </select>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowAddTeacher(false); setEditingTeacherId(null); }} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">{editingTeacherId ? 'Update Teacher' : 'Save Teacher'}</button>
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
              <div className="grid grid-cols-3 gap-3">
                <input placeholder="Subject" value={newVideoForm.subject} onChange={e => setNewVideoForm({ ...newVideoForm, subject: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Class" value={newVideoForm.className} onChange={e => setNewVideoForm({ ...newVideoForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input placeholder="Section" value={newVideoForm.section} onChange={e => setNewVideoForm({ ...newVideoForm, section: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <select
                value={newVideoForm.teacherId || scopedTeachers[0]?.id || ''}
                onChange={e => setNewVideoForm({ ...newVideoForm, teacherId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              >
                {scopedTeachers.length === 0 ? (
                  <option value="">{currentUser.name} (Current User)</option>
                ) : (
                  scopedTeachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.subjects.join(', ')})</option>
                  ))
                )}
              </select>
              <div className="flex flex-wrap gap-4 text-xs text-slate-300 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newVideoForm.notifyEmail} onChange={e => setNewVideoForm({ ...newVideoForm, notifyEmail: e.target.checked })} className="accent-indigo-500" />
                  <span>Auto-send Email to teacher & students</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newVideoForm.notifyWhatsApp} onChange={e => setNewVideoForm({ ...newVideoForm, notifyWhatsApp: e.target.checked })} className="accent-emerald-500" />
                  <span>Auto-send WhatsApp alert</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowScheduleVideo(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Schedule & Notify</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification Broadcast Modal */}
      {showNotificationModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Send Email / WhatsApp Notification</h3>
            <form onSubmit={handleSendNotification} className="space-y-3 text-sm">
              <input required placeholder="Subject / title" value={newNotifForm.title} onChange={e => setNewNotifForm({ ...newNotifForm, title: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <textarea required rows={3} placeholder="Message body" value={newNotifForm.message} onChange={e => setNewNotifForm({ ...newNotifForm, message: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-3">
                <select value={newNotifForm.channelMode} onChange={e => setNewNotifForm({ ...newNotifForm, channelMode: e.target.value as 'WhatsApp' | 'Email' | 'Both' | 'SMS' })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="Both">Email + WhatsApp</option>
                  <option value="WhatsApp">WhatsApp Only</option>
                  <option value="Email">Email Only</option>
                  <option value="SMS">SMS</option>
                </select>
                <select value={newNotifForm.recipientType} onChange={e => setNewNotifForm({ ...newNotifForm, recipientType: e.target.value as NotificationItem['recipientType'] })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="All">All (Teachers & Parents)</option>
                  <option value="Teacher">Teachers Only</option>
                  <option value="Parent">Parents / Students</option>
                  <option value="Class">Specific Class</option>
                  <option value="Participants">Joined Participants</option>
                  <option value="Absent">Absent Students</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Class filter (optional, e.g. Grade 10)" value={newNotifForm.className} onChange={e => setNewNotifForm({ ...newNotifForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <select value={newNotifForm.meetingId} onChange={e => setNewNotifForm({ ...newNotifForm, meetingId: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="">Any video class</option>
                  {scopedMeetings.map(m => (
                    <option key={m.id} value={m.id}>{m.title} ({m.className}-{m.section})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowNotificationModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Dispatch</button>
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
              <div className="space-y-2">
                <label className="flex items-center justify-center gap-2 w-full bg-slate-950 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg px-3 py-2.5 text-xs text-slate-300 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-indigo-400" />
                  <span>{uploadingSyllabusMedia ? 'Uploading media...' : 'Upload Images or MP4 Videos (max 5MB img / 25MB mp4)'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,.jpg,.jpeg,.png,.webp,.gif,.mp4"
                    multiple
                    disabled={uploadingSyllabusMedia}
                    onChange={e => {
                      void handleUploadMediaFiles(e.target.files, 'syllabus');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
                {mediaUploadError && <p className="text-xs text-rose-400">{mediaUploadError}</p>}
                {newSyllabusForm.attachments.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {newSyllabusForm.attachments.map((att, idx) => (
                      <div key={`${att.url}-${idx}`} className="relative bg-slate-950 border border-slate-800 rounded-md overflow-hidden">
                        {isSafeMediaUrl(att.url) && (
                          att.type === 'video' ? (
                            <video src={att.url} controls preload="metadata" className="w-full h-24 object-cover bg-black" />
                          ) : (
                            <img src={att.url} alt={att.name} className="w-full h-24 object-cover" />
                          )
                        )}
                        <div className="flex items-center justify-between gap-1.5 px-2 py-1 text-[11px] text-slate-300">
                          <span className="truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setNewSyllabusForm(prev => ({
                                ...prev,
                                attachments: prev.attachments.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-slate-500 hover:text-rose-400 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setMediaUploadError(null); setShowSyllabusModal(false); }} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" disabled={uploadingSyllabusMedia} className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg disabled:opacity-50">Save Syllabus</button>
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
              <div className="space-y-2">
                <label className="flex items-center justify-center gap-2 w-full bg-slate-950 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg px-3 py-2.5 text-xs text-slate-300 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-indigo-400" />
                  <span>{uploadingHomeworkMedia ? 'Uploading media...' : 'Upload Images or MP4 Videos (max 5MB img / 25MB mp4)'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,.jpg,.jpeg,.png,.webp,.gif,.mp4"
                    multiple
                    disabled={uploadingHomeworkMedia}
                    onChange={e => {
                      void handleUploadMediaFiles(e.target.files, 'homework');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
                {mediaUploadError && <p className="text-xs text-rose-400">{mediaUploadError}</p>}
                {newHomeworkForm.attachments.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {newHomeworkForm.attachments.map((att, idx) => (
                      <div key={`${att.url}-${idx}`} className="relative bg-slate-950 border border-slate-800 rounded-md overflow-hidden">
                        {isSafeMediaUrl(att.url) && (
                          att.type === 'video' ? (
                            <video src={att.url} controls preload="metadata" className="w-full h-24 object-cover bg-black" />
                          ) : (
                            <img src={att.url} alt={att.name} className="w-full h-24 object-cover" />
                          )
                        )}
                        <div className="flex items-center justify-between gap-1.5 px-2 py-1 text-[11px] text-slate-300">
                          <span className="truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setNewHomeworkForm(prev => ({
                                ...prev,
                                attachments: prev.attachments.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-slate-500 hover:text-rose-400 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setMediaUploadError(null); setShowHomeworkModal(false); }} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" disabled={uploadingHomeworkMedia} className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg disabled:opacity-50">Publish Homework</button>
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

      {/* Add Timetable Entry Modal */}
      {showTimetableModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">Add Timetable Period</h3>
            <form onSubmit={handleCreateTimetable} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Day</label>
                  <select
                    value={newTimetableForm.dayOfWeek}
                    onChange={e => setNewTimetableForm({ ...newTimetableForm, dayOfWeek: e.target.value as TimetableEntry['dayOfWeek'] })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const).map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Period #</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={newTimetableForm.periodNumber}
                    onChange={e => setNewTimetableForm({ ...newTimetableForm, periodNumber: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={newTimetableForm.startTime}
                    onChange={e => setNewTimetableForm({ ...newTimetableForm, startTime: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={newTimetableForm.endTime}
                    onChange={e => setNewTimetableForm({ ...newTimetableForm, endTime: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input required placeholder="Class" value={newTimetableForm.className} onChange={e => setNewTimetableForm({ ...newTimetableForm, className: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Section" value={newTimetableForm.section} onChange={e => setNewTimetableForm({ ...newTimetableForm, section: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <input required placeholder="Room" value={newTimetableForm.roomNumber} onChange={e => setNewTimetableForm({ ...newTimetableForm, roomNumber: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <input required placeholder="Subject" value={newTimetableForm.subject} onChange={e => setNewTimetableForm({ ...newTimetableForm, subject: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div>
                <label className="block text-xs text-slate-400 mb-1">Teacher</label>
                <select
                  value={newTimetableForm.teacherId || scopedTeachers[0]?.id || ''}
                  onChange={e => setNewTimetableForm({ ...newTimetableForm, teacherId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {scopedTeachers.length === 0 && <option value="">TBD</option>}
                  {scopedTeachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowTimetableModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Save Period</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Fee Invoice Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-white">Add Fee Invoice</h3>
            <form onSubmit={handleCreateFee} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Student</label>
                <select
                  required
                  value={newFeeForm.studentId || scopedStudents[0]?.id || ''}
                  onChange={e => setNewFeeForm({ ...newFeeForm, studentId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {scopedStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.className}-{s.section})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Term / Description</label>
                <input
                  required
                  placeholder="e.g. Term 2 Tuition Fee 2026-27"
                  value={newFeeForm.term}
                  onChange={e => setNewFeeForm({ ...newFeeForm, term: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={newFeeForm.totalAmount}
                    onChange={e => setNewFeeForm({ ...newFeeForm, totalAmount: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newFeeForm.dueDate}
                    onChange={e => setNewFeeForm({ ...newFeeForm, dueDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Initial Status</label>
                <select
                  value={newFeeForm.status}
                  onChange={e => setNewFeeForm({ ...newFeeForm, status: e.target.value as FeeInvoice['status'] })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowFeeModal(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
