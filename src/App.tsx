import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Users, Calendar, Video, Clock, CheckSquare, BookOpen, 
  FileText, DollarSign, Bell, Database, Activity, Shield, LogOut, Search, 
  Plus, CheckCircle, AlertTriangle, Send, Play, Square, Download, RefreshCw, 
  ChevronRight, Sparkles, UserCheck, Award, FileCheck, Layers, Eye, MessageSquare,
  BarChart2, Smartphone, Monitor
} from 'lucide-react';
import { User, UserRole, Student, Teacher, ClassRoom, TimetableEntry, VideoMeeting, AttendanceRecord, Homework, Examination, ExamResult, FeeInvoice, NotificationItem } from './types';

// Initial Mock Data Fallback
const initialMockDb = {
  users: [
    { id: 'u1', name: 'Dr. Arthur Pendelton', email: 'superadmin@edusphere.edu', role: 'super_admin' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', phone: '+1 (555) 019-2831', status: 'active' as const },
    { id: 'u2', name: 'Eleanor Vance', email: 'admin@edusphere.edu', role: 'school_admin' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', phone: '+1 (555) 014-9283', status: 'active' as const },
    { id: 'u3', name: 'Marcus Sterling', email: 'principal@edusphere.edu', role: 'principal' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', phone: '+1 (555) 012-3849', status: 'active' as const },
    { id: 'u4', name: 'Prof. Robert Frost', email: 'teacher@edusphere.edu', role: 'teacher' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', phone: '+1 (555) 018-4920', status: 'active' as const },
    { id: 'u5', name: 'Emma Watson (Student)', email: 'student@edusphere.edu', role: 'student' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', phone: '+1 (555) 017-3829', status: 'active' as const },
    { id: 'u6', name: 'David Watson (Parent)', email: 'parent@edusphere.edu', role: 'parent' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', phone: '+1 (555) 016-5920', status: 'active' as const },
    { id: 'u7', name: 'Sarah Jenkins', email: 'accountant@edusphere.edu', role: 'accountant' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', phone: '+1 (555) 015-8493', status: 'active' as const },
    { id: 'u8', name: 'Claire Redfield', email: 'reception@edusphere.edu', role: 'reception' as UserRole, schoolId: 'SCH-001', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', phone: '+1 (555) 013-4928', status: 'active' as const }
  ],
  students: [
    {
      id: 's1',
      admissionNo: 'ADM-2026-001',
      name: 'Emma Watson',
      gender: 'Female' as const,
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
      gender: 'Male' as const,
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
      gender: 'Female' as const,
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
      status: 'Active' as const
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
      status: 'Active' as const
    }
  ],
  classes: [
    { id: 'c1', name: 'Grade 10', section: 'A', academicYear: '2026-2027', classTeacherId: 't1', classTeacherName: 'Prof. Robert Frost', roomNumber: 'Room 302', capacity: 35, studentCount: 30 },
    { id: 'c2', name: 'Grade 9', section: 'B', academicYear: '2026-2027', classTeacherId: 't2', classTeacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 204', capacity: 35, studentCount: 28 },
    { id: 'c3', name: 'Grade 11', section: 'A', academicYear: '2026-2027', classTeacherId: 't1', classTeacherName: 'Prof. Robert Frost', roomNumber: 'Room 401', capacity: 30, studentCount: 25 }
  ],
  timetables: [
    { id: 'tt1', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday' as const, periodNumber: 1, startTime: '08:30 AM', endTime: '09:20 AM', subject: 'Advanced Mathematics', teacherId: 't1', teacherName: 'Prof. Robert Frost', roomNumber: 'Room 302' },
    { id: 'tt2', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday' as const, periodNumber: 2, startTime: '09:25 AM', endTime: '10:15 AM', subject: 'English Literature', teacherId: 't2', teacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 302' },
    { id: 'tt3', classId: 'c1', className: 'Grade 10', section: 'A', dayOfWeek: 'Monday' as const, periodNumber: 3, startTime: '10:30 AM', endTime: '11:20 AM', subject: 'Physics', teacherId: 't1', teacherName: 'Prof. Robert Frost', roomNumber: 'Lab 2' },
    { id: 'tt4', classId: 'c2', className: 'Grade 9', section: 'B', dayOfWeek: 'Monday' as const, periodNumber: 1, startTime: '08:30 AM', endTime: '09:20 AM', subject: 'English Literature', teacherId: 't2', teacherName: 'Dr. Elizabeth Warren', roomNumber: 'Room 204' }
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
      status: 'live' as const,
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
      status: 'scheduled' as const,
      participantsCount: 0
    }
  ],
  attendance: [
    { id: 'att1', studentId: 's1', studentName: 'Emma Watson', classId: 'c1', className: 'Grade 10', section: 'A', date: '2026-12-18', status: 'Present' as const, recordedBy: 'Prof. Robert Frost', method: 'Video Session' as const },
    { id: 'att2', studentId: 's2', studentName: 'Liam Smith', classId: 'c1', className: 'Grade 10', section: 'A', date: '2026-12-18', status: 'Late' as const, recordedBy: 'Prof. Robert Frost', method: 'QR Code' as const, remarks: 'Arrived 10 mins late due to transport' },
    { id: 'att3', studentId: 's3', studentName: 'Sophia Chen', classId: 'c2', className: 'Grade 9', section: 'B', date: '2026-12-18', status: 'Present' as const, recordedBy: 'Dr. Elizabeth Warren', method: 'Manual' as const }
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
      term: 'Mid Term' as const,
      classId: 'c1',
      className: 'Grade 10',
      startDate: '2026-12-25',
      endDate: '2027-01-05',
      status: 'Upcoming' as const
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
      status: 'Paid' as const,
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
      status: 'Pending' as const,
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
      recipientType: 'Class' as const,
      recipientId: 'c1',
      recipientName: 'Grade 10-A',
      channel: 'WhatsApp' as const,
      status: 'Delivered' as const,
      sentAt: '2026-12-18 08:50 AM',
      category: 'VideoClass' as const
    },
    {
      id: 'notif2',
      title: 'Fee Payment Overdue Notice',
      message: 'Dear Parent, second semester fee invoice INV-2026-002 is pending for Liam Smith.',
      recipientType: 'Parent' as const,
      recipientId: 'u6',
      recipientName: 'David Watson',
      channel: 'SMS' as const,
      status: 'Sent' as const,
      sentAt: '2026-12-18 08:00 AM',
      category: 'Fee' as const
    }
  ]
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User>(initialMockDb.users[0]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  const [usersList, setUsersList] = useState<User[]>(initialMockDb.users);
  const [students, setStudents] = useState<Student[]>(initialMockDb.students);
  const [teachers, setTeachers] = useState<Teacher[]>(initialMockDb.teachers);
  const [classes, setClasses] = useState<ClassRoom[]>(initialMockDb.classes);
  const [timetables, setTimetables] = useState<TimetableEntry[]>(initialMockDb.timetables);
  const [videoMeetings, setVideoMeetings] = useState<VideoMeeting[]>(initialMockDb.videoMeetings);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialMockDb.attendance);
  const [homework, setHomework] = useState<Homework[]>(initialMockDb.homework);
  const [examinations, setExaminations] = useState<Examination[]>(initialMockDb.examinations);
  const [examResults, setExamResults] = useState<ExamResult[]>(initialMockDb.examResults);
  const [fees, setFees] = useState<FeeInvoice[]>(initialMockDb.fees);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialMockDb.notifications);

  // Modals state
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showScheduleVideo, setShowScheduleVideo] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [activeVideoRoom, setActiveVideoRoom] = useState<VideoMeeting | null>(null);

  // New student form state
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    gender: 'Female' as const,
    dob: '2010-06-15',
    className: 'Grade 10',
    section: 'A',
    rollNo: 18,
    parentName: '',
    parentPhone: '',
    address: '',
    emergencyContact: ''
  });

  const [newVideoForm, setNewVideoForm] = useState({
    title: '',
    subject: 'Advanced Mathematics',
    className: 'Grade 10',
    section: 'A',
    scheduledStartTime: '2026-12-18T10:00:00',
    durationMinutes: 45
  });

  const [newNotifForm, setNewNotifForm] = useState({
    title: '',
    message: '',
    recipientType: 'All' as const,
    channel: 'WhatsApp' as const
  });

  // Try fetching from API with robust fallback to mock data
  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch('/api/users');
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const [
            usersRes, studentsRes, teachersRes, classesRes, timetablesRes, 
            videoRes, attRes, hwRes, examRes, resultsRes, feesRes, notifRes
          ] = await Promise.all([
            fetch('/api/users').then(r => r.json()),
            fetch('/api/students').then(r => r.json()),
            fetch('/api/teachers').then(r => r.json()),
            fetch('/api/classes').then(r => r.json()),
            fetch('/api/timetables').then(r => r.json()),
            fetch('/api/video-meetings').then(r => r.json()),
            fetch('/api/attendance').then(r => r.json()),
            fetch('/api/homework').then(r => r.json()),
            fetch('/api/examinations').then(r => r.json()),
            fetch('/api/exam-results').then(r => r.json()),
            fetch('/api/fees').then(r => r.json()),
            fetch('/api/notifications').then(r => r.json())
          ]);
          setUsersList(usersRes);
          setStudents(studentsRes);
          setTeachers(teachersRes);
          setClasses(classesRes);
          setTimetables(timetablesRes);
          setVideoMeetings(videoRes);
          setAttendance(attRes);
          setHomework(hwRes);
          setExaminations(examRes);
          setExamResults(resultsRes);
          setFees(feesRes);
          setNotifications(notifRes);
        }
      } catch (e) {
        console.log('Using robust client-side fallback store');
      }
    };
    loadData();
  }, []);

  const handleRoleSwitch = (role: UserRole) => {
    const user = usersList.find(u => u.role === role);
    if (user) {
      setCurrentUser(user);
    }
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const newStudent: Student = {
      id: 's_' + Date.now(),
      admissionNo: 'ADM-2026-' + Math.floor(100 + Math.random() * 900),
      name: newStudentForm.name,
      gender: newStudentForm.gender,
      dob: newStudentForm.dob,
      classId: 'c1',
      className: newStudentForm.className,
      section: newStudentForm.section,
      rollNo: newStudentForm.rollNo,
      parentId: 'u6',
      parentName: newStudentForm.parentName,
      parentPhone: newStudentForm.parentPhone,
      address: newStudentForm.address,
      emergencyContact: newStudentForm.emergencyContact,
      admissionDate: new Date().toISOString().split('T')[0],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      documents: [],
      attendancePercentage: 100.0
    };
    setStudents([newStudent, ...students]);
    setShowAddStudent(false);
  };

  const handleScheduleVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const newMeeting: VideoMeeting = {
      id: 'vm_' + Date.now(),
      title: newVideoForm.title,
      subject: newVideoForm.subject,
      classId: 'c1',
      className: newVideoForm.className,
      section: newVideoForm.section,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      scheduledStartTime: newVideoForm.scheduledStartTime,
      durationMinutes: newVideoForm.durationMinutes,
      meetingLink: 'https://meet.edusphere.edu/session-' + Math.random().toString(36).substring(7),
      status: 'scheduled',
      participantsCount: 0
    };
    setVideoMeetings([newMeeting, ...videoMeetings]);
    setShowScheduleVideo(false);
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const notif: NotificationItem = {
      id: 'notif_' + Date.now(),
      title: newNotifForm.title,
      message: newNotifForm.message,
      recipientType: newNotifForm.recipientType,
      recipientId: 'general',
      recipientName: 'All Recipients',
      channel: newNotifForm.channel,
      status: 'Delivered',
      sentAt: new Date().toLocaleString(),
      category: 'General'
    };
    setNotifications([notif, ...notifications]);
    setShowNotificationModal(false);
  };

  const startVideoMeeting = (id: string) => {
    setVideoMeetings(videoMeetings.map(m => {
      if (m.id === id) {
        const updated = { ...m, status: 'live' as const, participantsCount: 28 };
        setActiveVideoRoom(updated);
        return updated;
      }
      return m;
    }));
  };

  const endVideoMeeting = (id: string) => {
    setVideoMeetings(videoMeetings.map(m => {
      if (m.id === id) {
        return { ...m, status: 'ended' as const, recordingUrl: 'https://recordings.edusphere.edu/play/' + id };
      }
      return m;
    }));
    setActiveVideoRoom(null);
  };

  const payFeeInvoice = (id: string) => {
    setFees(fees.map(f => {
      if (f.id === id) {
        return { ...f, paidAmount: f.totalAmount, status: 'Paid' as const, paymentDate: new Date().toISOString().split('T')[0] };
      }
      return f;
    }));
  };

  const roleLabels: Record<UserRole, { label: string; badge: string }> = {
    super_admin: { label: 'Super Admin', badge: 'bg-purple-100 text-purple-800 border-purple-300' },
    school_admin: { label: 'School Admin', badge: 'bg-blue-100 text-blue-800 border-blue-300' },
    principal: { label: 'Principal', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    teacher: { label: 'Teacher', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    student: { label: 'Student', badge: 'bg-amber-100 text-amber-800 border-amber-300' },
    parent: { label: 'Parent', badge: 'bg-rose-100 text-rose-800 border-rose-300' },
    accountant: { label: 'Accountant', badge: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
    reception: { label: 'Receptionist', badge: 'bg-slate-100 text-slate-800 border-slate-300' }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-500/30">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
              EduSphere Pro
            </h1>
            <p className="text-xs text-slate-400">Smart School Management System ERP</p>
          </div>
        </div>

        {/* Role Switcher & User Profile */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-700">
            <span className="text-xs text-slate-400">Active Role:</span>
            <select 
              value={currentUser.role}
              onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
              className="bg-transparent text-sm font-medium text-indigo-300 focus:outline-none cursor-pointer"
            >
              {Object.entries(roleLabels).map(([key, val]) => (
                <option key={key} value={key} className="bg-slate-800 text-slate-100">
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-3 pl-3 border-l border-slate-700">
            <img src={currentUser.avatar} alt={currentUser.name} className="w-9 h-9 rounded-full object-cover border-2 border-indigo-500" />
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-slate-200">{currentUser.name}</p>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${roleLabels[currentUser.role].badge}`}>
                {roleLabels[currentUser.role].label}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body with Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-slate-800/95 border-r border-slate-700 flex flex-col p-4 space-y-1 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold px-3 mb-2">
            Modules & Navigation
          </div>

          {[
            { id: 'dashboard', label: 'Dashboard & Analytics', icon: BarChart2 },
            { id: 'students', label: 'Student Management', icon: Users },
            { id: 'teachers', label: 'Teacher Management', icon: Award },
            { id: 'video', label: 'Live Video Classes', icon: Video, badge: videoMeetings.filter(m => m.status === 'live').length },
            { id: 'timetable', label: 'Smart Timetable', icon: Calendar },
            { id: 'attendance', label: 'Attendance Monitoring', icon: UserCheck },
            { id: 'homework', label: 'Homework & Assignments', icon: BookOpen },
            { id: 'examinations', label: 'Exams & Report Cards', icon: FileCheck },
            { id: 'fees', label: 'Fee Management', icon: DollarSign },
            { id: 'notifications', label: 'Notification Center', icon: Bell },
            { id: 'schema', label: 'Database & SQL Schema', icon: Database },
            { id: 'workflows', label: 'Automated Workflows', icon: Activity }
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-indigo-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge ? (
                  <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                    {item.badge} LIVE
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Content Area */}
        <main className="flex-1 bg-slate-950 p-6 overflow-y-auto">
          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">System Command & Overview</h2>
                  <p className="text-sm text-slate-400">Real-time telemetry and operational metrics for EduSphere Pro</p>
                </div>
                <div className="flex space-x-3">
                  <button 
                    onClick={() => setShowAddStudent(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2 shadow-lg shadow-indigo-600/20"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Admit Student</span>
                  </button>
                  <button 
                    onClick={() => setShowScheduleVideo(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2 shadow-lg shadow-emerald-600/20"
                  >
                    <Video className="w-4 h-4" />
                    <span>Schedule Video Class</span>
                  </button>
                </div>
              </div>

              {/* Stats Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Students', value: students.length + 342, icon: Users, color: 'text-indigo-400', bg: 'bg-indigo-950/50 border-indigo-900/50' },
                  { label: 'Total Teachers', value: teachers.length + 45, icon: Award, color: 'text-emerald-400', bg: 'bg-emerald-950/50 border-emerald-900/50' },
                  { label: 'Today Attendance', value: '94.8%', icon: UserCheck, color: 'text-cyan-400', bg: 'bg-cyan-950/50 border-cyan-900/50' },
                  { label: 'Active Video Classes', value: videoMeetings.filter(m => m.status === 'live').length, icon: Video, color: 'text-rose-400', bg: 'bg-rose-950/50 border-rose-900/50' }
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div key={idx} className={`p-5 rounded-2xl border ${stat.bg} shadow-md flex items-center justify-between`}>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">{stat.label}</p>
                        <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
                      </div>
                      <div className={`p-3 rounded-xl bg-slate-900 border border-slate-800 ${stat.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Video Rooms & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                      <Video className="w-5 h-5 text-rose-500" />
                      <span>Live & Scheduled Video Classes</span>
                    </h3>
                    <span className="text-xs bg-rose-500/20 text-rose-400 px-2.5 py-1 rounded-full font-semibold border border-rose-500/30">
                      {videoMeetings.filter(m => m.status === 'live').length} Active Now
                    </span>
                  </div>

                  <div className="space-y-3">
                    {videoMeetings.map(m => (
                      <div key={m.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className={`w-2 h-2 rounded-full ${m.status === 'live' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
                            <h4 className="text-sm font-bold text-slate-200">{m.title}</h4>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{m.subject} • {m.className} ({m.section}) • Teacher: {m.teacherName}</p>
                        </div>
                        <div>
                          {m.status === 'live' ? (
                            <button 
                              onClick={() => setActiveVideoRoom(m)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded-lg font-medium flex items-center space-x-1 shadow"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Join Live</span>
                            </button>
                          ) : (
                            <button 
                              onClick={() => startVideoMeeting(m.id)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-lg font-medium shadow"
                            >
                              Start Class
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                      <Bell className="w-5 h-5 text-indigo-400" />
                      <span>Recent System Notifications</span>
                    </h3>
                    <button 
                      onClick={() => setShowNotificationModal(true)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Broadcast Alert</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {notifications.slice(0, 4).map(n => (
                      <div key={n.id} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-start space-x-3">
                        <div className="bg-indigo-950 text-indigo-400 p-2 rounded-lg mt-0.5">
                          <Send className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <h4 className="text-sm font-bold text-slate-200">{n.title}</h4>
                            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md">{n.channel}</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{n.message}</p>
                          <span className="text-[10px] text-slate-500 mt-2 block">{n.sentAt}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STUDENTS TAB */}
          {activeTab === 'students' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Student Management</h2>
                  <p className="text-sm text-slate-400">Register admissions, monitor academic profiles, documents, and attendance</p>
                </div>
                <button 
                  onClick={() => setShowAddStudent(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Student Admission</span>
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <th className="p-4">Student</th>
                      <th className="p-4">Admission No</th>
                      <th className="p-4">Class & Section</th>
                      <th className="p-4">Parent / Guardian</th>
                      <th className="p-4">Attendance</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {students.map(s => (
                      <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 flex items-center space-x-3">
                          <img src={s.avatar} alt={s.name} className="w-10 h-10 rounded-full object-cover border border-slate-700" />
                          <div>
                            <p className="font-bold text-slate-200">{s.name}</p>
                            <span className="text-xs text-slate-400">Roll #{s.rollNo} • {s.gender}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-indigo-400">{s.admissionNo}</td>
                        <td className="p-4 font-semibold text-slate-300">{s.className} - {s.section}</td>
                        <td className="p-4">
                          <p className="font-medium text-slate-200">{s.parentName}</p>
                          <span className="text-xs text-slate-400">{s.parentPhone}</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-16 bg-slate-800 rounded-full h-2">
                              <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${s.attendancePercentage}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-emerald-400">{s.attendancePercentage}%</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <button className="text-indigo-400 hover:text-indigo-300 text-xs font-medium bg-indigo-950 px-3 py-1.5 rounded-lg border border-indigo-900">
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TEACHERS TAB */}
          {activeTab === 'teachers' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Teacher Faculty Management</h2>
                  <p className="text-sm text-slate-400">Faculty qualifications, workloads, and subject allocations</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {teachers.map(t => (
                  <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex space-x-4">
                    <img src={t.avatar} alt={t.name} className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-base font-bold text-white">{t.name}</h3>
                          <span className="text-xs font-mono text-indigo-400">{t.employeeId}</span>
                        </div>
                        <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-2">🎓 {t.qualification} ({t.experienceYears} yrs exp)</p>
                      <p className="text-xs text-slate-400 mt-1">📚 Subjects: {t.subjects.join(', ')}</p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {t.assignedClasses.map((c, i) => (
                          <span key={i} className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIDEO CLASSES TAB */}
          {activeTab === 'video' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Live Video Classrooms (LiveKit WebRTC)</h2>
                  <p className="text-sm text-slate-400">Interactive online classes with audio, video, screen share, chat & auto attendance</p>
                </div>
                <button 
                  onClick={() => setShowScheduleVideo(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Schedule Video Class</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {videoMeetings.map(m => (
                  <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs font-semibold text-indigo-400 bg-indigo-950 px-2.5 py-1 rounded-lg border border-indigo-900">
                          {m.subject}
                        </span>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          m.status === 'live' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {m.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white">{m.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">Class: {m.className} ({m.section}) • Teacher: {m.teacherName}</p>
                      <p className="text-xs text-slate-500 mt-2">Scheduled: {new Date(m.scheduledStartTime).toLocaleString()}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-800 flex justify-between items-center">
                      <span className="text-xs text-slate-400">👥 {m.participantsCount} Students Enrolled</span>
                      {m.status === 'live' ? (
                        <button 
                          onClick={() => setActiveVideoRoom(m)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-xl font-semibold flex items-center space-x-1.5 shadow-lg shadow-emerald-600/20"
                        >
                          <Play className="w-4 h-4" />
                          <span>Join Video Session</span>
                        </button>
                      ) : (
                        <button 
                          onClick={() => startVideoMeeting(m.id)}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2 rounded-xl font-semibold shadow-lg shadow-indigo-600/20"
                        >
                          Start Live Class
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TIMETABLE TAB */}
          {activeTab === 'timetable' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Smart Class Timetable & Schedule</h2>
                  <p className="text-sm text-slate-400">Weekly recurring timetable with automated conflict checking</p>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <th className="p-4">Day</th>
                      <th className="p-4">Period</th>
                      <th className="p-4">Time</th>
                      <th className="p-4">Class & Section</th>
                      <th className="p-4">Subject</th>
                      <th className="p-4">Assigned Teacher</th>
                      <th className="p-4">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {timetables.map(t => (
                      <tr key={t.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-bold text-indigo-400">{t.dayOfWeek}</td>
                        <td className="p-4">Period {t.periodNumber}</td>
                        <td className="p-4 font-mono text-slate-300">{t.startTime} - {t.endTime}</td>
                        <td className="p-4 font-semibold text-slate-200">{t.className} - {t.section}</td>
                        <td className="p-4 font-medium text-emerald-400">{t.subject}</td>
                        <td className="p-4 text-slate-300">{t.teacherName}</td>
                        <td className="p-4 text-slate-400">{t.roomNumber}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ATTENDANCE TAB */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Attendance Monitoring & Reports</h2>
                  <p className="text-sm text-slate-400">Real-time tracking via Video Sessions, QR codes, and Manual entry</p>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <th className="p-4">Student Name</th>
                      <th className="p-4">Class</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {attendance.map(a => (
                      <tr key={a.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-bold text-slate-200">{a.studentName}</td>
                        <td className="p-4 text-slate-300">{a.className} - {a.section}</td>
                        <td className="p-4 font-mono text-slate-400">{a.date}</td>
                        <td className="p-4">
                          <span className="text-xs bg-slate-800 text-indigo-300 px-2.5 py-1 rounded-md border border-slate-700">
                            {a.method}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            a.status === 'Present' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            a.status === 'Late' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                            'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}>
                            {a.status}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400">{a.recordedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* HOMEWORK TAB */}
          {activeTab === 'homework' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Homework & Assignments</h2>
                  <p className="text-sm text-slate-400">Online assignment distribution, student submissions, and grading</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {homework.map(h => (
                  <div key={h.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs bg-indigo-950 text-indigo-400 px-2.5 py-1 rounded-md border border-indigo-900">
                          {h.subject}
                        </span>
                        <span className="text-xs text-slate-400">Due: {h.dueDate}</span>
                      </div>
                      <h3 className="text-base font-bold text-white">{h.title}</h3>
                      <p className="text-xs text-slate-300 mt-2">{h.description}</p>
                      <p className="text-xs text-slate-400 mt-3">Teacher: {h.teacherName} • Class: {h.className}-{h.section}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-800 flex justify-between items-center">
                      <span className="text-xs text-emerald-400 font-medium">Submissions: {h.submissionsCount} / {h.totalStudents}</span>
                      <button className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3.5 py-1.5 rounded-xl font-semibold shadow">
                        Grade Submissions
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXAMINATIONS TAB */}
          {activeTab === 'examinations' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Examinations & Report Cards</h2>
                  <p className="text-sm text-slate-400">Schedule tests, enter marks, calculate grades, and generate PDF report cards</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {examResults.map(r => (
                  <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs bg-indigo-950 text-indigo-400 px-2.5 py-1 rounded-md border border-indigo-900">
                        {r.examTitle}
                      </span>
                      <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-bold border border-emerald-500/30">
                        Grade {r.finalGrade} ({r.percentage}%)
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">{r.studentName}</h3>
                    <p className="text-xs text-slate-400 mb-4">{r.className}</p>

                    <div className="space-y-2 mb-4">
                      {r.subjects.map((sub, idx) => (
                        <div key={idx} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                          <span className="font-medium text-slate-300">{sub.subject}</span>
                          <span className="font-mono text-indigo-400">{sub.obtainedMarks} / {sub.maxMarks} ({sub.grade})</span>
                        </div>
                      ))}
                    </div>

                    <button className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-2 rounded-xl font-semibold flex items-center justify-center space-x-2 shadow">
                      <Download className="w-4 h-4" />
                      <span>Download Official Report Card (PDF)</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FEES TAB */}
          {activeTab === 'fees' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Fee Management & Invoices</h2>
                  <p className="text-sm text-slate-400">Fee structures, online payments, receipts, and financial tracking</p>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <th className="p-4">Invoice No</th>
                      <th className="p-4">Student Name</th>
                      <th className="p-4">Fee Term</th>
                      <th className="p-4">Due Date</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {fees.map(f => (
                      <tr key={f.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-mono text-indigo-400">{f.invoiceNo}</td>
                        <td className="p-4 font-bold text-slate-200">{f.studentName}</td>
                        <td className="p-4 text-slate-300">{f.term}</td>
                        <td className="p-4 font-mono text-slate-400">{f.dueDate}</td>
                        <td className="p-4 font-semibold text-white">${f.totalAmount.toFixed(2)}</td>
                        <td className="p-4">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            f.status === 'Paid' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}>
                            {f.status}
                          </span>
                        </td>
                        <td className="p-4">
                          {f.status !== 'Paid' ? (
                            <button 
                              onClick={() => payFeeInvoice(f.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded-lg font-semibold shadow"
                            >
                              Pay Online ($1,250)
                            </button>
                          ) : (
                            <button className="text-indigo-400 hover:text-indigo-300 text-xs font-medium">
                              Download Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Centralized Notification Engine</h2>
                  <p className="text-sm text-slate-400">WhatsApp Business Cloud API, SMS, Email, and Push notifications</p>
                </div>
                <button 
                  onClick={() => setShowNotificationModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Broadcast New Notification</span>
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-700">
                      <th className="p-4">Title & Message</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Channel</th>
                      <th className="p-4">Recipient</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {notifications.map(n => (
                      <tr key={n.id} className="hover:bg-slate-800/40">
                        <td className="p-4">
                          <p className="font-bold text-slate-200">{n.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{n.message}</p>
                        </td>
                        <td className="p-4">
                          <span className="text-xs bg-indigo-950 text-indigo-400 px-2.5 py-1 rounded-md border border-indigo-900">
                            {n.category}
                          </span>
                        </td>
                        <td className="p-4 font-semibold text-slate-300">{n.channel}</td>
                        <td className="p-4 text-slate-300">{n.recipientName || n.recipientType}</td>
                        <td className="p-4">
                          <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-semibold border border-emerald-500/30">
                            {n.status}
                          </span>
                        </td>
                        <td className="p-4 text-xs font-mono text-slate-400">{n.sentAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DATABASE SCHEMA TAB */}
          {activeTab === 'schema' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Database Architecture & SQL DDL Schema</h2>
                  <p className="text-sm text-slate-400">PostgreSQL relational database schema normalized for enterprise school management</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                    <Database className="w-5 h-5 text-indigo-400" />
                    <span>Normalized Tables & Foreign Key Relations</span>
                  </h3>
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {[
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
                    ].map((tbl: any, idx: number) => (
                      <div key={idx} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                        <h4 className="text-sm font-bold text-indigo-300 font-mono mb-2">tbl_{tbl.name}</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {tbl.columns.map((col: string, cIdx: number) => (
                            <span key={cIdx} className="text-[11px] bg-slate-900 text-slate-300 px-2 py-1 rounded-md border border-slate-800 font-mono">
                              {col}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                    <FileText className="w-5 h-5 text-emerald-400" />
                    <span>PostgreSQL DDL Migration Script</span>
                  </h3>
                  <pre className="flex-1 bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-300 overflow-x-auto border border-slate-800">
{`-- PostgreSQL DDL Schema for EduSphere Pro ERP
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
CREATE INDEX idx_students_class ON students(class_id);`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* AUTOMATED WORKFLOWS TAB */}
          {activeTab === 'workflows' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-white">Automated Business Workflows</h2>
                  <p className="text-sm text-slate-400">Interactive execution of automated school ERP workflows</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    title: 'Workflow A: Online Class & Auto Attendance',
                    desc: 'Teacher schedules video class -> System generates secure LiveKit link -> WhatsApp/SMS sent to students -> Participation tracked -> Attendance computed automatically.',
                    status: 'Active & Verified',
                    color: 'border-indigo-500/40 bg-indigo-950/20'
                  },
                  {
                    title: 'Workflow B: Student Absence Instant Alert',
                    desc: 'Student marked absent -> System triggers automated WhatsApp & SMS to parent -> Notification delivery status logged -> Admin dashboard updated.',
                    status: 'Active & Verified',
                    color: 'border-emerald-500/40 bg-emerald-950/20'
                  },
                  {
                    title: 'Workflow C: Smart Class Rescheduling',
                    desc: 'Schedule change requested -> Timetable conflict check executed across teachers & rooms -> Approval workflow -> Broadcast update to parents and students.',
                    status: 'Active & Verified',
                    color: 'border-amber-500/40 bg-amber-950/20'
                  },
                  {
                    title: 'Workflow D: Attendance Warning Threshold',
                    desc: 'System calculates student attendance percentage daily -> If percentage drops below 85% threshold, automated warning notice sent to parent and admin.',
                    status: 'Active & Verified',
                    color: 'border-rose-500/40 bg-rose-950/20'
                  }
                ].map((wf, idx) => (
                  <div key={idx} className={`p-5 rounded-2xl border ${wf.color} shadow-lg flex flex-col justify-between`}>
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h3 className="text-base font-bold text-white">{wf.title}</h3>
                        <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-semibold border border-emerald-500/30">
                          {wf.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{wf.desc}</p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-slate-800/80 flex justify-end">
                      <button className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3.5 py-1.5 rounded-xl font-semibold shadow">
                        Test Workflow Execution
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ACTIVE VIDEO CLASSROOM MODAL */}
      {activeVideoRoom && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col">
          <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <h3 className="text-base font-bold text-white">{activeVideoRoom.title}</h3>
                <p className="text-xs text-slate-400">{activeVideoRoom.subject} • Teacher: {activeVideoRoom.teacherName}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => endVideoMeeting(activeVideoRoom.id)}
                className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-4 py-2 rounded-xl font-semibold shadow-lg"
              >
                End & Save Attendance
              </button>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 p-6 gap-6">
            <div className="lg:col-span-3 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
              <img 
                src="https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200" 
                alt="Live Classroom Feed" 
                className="absolute inset-0 w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/50" />
              
              <div className="absolute bottom-6 left-6 flex space-x-3">
                <span className="bg-slate-900/90 border border-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl font-mono">
                  🎤 Audio Connected (LiveKit Cloud WebRTC)
                </span>
                <span className="bg-slate-900/90 border border-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl font-mono">
                  📹 HD Video 1080p 60FPS
                </span>
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col">
              <h4 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Participants ({activeVideoRoom.participantsCount})</span>
              </h4>
              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {students.map((st, i) => (
                  <div key={i} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <img src={st.avatar} alt={st.name} className="w-7 h-7 rounded-full object-cover" />
                      <span className="text-xs font-semibold text-slate-200">{st.name}</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-900">Present</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIT STUDENT MODAL */}
      {showAddStudent && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">New Student Admission</h3>
            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Student Full Name</label>
                <input 
                  type="text" 
                  required
                  value={newStudentForm.name}
                  onChange={e => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Jessica Taylor"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Class</label>
                  <input 
                    type="text" 
                    value={newStudentForm.className}
                    onChange={e => setNewStudentForm({ ...newStudentForm, className: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Section</label>
                  <input 
                    type="text" 
                    value={newStudentForm.section}
                    onChange={e => setNewStudentForm({ ...newStudentForm, section: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Parent / Guardian Name & Phone</label>
                <div className="grid grid-cols-2 gap-4">
                  <input 
                    type="text" 
                    required
                    placeholder="Parent Name"
                    value={newStudentForm.parentName}
                    onChange={e => setNewStudentForm({ ...newStudentForm, parentName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                  <input 
                    type="text" 
                    required
                    placeholder="Parent Phone"
                    value={newStudentForm.parentPhone}
                    onChange={e => setNewStudentForm({ ...newStudentForm, parentPhone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowAddStudent(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow"
                >
                  Complete Admission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCHEDULE VIDEO CLASS MODAL */}
      {showScheduleVideo && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Schedule Live Video Class</h3>
            <form onSubmit={handleScheduleVideo} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Class Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Advanced Calculus & Functions"
                  value={newVideoForm.title}
                  onChange={e => setNewVideoForm({ ...newVideoForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Subject</label>
                  <input 
                    type="text" 
                    value={newVideoForm.subject}
                    onChange={e => setNewVideoForm({ ...newVideoForm, subject: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Class & Section</label>
                  <input 
                    type="text" 
                    value={newVideoForm.className}
                    onChange={e => setNewVideoForm({ ...newVideoForm, className: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowScheduleVideo(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow"
                >
                  Schedule Class & Notify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NOTIFICATION BROADCAST MODAL */}
      {showNotificationModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Broadcast Notification</h3>
            <form onSubmit={handleSendNotification} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Notification Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. School Holiday Announcement"
                  value={newNotifForm.title}
                  onChange={e => setNewNotifForm({ ...newNotifForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Message Content</label>
                <textarea 
                  required
                  rows={3}
                  placeholder="Enter message body..."
                  value={newNotifForm.message}
                  onChange={e => setNewNotifForm({ ...newNotifForm, message: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Channel</label>
                  <select 
                    value={newNotifForm.channel}
                    onChange={e => setNewNotifForm({ ...newNotifForm, channel: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  >
                    <option value="WhatsApp">WhatsApp Business</option>
                    <option value="SMS">SMS Gateway</option>
                    <option value="Email">SMTP Email</option>
                    <option value="Push">Push Notification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Recipient</label>
                  <select 
                    value={newNotifForm.recipientType}
                    onChange={e => setNewNotifForm({ ...newNotifForm, recipientType: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200"
                  >
                    <option value="All">All School</option>
                    <option value="Class">Specific Class</option>
                    <option value="Parent">All Parents</option>
                    <option value="Teacher">All Teachers</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowNotificationModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow"
                >
                  Send Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
