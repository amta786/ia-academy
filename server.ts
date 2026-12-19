import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// In-Memory Database State
const db = {
  users: [
    { id: 'u1', name: 'Dr. Arthur Pendelton', email: 'superadmin@edusphere.edu', role: 'super_admin', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', phone: '+1 (555) 019-2831', status: 'active' },
    { id: 'u2', name: 'Eleanor Vance', email: 'admin@edusphere.edu', role: 'school_admin', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', phone: '+1 (555) 014-9283', status: 'active' },
    { id: 'u3', name: 'Marcus Sterling', email: 'principal@edusphere.edu', role: 'principal', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', phone: '+1 (555) 012-3849', status: 'active' },
    { id: 'u4', name: 'Prof. Robert Frost', email: 'teacher@edusphere.edu', role: 'teacher', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', phone: '+1 (555) 018-4920', status: 'active' },
    { id: 'u5', name: 'Emma Watson (Student)', email: 'student@edusphere.edu', role: 'student', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', phone: '+1 (555) 017-3829', status: 'active' },
    { id: 'u6', name: 'David Watson (Parent)', email: 'parent@edusphere.edu', role: 'parent', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', phone: '+1 (555) 016-5920', status: 'active' },
    { id: 'u7', name: 'Sarah Jenkins', email: 'accountant@edusphere.edu', role: 'accountant', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', phone: '+1 (555) 015-8493', status: 'active' },
    { id: 'u8', name: 'Claire Redfield', email: 'reception@edusphere.edu', role: 'reception', schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', phone: '+1 (555) 013-4928', status: 'active' }
  ],
  students: [
    {
      id: 's1',
      admissionNo: 'ADM-2026-001',
      name: 'Emma Watson',
      gender: 'Female',
      dob: '2010-05-14',
      classId: 'c1',
      className: 'Grade 10',
      section: 'A',
      rollNo: 12,
      parentId: 'u6',
      parentName: 'David Watson',
      parentPhone: '+1 (555) 016-5920',
      address: '742 Evergreen Terrace, Springfield',
      emergencyContact: '+1 (555) 019-9999',
      admissionDate: '2022-04-01',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      documents: [
        { id: 'd1', name: 'Birth Certificate.pdf', type: 'PDF', url: '#' },
        { id: 'd2', name: 'Previous Report Card.pdf', type: 'PDF', url: '#' }
      ],
      attendancePercentage: 94.5
    },
    {
      id: 's2',
      admissionNo: 'ADM-2026-002',
      name: 'Liam Smith',
      gender: 'Male',
      dob: '2010-08-22',
      classId: 'c1',
      className: 'Grade 10',
      section: 'A',
      rollNo: 15,
      parentId: 'u6',
      parentName: 'John Smith',
      parentPhone: '+1 (555) 014-1122',
      address: '123 Maple Street, Springfield',
      emergencyContact: '+1 (555) 014-3344',
      admissionDate: '2022-04-01',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      documents: [
        { id: 'd3', name: 'Transfer Certificate.pdf', type: 'PDF', url: '#' }
      ],
      attendancePercentage: 88.0
    },
    {
      id: 's3',
      admissionNo: 'ADM-2026-003',
      name: 'Sophia Chen',
      gender: 'Female',
      dob: '2011-01-19',
      classId: 'c2',
      className: 'Grade 9',
      section: 'B',
      rollNo: 4,
      parentId: 'u6',
      parentName: 'Mei Chen',
      parentPhone: '+1 (555) 013-5566',
      address: '456 Oak Avenue, Springfield',
      emergencyContact: '+1 (555) 013-7788',
      admissionDate: '2023-04-01',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      documents: [
        { id: 'd4', name: 'ID Proof.pdf', type: 'PDF', url: '#' }
      ],
      attendancePercentage: 96.2
    }
  ],
  teachers: [
    {
      id: 't1',
      employeeId: 'TCH-101',
      name: 'Prof. Robert Frost',
      email: 'teacher@edusphere.edu',
      phone: '+1 (555) 018-4920',
      qualification: 'M.Sc. Mathematics, Ph.D. Physics',
      experienceYears: 12,
      subjects: ['Advanced Mathematics', 'Physics'],
      assignedClasses: ['Grade 10-A', 'Grade 10-B', 'Grade 9-A'],
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      status: 'Active'
    },
    {
      id: 't2',
      employeeId: 'TCH-102',
      name: 'Dr. Elizabeth Warren',
      email: 'elizabeth.warren@edusphere.edu',
      phone: '+1 (555) 019-8877',
      qualification: 'M.A. English Literature',
      experienceYears: 8,
      subjects: ['English Literature', 'Creative Writing'],
      assignedClasses: ['Grade 10-A', 'Grade 9-B'],
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      status: 'Active'
    }
  ],
  classes: [
    { id: 'c1', name: 'Grade 10', section: 'A', academicYear: '2026-2027', classTeacherId: 't1', classTeacherName: 'Prof. Robert Frost', roomNumber: 'Room 302', capacity: 35, studentCount: 30 },
    { id: 'c2', name: 'Grade 9', section: 'B', academicYear: '2026-2027', classTeacherId: 't2', classTeacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 204', capacity: 35, studentCount: 28 },
    { id: 'c3', name: 'Grade 11', section: 'A', academicYear: '2026-2027', classTeacherId: 't1', classTeacherName: 'Prof. Robert Frost', roomNumber: 'Room 401', capacity: 30, studentCount: 25 }
  ],
  timetables: [
    { id: 'tt1', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday', periodNumber: 1, startTime: '08:30 AM', endTime: '09:20 AM', subject: 'Advanced Mathematics', teacherId: 't1', teacherName: 'Prof. Robert Frost', roomNumber: 'Room 302' },
    { id: 'tt2', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday', periodNumber: 2, startTime: '09:25 AM', endTime: '10:15 AM', subject: 'English Literature', teacherId: 't2', teacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 302' },
    { id: 'tt3', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday', periodNumber: 3, startTime: '10:30 AM', endTime: '11:20 AM', subject: 'Physics', teacherId: 't1', teacherName: 'Prof. Robert Frost', roomNumber: 'Lab 2' },
    { id: 'tt4', classId: 'c2', className: 'Grade 9', section: 'B', dayOfWeek: 'Monday', periodNumber: 1, startTime: '08:30 AM', endTime: '09:20 AM', subject: 'English Literature', teacherId: 't2', teacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 204' }
  ],
  videoMeetings: [
    {
      id: 'vm1',
      title: 'Advanced Calculus & Functions Live Class',
      subject: 'Advanced Mathematics',
      classId: 'c1',
      className: 'Grade 10',
      section: 'A',
      teacherId: 't1',
      teacherName: 'Prof. Robert Frost',
      scheduledStartTime: '2026-12-18T09:00:00Z',
      durationMinutes: 45,
      meetingLink: 'https://meet.edusphere.edu/math-10a-live',
      status: 'live',
      participantsCount: 28,
      recordingUrl: '#'
    },
    {
      id: 'vm2',
      title: 'Shakespearean Drama & Poetry Analysis',
      subject: 'English Literature',
      classId: 'c1',
      className: 'Grade 10',
      section: 'A',
      teacherId: 't2',
      teacherName: 'Dr. Elizabeth Warren',
      scheduledStartTime: '2026-12-18T11:00:00Z',
      durationMinutes: 50,
      meetingLink: 'https://meet.edusphere.edu/eng-10a-live',
      status: 'scheduled',
      participantsCount: 0
    }
  ],
  attendance: [
    { id: 'att1', studentId: 's1', studentName: 'Emma Watson', classId: 'c1', className: 'Grade 10', section: 'A', date: '2026-12-18', status: 'Present', recordedBy: 'Prof. Robert Frost', method: 'Video Session' },
    { id: 'att2', studentId: 's2', studentName: 'Liam Smith', classId: 'c1', className: 'Grade 10', section: 'A', date: '2026-12-18', status: 'Late', recordedBy: 'Prof. Robert Frost', method: 'QR Code', remarks: 'Arrived 10 mins late due to transport' },
    { id: 'att3', studentId: 's3', studentName: 'Sophia Chen', classId: 'c2', className: 'Grade 9', section: 'B', date: '2026-12-18', status: 'Present', recordedBy: 'Dr. Elizabeth Warren', method: 'Manual' }
  ],
  homework: [
    {
      id: 'hw1',
      title: 'Trigonometric Identities Problem Set #4',
      description: 'Solve problems 1 through 15 on page 214 of the textbook. Show all intermediate steps clearly.',
      subject: 'Advanced Mathematics',
      classId: 'c1',
      className: 'Grade 10',
      section: 'A',
      teacherId: 't1',
      teacherName: 'Prof. Robert Frost',
      assignedDate: '2026-12-17',
      dueDate: '2026-12-20',
      attachments: [{ name: 'Trig_Problems_2026.pdf', url: '#' }],
      submissionsCount: 24,
      totalStudents: 30
    }
  ],
  examinations: [
    {
      id: 'ex1',
      title: 'First Semester Mid-Term Examination',
      term: 'Mid Term',
      classId: 'c1',
      className: 'Grade 10',
      startDate: '2026-12-25',
      endDate: '2027-01-05',
      status: 'Upcoming'
    }
  ],
  examResults: [
    {
      id: 'er1',
      examId: 'ex0',
      examTitle: 'Unit Test 1',
      studentId: 's1',
      studentName: 'Emma Watson',
      className: 'Grade 10-A',
      subjects: [
        { subject: 'Advanced Mathematics', maxMarks: 100, obtainedMarks: 94, grade: 'A+' },
        { subject: 'Physics', maxMarks: 100, obtainedMarks: 89, grade: 'A' },
        { subject: 'English Literature', maxMarks: 100, obtainedMarks: 96, grade: 'A+' }
      ],
      totalMax: 300,
      totalObtained: 279,
      percentage: 93.0,
      finalGrade: 'A+',
      remarks: 'Outstanding academic performance!'
    }
  ],
  fees: [
    {
      id: 'fee1',
      invoiceNo: 'INV-2026-001',
      studentId: 's1',
      studentName: 'Emma Watson',
      className: 'Grade 10-A',
      term: 'Second Semester Tuition Fee',
      dueDate: '2026-12-31',
      totalAmount: 1250.00,
      paidAmount: 1250.00,
      status: 'Paid',
      items: [
        { description: 'Tuition Fee', amount: 1000.00 },
        { description: 'Laboratory Fee', amount: 150.00 },
        { description: 'Library & Digital Portal', amount: 100.00 }
      ],
      paymentDate: '2026-12-05',
      transactionRef: 'TXN-9849203948'
    },
    {
      id: 'fee2',
      invoiceNo: 'INV-2026-002',
      studentId: 's2',
      studentName: 'Liam Smith',
      className: 'Grade 10-A',
      term: 'Second Semester Tuition Fee',
      dueDate: '2026-12-31',
      totalAmount: 1250.00,
      paidAmount: 0.00,
      status: 'Pending',
      items: [
        { description: 'Tuition Fee', amount: 1000.00 },
        { description: 'Laboratory Fee', amount: 150.00 },
        { description: 'Library & Digital Portal', amount: 100.00 }
      ]
    }
  ],
  notifications: [
    {
      id: 'notif1',
      title: 'Live Video Class Reminder',
      message: 'Advanced Calculus & Functions is starting now. Join via EduSphere Live Portal.',
      recipientType: 'Class',
      recipientId: 'c1',
      recipientName: 'Grade 10-A',
      channel: 'WhatsApp',
      status: 'Delivered',
      sentAt: '2026-12-18 08:50 AM',
      category: 'VideoClass'
    },
    {
      id: 'notif2',
      title: 'Fee Payment Overdue Notice',
      message: 'Dear Parent, second semester fee invoice INV-2026-002 is pending for Liam Smith.',
      recipientType: 'Parent',
      recipientId: 'u6',
      recipientName: 'David Watson',
      channel: 'SMS',
      status: 'Sent',
      sentAt: '2026-12-18 08:00 AM',
      category: 'Fee'
    }
  ],
  auditLogs: [
    {
      id: 'al1',
      userId: 'u1',
      userName: 'Dr. Arthur Pendelton',
      role: 'super_admin',
      action: 'SYSTEM_BOOTSTRAP',
      details: 'Initialized EduSphere Pro School Management ERP clusters successfully.',
      timestamp: '2026-12-18 08:00:00 AM',
      ipAddress: '192.168.1.10'
    }
  ]
};

// REST API Endpoints

// 1. Users & Roles
app.get('/api/users', (req: Request, res: Response) => {
  res.json(db.users);
});

app.post('/api/users/switch-role', (req: Request, res: Response) => {
  const { role } = req.body;
  const user = db.users.find(u => u.role === role);
  if (user) {
    res.json({ success: true, user });
  } else {
    res.status(404).json({ success: false, message: 'Role not found' });
  }
});

// 2. Students
app.get('/api/students', (req: Request, res: Response) => {
  res.json(db.students);
});

app.post('/api/students', (req: Request, res: Response) => {
  const newStudent = { id: 's_' + Date.now(), ...req.body, attendancePercentage: 100.0, documents: [] };
  db.students.push(newStudent);
  db.auditLogs.unshift({
    id: 'al_' + Date.now(),
    userId: 'u2',
    userName: 'Eleanor Vance',
    role: 'school_admin',
    action: 'CREATE_STUDENT',
    details: `Registered new student: ${newStudent.name} (${newStudent.admissionNo})`,
    timestamp: new Date().toLocaleString(),
    ipAddress: '192.168.1.15'
  });
  res.json({ success: true, student: newStudent });
});

// 3. Teachers
app.get('/api/teachers', (req: Request, res: Response) => {
  res.json(db.teachers);
});

// 4. Classes
app.get('/api/classes', (req: Request, res: Response) => {
  res.json(db.classes);
});

// 5. Timetable
app.get('/api/timetables', (req: Request, res: Response) => {
  res.json(db.timetables);
});

app.post('/api/timetables/reschedule', (req: Request, res: Response) => {
  const { id, newDay, newStartTime, newEndTime, reason } = req.body;
  const entry = db.timetables.find(t => t.id === id);
  if (entry) {
    if (newDay) entry.dayOfWeek = newDay;
    if (newStartTime) entry.startTime = newStartTime;
    if (newEndTime) entry.endTime = newEndTime;
    
    // Broadcast notification
    db.notifications.unshift({
      id: 'notif_' + Date.now(),
      title: 'Class Rescheduled Notice',
      message: `${entry.subject} for ${entry.className}-${entry.section} has been rescheduled to ${entry.dayOfWeek} ${entry.startTime}. Reason: ${reason || 'Administrative update'}`,
      recipientType: 'Class',
      recipientId: entry.classId,
      recipientName: `${entry.className}-${entry.section}`,
      channel: 'WhatsApp',
      status: 'Delivered',
      sentAt: new Date().toLocaleString(),
      category: 'Timetable'
    });

    res.json({ success: true, entry });
  } else {
    res.status(404).json({ success: false, message: 'Timetable entry not found' });
  }
});

// 6. Video Meetings
app.get('/api/video-meetings', (req: Request, res: Response) => {
  res.json(db.videoMeetings);
});

app.post('/api/video-meetings', (req: Request, res: Response) => {
  const newMeeting = {
    id: 'vm_' + Date.now(),
    ...req.body,
    status: 'scheduled',
    participantsCount: 0,
    meetingLink: `https://meet.edusphere.edu/session-${Math.random().toString(36).substring(7)}`
  };
  db.videoMeetings.push(newMeeting);

  // Notify class
  db.notifications.unshift({
    id: 'notif_' + Date.now(),
    title: 'New Video Class Scheduled',
    message: `${newMeeting.title} (${newMeeting.subject}) scheduled by ${newMeeting.teacherName} for ${newMeeting.scheduledStartTime}.`,
    recipientType: 'Class',
    recipientId: newMeeting.classId,
    recipientName: `${newMeeting.className}-${newMeeting.section}`,
    channel: 'Push',
    status: 'Delivered',
    sentAt: new Date().toLocaleString(),
    category: 'VideoClass'
  });

  res.json({ success: true, meeting: newMeeting });
});

app.post('/api/video-meetings/:id/start', (req: Request, res: Response) => {
  const meeting = db.videoMeetings.find(m => m.id === req.params.id);
  if (meeting) {
    meeting.status = 'live';
    meeting.participantsCount = 28;
    res.json({ success: true, meeting });
  } else {
    res.status(404).json({ success: false });
  }
});

app.post('/api/video-meetings/:id/end', (req: Request, res: Response) => {
  const meeting: any = db.videoMeetings.find(m => m.id === req.params.id);
  if (meeting) {
    meeting.status = 'ended';
    meeting.actualDurationMinutes = 45;
    meeting.recordingUrl = 'https://recordings.edusphere.edu/play/' + meeting.id;
    res.json({ success: true, meeting });
  } else {
    res.status(404).json({ success: false });
  }
});

// 7. Attendance
app.get('/api/attendance', (req: Request, res: Response) => {
  res.json(db.attendance);
});

app.post('/api/attendance', (req: Request, res: Response) => {
  const record = { id: 'att_' + Date.now(), ...req.body, date: new Date().toISOString().split('T')[0] };
  db.attendance.unshift(record);

  if (record.status === 'Absent') {
    db.notifications.unshift({
      id: 'notif_' + Date.now(),
      title: 'Student Absence Alert',
      message: `Dear Parent, your child ${record.studentName} was marked ABSENT today (${record.date}). Please contact school office if incorrect.`,
      recipientType: 'Parent',
      recipientId: 'parent_general',
      recipientName: record.studentName + ' Parent',
      channel: 'WhatsApp',
      status: 'Delivered',
      sentAt: new Date().toLocaleString(),
      category: 'Absence'
    });
  }

  res.json({ success: true, record });
});

// 8. Homework
app.get('/api/homework', (req: Request, res: Response) => {
  res.json(db.homework);
});

app.post('/api/homework', (req: Request, res: Response) => {
  const hw = { id: 'hw_' + Date.now(), ...req.body, submissionsCount: 0, totalStudents: 30, assignedDate: new Date().toISOString().split('T')[0] };
  db.homework.unshift(hw);
  res.json({ success: true, homework: hw });
});

// 9. Examinations & Results
app.get('/api/examinations', (req: Request, res: Response) => {
  res.json(db.examinations);
});

app.get('/api/exam-results', (req: Request, res: Response) => {
  res.json(db.examResults);
});

// 10. Fee Management
app.get('/api/fees', (req: Request, res: Response) => {
  res.json(db.fees);
});

app.post('/api/fees/:id/pay', (req: Request, res: Response) => {
  const fee = db.fees.find(f => f.id === req.params.id);
  if (fee) {
    fee.paidAmount = fee.totalAmount;
    fee.status = 'Paid';
    fee.paymentDate = new Date().toISOString().split('T')[0];
    fee.transactionRef = 'TXN-' + Math.floor(100000000 + Math.random() * 900000000);
    res.json({ success: true, fee });
  } else {
    res.status(404).json({ success: false });
  }
});

// 11. Notifications
app.get('/api/notifications', (req: Request, res: Response) => {
  res.json(db.notifications);
});

app.post('/api/notifications', (req: Request, res: Response) => {
  const notif = { id: 'notif_' + Date.now(), ...req.body, status: 'Delivered', sentAt: new Date().toLocaleString() };
  db.notifications.unshift(notif);
  res.json({ success: true, notification: notif });
});

// 12. Database SQL Schema & ER Diagram Endpoint
app.get('/api/database/schema', (req: Request, res: Response) => {
  res.json({
    tables: [
      { name: 'users', columns: ['id (PK)', 'name', 'email', 'role', 'school_id', 'phone', 'status', 'created_at'] },
      { name: 'students', columns: ['id (PK)', 'admission_no', 'name', 'gender', 'dob', 'class_id (FK)', 'parent_id (FK)', 'attendance_percentage'] },
      { name: 'teachers', columns: ['id (PK)', 'employee_id', 'name', 'email', 'qualification', 'experience_years'] },
      { name: 'classes', columns: ['id (PK)', 'name', 'section', 'academic_year', 'class_teacher_id (FK)', 'room_number'] },
      { name: 'timetables', columns: ['id (PK)', 'class_id (FK)', 'day_of_week', 'period_number', 'start_time', 'end_time', 'subject', 'teacher_id (FK)'] },
      { name: 'video_meetings', columns: ['id (PK)', 'title', 'subject', 'class_id (FK)', 'teacher_id (FK)', 'scheduled_start_time', 'meeting_link', 'status'] },
      { name: 'attendance', columns: ['id (PK)', 'student_id (FK)', 'class_id (FK)', 'date', 'status', 'recorded_by', 'method'] },
      { name: 'homework', columns: ['id (PK)', 'title', 'description', 'class_id (FK)', 'teacher_id (FK)', 'due_date'] },
      { name: 'examinations', columns: ['id (PK)', 'title', 'term', 'class_id (FK)', 'start_date', 'end_date'] },
      { name: 'examination_results', columns: ['id (PK)', 'exam_id (FK)', 'student_id (FK)', 'subjects_json', 'total_obtained', 'percentage', 'final_grade'] },
      { name: 'fees', columns: ['id (PK)', 'invoice_no', 'student_id (FK)', 'term', 'due_date', 'total_amount', 'paid_amount', 'status'] },
      { name: 'notifications', columns: ['id (PK)', 'title', 'message', 'recipient_type', 'channel', 'status', 'sent_at'] },
      { name: 'audit_logs', columns: ['id (PK)', 'user_id (FK)', 'action', 'details', 'timestamp', 'ip_address'] }
    ],
    sqlScript: `-- PostgreSQL DDL Schema for EduSphere Pro ERP
CREATE TABLE schools (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL,
    school_id VARCHAR(50) REFERENCES schools(id),
    phone VARCHAR(50),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
    id VARCHAR(50) PRIMARY KEY,
    admission_no VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    gender VARCHAR(20),
    dob DATE,
    class_id VARCHAR(50),
    section VARCHAR(10),
    roll_no INT,
    parent_id VARCHAR(50) REFERENCES users(id),
    address TEXT,
    emergency_contact VARCHAR(50),
    admission_date DATE,
    attendance_percentage DECIMAL(5,2) DEFAULT 100.00
);

CREATE TABLE timetables (
    id VARCHAR(50) PRIMARY KEY,
    class_id VARCHAR(50),
    day_of_week VARCHAR(20),
    period_number INT,
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    subject VARCHAR(100),
    teacher_id VARCHAR(50) REFERENCES users(id)
);

CREATE TABLE attendance (
    id VARCHAR(50) PRIMARY KEY,
    student_id VARCHAR(50) REFERENCES students(id),
    date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    recorded_by VARCHAR(100),
    method VARCHAR(50)
);

CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_students_class ON students(class_id);`
  });
});

// 13. Analytics Overview
app.get('/api/analytics/overview', (req: Request, res: Response) => {
  res.json({
    totalStudents: db.students.length + 342,
    totalTeachers: db.teachers.length + 45,
    totalClasses: db.classes.length + 18,
    todaysAttendancePercentage: 94.8,
    absentStudentsCount: 18,
    upcomingClassesCount: db.videoMeetings.filter(m => m.status === 'scheduled').length,
    liveClassesCount: db.videoMeetings.filter(m => m.status === 'live').length,
    upcomingExamsCount: db.examinations.length,
    pendingFeeCollections: '$42,500',
    recentNotificationsCount: db.notifications.length
  });
});

// Vite middleware integration in dev mode
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true }
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`EduSphere Pro School ERP Backend running on http://localhost:${PORT}`);
});
