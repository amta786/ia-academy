package com.edusphere.erp.config;

import com.edusphere.erp.entity.*;
import com.edusphere.erp.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final SubscriptionPlanRepository planRepository;
    private final TenantRepository tenantRepository;
    private final TenantAdminRepository adminRepository;
    private final TenantSubscriptionRepository subscriptionRepository;
    private final SubscriptionInvoiceRepository subInvoiceRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final ClassSyllabusRepository syllabusRepository;
    private final HomeworkRepository homeworkRepository;
    private final ExamResultRepository examResultRepository;
    private final VideoMeetingRepository videoMeetingRepository;
    private final FeeInvoiceRepository feeInvoiceRepository;
    private final SchoolNotificationRepository notificationRepository;

    public DataInitializer(
            SubscriptionPlanRepository planRepository,
            TenantRepository tenantRepository,
            TenantAdminRepository adminRepository,
            TenantSubscriptionRepository subscriptionRepository,
            SubscriptionInvoiceRepository subInvoiceRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            AttendanceRecordRepository attendanceRepository,
            ClassSyllabusRepository syllabusRepository,
            HomeworkRepository homeworkRepository,
            ExamResultRepository examResultRepository,
            VideoMeetingRepository videoMeetingRepository,
            FeeInvoiceRepository feeInvoiceRepository,
            SchoolNotificationRepository notificationRepository
    ) {
        this.planRepository = planRepository;
        this.tenantRepository = tenantRepository;
        this.adminRepository = adminRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subInvoiceRepository = subInvoiceRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.attendanceRepository = attendanceRepository;
        this.syllabusRepository = syllabusRepository;
        this.homeworkRepository = homeworkRepository;
        this.examResultRepository = examResultRepository;
        this.videoMeetingRepository = videoMeetingRepository;
        this.feeInvoiceRepository = feeInvoiceRepository;
        this.notificationRepository = notificationRepository;
    }

    @Override
    public void run(String... args) {
        try {
            seedPlans();
            seedTenantsAndSchoolData();
            seedTeachers();
        } catch (Exception ex) {
            log.warn("DataInitializer skipped or partially failed: {}", ex.getMessage());
        }
    }

    private void seedTeachers() {
        if (teacherRepository.count() > 0) return;

        Teacher t1 = new Teacher();
        t1.setId("t1");
        t1.setTenantId("TEN-2026-0001");
        t1.setEmployeeId("IA-001-T101");
        t1.setName("Prof. Robert Frost");
        t1.setEmail("teacher@iaacademy.edu");
        t1.setPhone("+1 555 400 1001");
        t1.setQualification("Ph.D. Mathematics");
        t1.setExperienceYears(12);
        t1.setSubjectsJson("[\"Advanced Mathematics\",\"Physics\"]");
        t1.setAssignedClassesJson("[\"Grade 10-A\"]");
        t1.setStatus("Active");

        Teacher t2 = new Teacher();
        t2.setId("t-gvs-1");
        t2.setTenantId("TEN-2026-0002");
        t2.setEmployeeId("GVS-002-T201");
        t2.setName("Ananya Joshi");
        t2.setEmail("ananya.joshi@greenvalleyschool.edu");
        t2.setPhone("+91 98220 44556");
        t2.setQualification("M.Sc. Chemistry, B.Ed");
        t2.setExperienceYears(8);
        t2.setSubjectsJson("[\"Chemistry\",\"Biology\"]");
        t2.setAssignedClassesJson("[\"Grade 8-A\"]");
        t2.setStatus("Active");

        teacherRepository.saveAll(List.of(t1, t2));
    }

    private void seedPlans() {
        if (planRepository.count() > 0) return;

        SubscriptionPlan starter = new SubscriptionPlan();
        starter.setId("plan-starter");
        starter.setCode("STARTER");
        starter.setName("Starter Plan");
        starter.setTagline("Essential student, attendance & fee workflows for growing schools");
        starter.setMonthlyPrice(new BigDecimal("199"));
        starter.setAnnualPrice(new BigDecimal("1990"));
        starter.setStudentLimit(500);
        starter.setPrioritySupport(false);
        starter.setModulesJson("[\"students\",\"teachers\",\"attendance\",\"fees\"]");

        SubscriptionPlan pro = new SubscriptionPlan();
        pro.setId("plan-pro");
        pro.setCode("PRO");
        pro.setName("Pro Academic Suite");
        pro.setTagline("Full academic suite with live video classes, exams & parent portal");
        pro.setMonthlyPrice(new BigDecimal("499"));
        pro.setAnnualPrice(new BigDecimal("4990"));
        pro.setStudentLimit(2000);
        pro.setPrioritySupport(true);
        pro.setModulesJson("[\"students\",\"teachers\",\"attendance\",\"timetable\",\"homework\",\"examinations\",\"video_classes\",\"fees\"]");

        SubscriptionPlan enterprise = new SubscriptionPlan();
        enterprise.setId("plan-enterprise");
        enterprise.setCode("ENTERPRISE");
        enterprise.setName("Enterprise Cloud Campus");
        enterprise.setTagline("Unlimited campus capacity, WhatsApp automation, library & transport");
        enterprise.setMonthlyPrice(new BigDecimal("999"));
        enterprise.setAnnualPrice(new BigDecimal("9990"));
        enterprise.setStudentLimit(0);
        enterprise.setPrioritySupport(true);
        enterprise.setModulesJson("[\"students\",\"teachers\",\"attendance\",\"timetable\",\"homework\",\"examinations\",\"video_classes\",\"fees\",\"library\",\"transport\",\"whatsapp_notifications\",\"analytics\"]");

        planRepository.saveAll(List.of(starter, pro, enterprise));
    }

    private void seedTenantsAndSchoolData() {
        if (tenantRepository.count() > 0) return;

        Tenant ia = new Tenant();
        ia.setId("TEN-2026-0001");
        ia.setSchoolCode("IA-001");
        ia.setSlug("ia-academy");
        ia.setName("IA academy");
        ia.setRegistrationNumber("REG-CBSE-2019-441");
        ia.setSchoolType("Private");
        ia.setSchoolBoard("CBSE");
        ia.setCity("Bengaluru");
        ia.setState("Karnataka");
        ia.setCountry("India");
        ia.setEmail("admin@iaacademy.edu");
        ia.setContactNumber("+91-80-4112-8900");
        ia.setPrincipalName("Dr. Marcus Vance");
        ia.setAcademicYear("2026-2027");
        ia.setStudentCapacity(5000);
        ia.setPlanId("plan-enterprise");
        ia.setPlanCode("ENTERPRISE");
        ia.setEnabledModulesJson("[\"students\",\"teachers\",\"attendance\",\"timetable\",\"homework\",\"examinations\",\"video_classes\",\"fees\",\"library\",\"transport\",\"whatsapp_notifications\",\"analytics\"]");
        ia.setStatus("Active");
        ia.setDashboardUrl("/s/ia-academy");
        ia.setSubscriptionStartDate(LocalDate.of(2026, 1, 1));
        ia.setSubscriptionExpiryDate(LocalDate.of(2027, 1, 1));

        Tenant gv = new Tenant();
        gv.setId("TEN-2026-0002");
        gv.setSchoolCode("GVS-002");
        gv.setSlug("green-valley-school");
        gv.setName("Green Valley Public School");
        gv.setRegistrationNumber("REG-ICSE-2021-108");
        gv.setSchoolType("Trust");
        gv.setSchoolBoard("ICSE");
        gv.setCity("Pune");
        gv.setState("Maharashtra");
        gv.setCountry("India");
        gv.setEmail("rohan.admin@greenvalleyschool.edu");
        gv.setContactNumber("+91-20-2613-7740");
        gv.setPrincipalName("Mrs. Kavita Deshmukh");
        gv.setAcademicYear("2026-2027");
        gv.setStudentCapacity(2000);
        gv.setPlanId("plan-pro");
        gv.setPlanCode("PRO");
        gv.setEnabledModulesJson("[\"students\",\"teachers\",\"attendance\",\"timetable\",\"homework\",\"examinations\",\"video_classes\",\"fees\"]");
        gv.setStatus("Active");
        gv.setDashboardUrl("/s/green-valley-school");
        gv.setSubscriptionStartDate(LocalDate.of(2026, 3, 1));
        gv.setSubscriptionExpiryDate(LocalDate.of(2027, 3, 1));

        tenantRepository.saveAll(List.of(ia, gv));

        TenantAdmin admin1 = new TenantAdmin();
        admin1.setId("ta-1");
        admin1.setTenantId("TEN-2026-0001");
        admin1.setName("Sarah Jenkins");
        admin1.setEmail("admin@iaacademy.edu");
        admin1.setStatus("Active");

        TenantAdmin admin2 = new TenantAdmin();
        admin2.setId("ta-2");
        admin2.setTenantId("TEN-2026-0002");
        admin2.setName("Rohan Kulkarni");
        admin2.setEmail("rohan.admin@greenvalleyschool.edu");
        admin2.setStatus("Active");
        adminRepository.saveAll(List.of(admin1, admin2));

        TenantSubscription sub1 = new TenantSubscription();
        sub1.setId("sub-1");
        sub1.setTenantId("TEN-2026-0001");
        sub1.setPlanId("plan-enterprise");
        sub1.setPlanCode("ENTERPRISE");
        sub1.setBillingCycle("Annual");
        sub1.setStartDate(LocalDate.of(2026, 1, 1));
        sub1.setExpiryDate(LocalDate.of(2027, 1, 1));
        sub1.setBaseAmount(new BigDecimal("9990"));
        sub1.setDiscountPercent(new BigDecimal("10"));
        sub1.setNetAmount(new BigDecimal("8991"));
        sub1.setStatus("Active");

        TenantSubscription sub2 = new TenantSubscription();
        sub2.setId("sub-2");
        sub2.setTenantId("TEN-2026-0002");
        sub2.setPlanId("plan-pro");
        sub2.setPlanCode("PRO");
        sub2.setBillingCycle("Annual");
        sub2.setStartDate(LocalDate.of(2026, 3, 1));
        sub2.setExpiryDate(LocalDate.of(2027, 3, 1));
        sub2.setBaseAmount(new BigDecimal("4990"));
        sub2.setDiscountPercent(BigDecimal.ZERO);
        sub2.setNetAmount(new BigDecimal("4990"));
        sub2.setStatus("Active");
        subscriptionRepository.saveAll(List.of(sub1, sub2));

        SubscriptionInvoice sinv1 = new SubscriptionInvoice();
        sinv1.setId("sinv-1");
        sinv1.setInvoiceNo("SUB-2026-001");
        sinv1.setTenantId("TEN-2026-0001");
        sinv1.setTenantName("IA academy");
        sinv1.setSubscriptionId("sub-1");
        sinv1.setPlanCode("ENTERPRISE");
        sinv1.setBillingPeriod("Jan 2026 - Jan 2027");
        sinv1.setAmount(new BigDecimal("9990"));
        sinv1.setDiscountAmount(new BigDecimal("999"));
        sinv1.setTotalDue(new BigDecimal("8991"));
        sinv1.setPaidAmount(new BigDecimal("8991"));
        sinv1.setDueDate(LocalDate.of(2026, 1, 15));
        sinv1.setStatus("Paid");
        sinv1.setPaidAt("2026-01-10");
        sinv1.setPaymentMethod("Stripe Wire");
        sinv1.setTransactionRef("TXN-98123401");

        SubscriptionInvoice sinv2 = new SubscriptionInvoice();
        sinv2.setId("sinv-2");
        sinv2.setInvoiceNo("SUB-2026-002");
        sinv2.setTenantId("TEN-2026-0002");
        sinv2.setTenantName("Green Valley Public School");
        sinv2.setSubscriptionId("sub-2");
        sinv2.setPlanCode("PRO");
        sinv2.setBillingPeriod("Mar 2026 - Mar 2027");
        sinv2.setAmount(new BigDecimal("4990"));
        sinv2.setDiscountAmount(BigDecimal.ZERO);
        sinv2.setTotalDue(new BigDecimal("4990"));
        sinv2.setPaidAmount(BigDecimal.ZERO);
        sinv2.setDueDate(LocalDate.of(2026, 12, 30));
        sinv2.setStatus("Pending");
        subInvoiceRepository.saveAll(List.of(sinv1, sinv2));

        Student s1 = new Student();
        s1.setId("s1");
        s1.setTenantId("TEN-2026-0001");
        s1.setAdmissionNo("IA-101");
        s1.setName("Emma Watson");
        s1.setGender("Female");
        s1.setDob(LocalDate.of(2010, 5, 14));
        s1.setClassId("c1");
        s1.setClassName("Grade 10");
        s1.setSection("A");
        s1.setRollNo(1);
        s1.setParentName("David Watson");
        s1.setParentPhone("+1 555 201 3344");
        s1.setAdmissionDate(LocalDate.of(2022, 4, 1));
        s1.setAttendancePercentage(96.5);

        Student sGvs1 = new Student();
        sGvs1.setId("s-gvs-1");
        sGvs1.setTenantId("TEN-2026-0002");
        sGvs1.setAdmissionNo("GVS-801");
        sGvs1.setName("Aarav Kulkarni");
        sGvs1.setGender("Male");
        sGvs1.setDob(LocalDate.of(2012, 8, 20));
        sGvs1.setClassId("c-gvs-1");
        sGvs1.setClassName("Grade 8");
        sGvs1.setSection("A");
        sGvs1.setRollNo(1);
        sGvs1.setParentName("Meera Kulkarni");
        sGvs1.setParentPhone("+91 98220 11223");
        sGvs1.setAdmissionDate(LocalDate.of(2023, 6, 12));
        sGvs1.setAttendancePercentage(97.2);
        studentRepository.saveAll(List.of(s1, sGvs1));

        AttendanceRecord att1 = new AttendanceRecord();
        att1.setId("att1");
        att1.setTenantId("TEN-2026-0001");
        att1.setStudentId("s1");
        att1.setStudentName("Emma Watson");
        att1.setClassId("c1");
        att1.setClassName("Grade 10");
        att1.setSection("A");
        att1.setDate("2026-12-21");
        att1.setStatus("Present");
        att1.setMethod("Video Session");
        attendanceRepository.save(att1);

        ClassSyllabus syl1 = new ClassSyllabus();
        syl1.setId("syl1");
        syl1.setTenantId("TEN-2026-0001");
        syl1.setClassName("Grade 10");
        syl1.setSection("A");
        syl1.setSubject("Advanced Mathematics");
        syl1.setUnitTitle("Unit 4: Trigonometric Functions & Identities");
        syl1.setTopics("Radian measure, compound angles, inverse trigonometric graphs");
        syl1.setTeacherName("Prof. Robert Frost");
        syl1.setCompletionPercentage(78);
        syl1.setStatus("In Progress");
        syl1.setTargetDate("2027-01-12");
        syllabusRepository.save(syl1);

        Homework hw1 = new Homework();
        hw1.setId("hw1");
        hw1.setTenantId("TEN-2026-0001");
        hw1.setTitle("Trigonometric Identities Problem Set #4");
        hw1.setSubject("Advanced Mathematics");
        hw1.setClassId("c1");
        hw1.setClassName("Grade 10");
        hw1.setDescription("Solve problems 1 through 15 on page 214 of the textbook.");
        hw1.setTeacherName("Prof. Robert Frost");
        hw1.setDueDate("2026-12-24");
        hw1.setSubmissionsCount(24);
        hw1.setTotalStudents(30);
        homeworkRepository.save(hw1);

        ExamResult res1 = new ExamResult();
        res1.setId("res1");
        res1.setTenantId("TEN-2026-0001");
        res1.setExamId("ex1");
        res1.setExamTitle("Mid-Term Assessment 2026");
        res1.setStudentId("s1");
        res1.setStudentName("Emma Watson");
        res1.setClassName("Grade 10-A");
        res1.setSubjectsJson("[{\"subject\":\"Advanced Mathematics\",\"maxMarks\":100,\"obtainedMarks\":94,\"grade\":\"A+\"},{\"subject\":\"Physics\",\"maxMarks\":100,\"obtainedMarks\":89,\"grade\":\"A\"}]");
        res1.setTotalObtained(183);
        res1.setTotalMax(200);
        res1.setPercentage(91.5);
        res1.setFinalGrade("A+");
        res1.setRank(1);
        examResultRepository.save(res1);

        VideoMeeting vm1 = new VideoMeeting();
        vm1.setId("vm1");
        vm1.setTenantId("TEN-2026-0001");
        vm1.setTitle("Advanced Calculus & Functions Live Class");
        vm1.setSubject("Advanced Mathematics");
        vm1.setClassId("c1");
        vm1.setClassName("Grade 10");
        vm1.setSection("A");
        vm1.setTeacherId("t1");
        vm1.setTeacherName("Prof. Robert Frost");
        vm1.setScheduledStartTime("2026-12-21T09:00:00Z");
        vm1.setDurationMinutes(45);
        vm1.setMeetingLink("livekit://ia-ten-2026-0001-vm1");
        vm1.setStatus("live");
        vm1.setParticipantsCount(28);

        VideoMeeting vmGvs1 = new VideoMeeting();
        vmGvs1.setId("vm-gvs-1");
        vmGvs1.setTenantId("TEN-2026-0002");
        vmGvs1.setTitle("Organic Compounds Lab Walkthrough");
        vmGvs1.setSubject("Chemistry");
        vmGvs1.setClassId("c-gvs-1");
        vmGvs1.setClassName("Grade 8");
        vmGvs1.setSection("A");
        vmGvs1.setTeacherId("t-gvs-1");
        vmGvs1.setTeacherName("Ananya Joshi");
        vmGvs1.setScheduledStartTime("2026-12-21T10:00:00Z");
        vmGvs1.setDurationMinutes(40);
        vmGvs1.setMeetingLink("livekit://ia-ten-2026-0002-vm-gvs-1");
        vmGvs1.setStatus("live");
        vmGvs1.setParticipantsCount(31);
        videoMeetingRepository.saveAll(List.of(vm1, vmGvs1));

        FeeInvoice fee1 = new FeeInvoice();
        fee1.setId("f1");
        fee1.setTenantId("TEN-2026-0001");
        fee1.setInvoiceNo("INV-IA-2026-089");
        fee1.setStudentId("s1");
        fee1.setStudentName("Emma Watson");
        fee1.setClassName("Grade 10-A");
        fee1.setTerm("Term 2 Tuition & Lab Fee");
        fee1.setTotalAmount(1450.0);
        fee1.setPaidAmount(1450.0);
        fee1.setDueDate("2026-12-15");
        fee1.setStatus("Paid");
        fee1.setPaymentDate("2026-12-10");
        feeInvoiceRepository.save(fee1);

        SchoolNotification notif1 = new SchoolNotification();
        notif1.setId("n1");
        notif1.setTenantId("TEN-2026-0001");
        notif1.setTitle("Mid-Term Examination Schedule Published");
        notif1.setMessage("Term 2 timetable is now available in your student dashboard.");
        notif1.setRecipientType("Parents");
        notif1.setChannel("WhatsApp");
        notif1.setStatus("Delivered");
        notif1.setSentAt("2026-12-21 08:30 AM");
        notif1.setCategory("Academic");
        notificationRepository.save(notif1);
    }
}
