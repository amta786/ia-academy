export type UserRole = 
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'accountant'
  | 'librarian'
  | 'transport_manager'
  | 'reception';

export type TenantStatus =
  | 'Pending'
  | 'Trial'
  | 'Active'
  | 'Suspended'
  | 'Expired'
  | 'Deactivated';

export type SubscriptionPlanCode = 'BASIC' | 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';

export type PlatformPermissionKey =
  | 'manage_schools'
  | 'manage_subscriptions'
  | 'view_billing'
  | 'manage_platform_users'
  | 'view_platform_reports'
  | 'configure_platform_settings';

export type SchoolModuleKey =
  | 'students'
  | 'teachers'
  | 'attendance'
  | 'examinations'
  | 'basic_reports'
  | 'fees'
  | 'parent_portal'
  | 'whatsapp_notifications'
  | 'video_classes'
  | 'timetable'
  | 'homework'
  | 'transport'
  | 'library'
  | 'advanced_analytics'
  | 'document_management'
  | 'advanced_permissions'
  | 'custom_integrations';

export interface SubscriptionPlan {
  id: string;
  code: SubscriptionPlanCode;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  studentLimit: number; // -1 for custom/unlimited
  modules: SchoolModuleKey[];
  prioritySupport: boolean;
  isActive: boolean;
}

export interface Tenant {
  id: string; // e.g., TEN-2026-0001
  schoolCode: string; // e.g., IAA-001
  slug: string; // e.g., ia-academy
  name: string;
  logo?: string;
  registrationNumber: string;
  schoolType: 'Private' | 'Public' | 'International' | 'Trust / Foundation' | 'Coaching';
  schoolBoard: 'CBSE' | 'ICSE' | 'IB' | 'Cambridge' | 'State Board' | 'Common Core';
  address: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  email: string;
  contactNumber: string;
  principalName: string;
  website: string;
  academicYear: string;
  studentCapacity: number;
  planId: string;
  planCode: SubscriptionPlanCode;
  subscriptionStartDate: string;
  subscriptionExpiryDate: string;
  status: TenantStatus;
  enabledModules: SchoolModuleKey[];
  dashboardUrl: string;
  createdAt: string;
  totalTeachersCount?: number;
  totalAdminsCount?: number;
}

export interface TenantDomain {
  id: string;
  tenantId: string;
  domain: string;
  isPrimary: boolean;
  verified: boolean;
  sslStatus: 'Active' | 'Pending' | 'Failed';
}

export interface TenantAdmin {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone: string;
  status: 'Active' | 'Invited' | 'Disabled';
  lastLoginAt?: string;
  createdAt: string;
}

export interface TenantInvitation {
  id: string;
  tenantId: string;
  schoolName: string;
  email: string;
  role: UserRole;
  token: string;
  expiresAt: string;
  status: 'Pending' | 'Accepted' | 'Expired' | 'Revoked';
  createdAt: string;
}

export interface TenantSubscription {
  id: string;
  tenantId: string;
  planId: string;
  planCode: SubscriptionPlanCode;
  billingCycle: 'Monthly' | 'Annual';
  startDate: string;
  expiryDate: string;
  baseAmount: number;
  discountPercent: number;
  netAmount: number;
  status: 'Active' | 'Trial' | 'Expired' | 'Cancelled';
  autoRenew: boolean;
}

export interface SubscriptionInvoice {
  id: string;
  invoiceNo: string;
  tenantId: string;
  tenantName: string;
  subscriptionId: string;
  planCode: SubscriptionPlanCode;
  billingPeriod: string;
  amount: number;
  discountAmount: number;
  totalDue: number;
  paidAmount: number;
  dueDate: string;
  paidAt?: string;
  paymentMethod?: string;
  transactionRef?: string;
  status: 'Paid' | 'Pending' | 'Overdue';
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  roleName: 'Primary Super Admin' | 'Platform Operations' | 'Billing Admin' | 'Support Auditor';
  permissions: PlatformPermissionKey[];
  status: 'Active' | 'Disabled';
  lastLoginAt?: string;
  createdAt: string;
}

export interface PlatformAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetTenantId?: string;
  targetName: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

export interface TenantAuditLog {
  id: string;
  tenantId: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

export interface User {
  id: string;
  tenantId?: string; // undefined only for platform-level super_admin
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  schoolId: string;
  status: 'active' | 'inactive';
}

export interface Student {
  id: string;
  tenantId: string;
  admissionNo: string;
  name: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  classId: string;
  className: string;
  section: string;
  rollNo: number;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  address: string;
  emergencyContact: string;
  admissionDate: string;
  avatar?: string;
  documents: { id: string; name: string; type: string; url: string }[];
  attendancePercentage: number;
}

export interface Teacher {
  id: string;
  tenantId: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  experienceYears: number;
  subjects: string[];
  assignedClasses: string[];
  avatar?: string;
  status: 'Active' | 'On Leave' | 'Substitute';
}

export interface ClassRoom {
  id: string;
  tenantId: string;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId: string;
  classTeacherName: string;
  roomNumber: string;
  capacity: number;
  studentCount: number;
}

export interface TimetableEntry {
  id: string;
  tenantId: string;
  classId: string;
  className: string;
  section: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  roomNumber: string;
}

export interface VideoMeeting {
  id: string;
  tenantId: string;
  title: string;
  subject: string;
  classId: string;
  className: string;
  section: string;
  teacherId: string;
  teacherName: string;
  scheduledStartTime: string;
  durationMinutes: number;
  meetingLink: string;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  participantsCount: number;
  recordingUrl?: string;
  actualDurationMinutes?: number;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Leave Approved';

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  section: string;
  date: string;
  status: AttendanceStatus;
  recordedBy: string;
  method: 'Manual' | 'QR Code' | 'Video Session' | 'Biometric';
  remarks?: string;
}

export interface MediaAttachment {
  name: string;
  url: string;
  type?: 'image' | 'video' | 'file';
  mimeType?: string;
}

export interface Homework {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  section: string;
  teacherId: string;
  teacherName: string;
  assignedDate: string;
  dueDate: string;
  attachments: MediaAttachment[];
  submissionsCount: number;
  totalStudents: number;
}

export interface ClassSyllabus {
  id: string;
  tenantId: string;
  className: string;
  section: string;
  subject: string;
  unitTitle: string;
  topics: string;
  teacherName: string;
  completionPercentage: number;
  status: 'Planned' | 'In Progress' | 'Completed';
  targetDate: string;
  attachments?: MediaAttachment[];
}

export interface Examination {
  id: string;
  tenantId: string;
  title: string;
  term: 'Mid Term' | 'Final Term' | 'Unit Test 1' | 'Unit Test 2';
  classId: string;
  className: string;
  startDate: string;
  endDate: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed';
}

export interface ExamResult {
  id: string;
  tenantId: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  className: string;
  subjects: { subject: string; maxMarks: number; obtainedMarks: number; grade: string }[];
  totalMax: number;
  totalObtained: number;
  percentage: number;
  finalGrade: string;
  remarks: string;
}

export interface FeeInvoice {
  id: string;
  tenantId: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  className: string;
  term: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: 'Paid' | 'Partial' | 'Overdue' | 'Pending';
  items: { description: string; amount: number }[];
  paymentDate?: string;
  transactionRef?: string;
}

export interface NotificationItem {
  id: string;
  tenantId: string;
  title: string;
  message: string;
  recipientType: 'All' | 'Class' | 'Student' | 'Teacher' | 'Parent' | 'Participants' | 'Absent';
  recipientId?: string;
  recipientName?: string;
  recipientCount?: number;
  deliveryMode?: 'Live' | 'Queued';
  channel: 'WhatsApp' | 'SMS' | 'Email' | 'Push' | 'In-App';
  status: 'Sent' | 'Delivered' | 'Failed' | 'Pending';
  sentAt: string;
  category: 'Absence' | 'VideoClass' | 'Timetable' | 'Homework' | 'Exam' | 'Fee' | 'General' | 'Emergency';
  deliveryReason?: string;
  targetEmails?: string[];
  targetPhones?: string[];
}

export interface AuditLog {
  id: string;
  tenantId?: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

export interface AuthSession {
  token: string;
  user: User;
  platformUser?: PlatformUser;
  activeTenantId?: string; // Derived from session, never from untrusted client body
  isPlatformSuperAdmin: boolean;
  expiresAt: string;
}
