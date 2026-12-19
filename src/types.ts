export type UserRole = 
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'accountant'
  | 'reception';

export interface User {
  id: string;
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
  address: string;
  emergencyContact: string;
  admissionDate: string;
  avatar: string;
  documents: { id: string; name: string; type: string; url: string }[];
  attendancePercentage: number;
}

export interface Teacher {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  experienceYears: number;
  subjects: string[];
  assignedClasses: string[];
  avatar: string;
  status: 'Active' | 'On Leave' | 'Substitute';
}

export interface ClassRoom {
  id: string;
  name: string; // e.g., "Grade 10"
  section: string; // e.g., "A"
  academicYear: string;
  classTeacherId: string;
  classTeacherName: string;
  roomNumber: string;
  capacity: number;
  studentCount: number;
}

export interface TimetableEntry {
  id: string;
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

export interface Homework {
  id: string;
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
  attachments: { name: string; url: string }[];
  submissionsCount: number;
  totalStudents: number;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  studentName: string;
  submittedAt: string;
  status: 'Submitted' | 'Graded' | 'Pending';
  grade?: string;
  feedback?: string;
  fileUrl?: string;
}

export interface Examination {
  id: string;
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
  title: string;
  message: string;
  recipientType: 'All' | 'Class' | 'Student' | 'Teacher' | 'Parent';
  recipientId?: string;
  recipientName?: string;
  channel: 'WhatsApp' | 'SMS' | 'Email' | 'Push' | 'In-App';
  status: 'Sent' | 'Delivered' | 'Failed' | 'Pending';
  sentAt: string;
  category: 'Absence' | 'VideoClass' | 'Timetable' | 'Homework' | 'Exam' | 'Fee' | 'General' | 'Emergency';
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}
