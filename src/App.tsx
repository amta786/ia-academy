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
  Homework,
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
  examResults: ExamResult[];
  fees: FeeInvoice[];
  notifications: NotificationItem[];
}

const loadInitialState = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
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

  // Persist every change locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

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

  const openSchoolWorkspace = (tenantId: string) => {
    setActiveTenantId(tenantId);
    setMode('school');
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
    setBannerError(null);
  };

  const returnToPlatform = () => {
    if (!isSuperAdmin) return;
    setMode('platform');
    setActiveTab('platform_dashboard');
    setMobileMenuOpen(false);
    setBannerError(null);
  };

  const handleAuthenticated = (user: User, tenantId?: string) => {
    setCurrentUser(user);
    setBannerError(null);
    if (user.role === 'super_admin') {
      if (tenantId) {
        setActiveTenantId(tenantId);
        setMode('school');
        setActiveTab('dashboard');
      } else {
        setMode('platform');
        setActiveTab('platform_dashboard');
      }
    } else if (user.tenantId) {
      setActiveTenantId(user.tenantId);
      setMode('school');
      setActiveTab('dashboard');
    }
  };

  // ========================
  // PLATFORM MUTATIONS
  // ========================
  const handleCreateTenant = (payload: any) => {
    const nextNum = store.tenants.length + 1;
    const tenantId = `TEN-2026-${String(nextNum).padStart(4, '0')}`;
    const slug = slugify(payload.name);
    const schoolCode =
      (payload.schoolCode?.trim() ||
        payload.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() ||
        'SCH') +
      '-' +
      String(nextNum).padStart(3, '0');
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
  };

  const handleUpdatePlan = (planId: string, updates: Partial<SubscriptionPlan>) => {
    setStore(prev => ({
      ...prev,
      plans: prev.plans.map(p => (p.id === planId ? { ...p, ...updates } : p)),
    }));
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
      id: `sinv-${Date.now()}`,
      invoiceNo: `SUB-2026-${Math.floor(200 + Math.random() * 799)}`,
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
              studentCapacity: plan.studentLimit > 0 ? plan.studentLimit : t.studentCapacity,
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
  };

  const handleMarkInvoicePaid = (invoiceId: string, method: string) => {
    const inv = store.invoices.find(i => i.id === invoiceId);
    if (!inv) return;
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
              transactionRef: `PAY-${Math.floor(10000000 + Math.random() * 90000000)}`,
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
    setNewStudentForm(f => ({ ...f, name: '', parentName: '', parentPhone: '', address: '', emergencyContact: '' }));
    setShowAddStudent(false);
  };

  const handleScheduleVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const meeting: VideoMeeting = {
      id: `vm_${Date.now()}`,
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
      meetingLink: `https://meet.${activeTenant.slug}.edu/${Math.random().toString(36).slice(2, 8)}`,
      status: 'scheduled',
      participantsCount: 0,
    };
    setStore(prev => ({ ...prev, videoMeetings: [meeting, ...prev.videoMeetings] }));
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
    if (target) setActiveVideoRoom(target);
  };

  const endVideoMeeting = (id: string) => {
    setStore(prev => ({
      ...prev,
      videoMeetings: prev.videoMeetings.map(m =>
        m.id === id && m.tenantId === activeTenant.id
          ? { ...m, status: 'ended', recordingUrl: `https://recordings.${activeTenant.slug}.edu/${id}` }
          : m
      ),
    }));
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
    { id: 'homework', label: 'Homework', icon: BookOpen, moduleKey: 'homework' },
    { id: 'examinations', label: 'Examinations', icon: FileCheck, moduleKey: 'examinations' },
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
              <div className="mb-6 bg-rose-950/60 border border-rose-800 text-rose-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
                <span>{bannerError}</span>
                <button onClick={() => setBannerError(null)}><X className="w-4 h-4" /></button>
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
                            <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                              <span className="text-xs font-mono text-slate-500">{m.participantsCount} participants</span>
                              {m.status === 'live' ? (
                                <button onClick={() => setActiveVideoRoom(m)} className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md">Join</button>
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
                      <h2 className="text-2xl font-semibold text-white">Attendance Monitoring</h2>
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
                                <td className="py-3 px-5 font-medium text-emerald-400">{a.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'homework' && (
                    <div className="space-y-5">
                      <h2 className="text-2xl font-semibold text-white">Homework & Assignments</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {scopedHomework.map(h => (
                          <div key={h.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-2">
                            <p className="text-xs text-slate-400">{h.subject} · Due {h.dueDate}</p>
                            <h3 className="font-semibold text-white">{h.title}</h3>
                            <p className="text-xs text-slate-300">{h.description}</p>
                            <p className="text-xs text-slate-400 pt-2">Submissions: {h.submissionsCount} / {h.totalStudents}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'examinations' && (
                    <div className="space-y-5">
                      <h2 className="text-2xl font-semibold text-white">Examinations & Report Cards</h2>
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
        <div className="fixed inset-0 bg-slate-950/95 z-50 flex flex-col">
          <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold text-white">{activeVideoRoom.title}</h3>
              <p className="text-xs text-slate-400">{activeTenant.name} · {activeVideoRoom.subject} · {activeVideoRoom.teacherName}</p>
            </div>
            <button onClick={() => endVideoMeeting(activeVideoRoom.id)} className="px-4 py-2 bg-rose-600 text-white text-xs font-medium rounded-lg hover:bg-rose-500">
              End & Save Attendance
            </button>
          </div>
          <div className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-lg flex flex-col items-center justify-center p-8 text-center">
              <Video className="w-12 h-12 text-indigo-400 mb-3" />
              <p className="text-sm font-medium text-white">Live classroom connected</p>
              <p className="text-xs font-mono text-slate-400 mt-1">{activeVideoRoom.meetingLink}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2 overflow-y-auto">
              <h4 className="text-sm font-semibold text-white mb-2">Participants ({scopedStudents.length})</h4>
              {scopedStudents.map(st => (
                <div key={st.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-800">
                  <span className="text-slate-200">{st.name}</span>
                  <span className="text-emerald-400">Present</span>
                </div>
              ))}
            </div>
          </div>
        </div>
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
    </div>
  );
}
