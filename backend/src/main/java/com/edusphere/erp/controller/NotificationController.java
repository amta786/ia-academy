package com.edusphere.erp.controller;

import com.edusphere.erp.entity.SchoolNotification;
import com.edusphere.erp.entity.Student;
import com.edusphere.erp.entity.Teacher;
import com.edusphere.erp.entity.VideoMeeting;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.SchoolNotificationRepository;
import com.edusphere.erp.repository.StudentRepository;
import com.edusphere.erp.repository.TeacherRepository;
import com.edusphere.erp.repository.VideoMeetingRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/school/notifications")
public class NotificationController {

    private final SchoolNotificationRepository notificationRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final VideoMeetingRepository videoMeetingRepository;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Value("${notifications.resend-api-key:}")
    private String resendApiKey;

    @Value("${notifications.email-from:}")
    private String emailFrom;

    @Value("${notifications.whatsapp-access-token:}")
    private String whatsappAccessToken;

    @Value("${notifications.whatsapp-phone-number-id:}")
    private String whatsappPhoneNumberId;

    public NotificationController(
            SchoolNotificationRepository notificationRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            VideoMeetingRepository videoMeetingRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.videoMeetingRepository = videoMeetingRepository;
    }

    @GetMapping
    public List<SchoolNotification> listNotifications() {
        String tenantId = TenantContext.requireTenantId();
        return notificationRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<SchoolNotification> sendNotification(@RequestBody SchoolNotification notif) {
        String tenantId = TenantContext.requireTenantId();
        notif.setTenantId(tenantId);
        return ResponseEntity.status(201).body(notificationRepository.save(notif));
    }

    @PostMapping("/dispatch")
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> dispatchNotifications(@RequestBody Map<String, Object> body) {
        String tenantId = TenantContext.requireTenantId();
        String eventType = String.valueOf(body.getOrDefault("eventType", "manual"));
        List<String> rawChannels = body.get("channels") instanceof List<?> list
                ? list.stream().map(String::valueOf).toList()
                : List.of("WhatsApp");
        List<String> channels = rawChannels.stream()
                .filter(c -> List.of("Email", "WhatsApp", "SMS", "Push").contains(c))
                .toList();
        if (channels.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Select at least one delivery channel."));
        }

        List<Student> tenantStudents = studentRepository.findByTenantId(tenantId);
        List<Teacher> tenantTeachers = teacherRepository.findByTenantId(tenantId);
        String meetingId = body.get("meetingId") != null ? String.valueOf(body.get("meetingId")) : null;
        VideoMeeting meeting = (meetingId != null && !meetingId.isBlank())
                ? videoMeetingRepository.findByIdAndTenantId(meetingId, tenantId).orElse(null)
                : null;

        String className = firstNonBlank(str(body.get("className")), meeting != null ? meeting.getClassName() : "");
        String section = firstNonBlank(str(body.get("section")), meeting != null ? meeting.getSection() : "");

        List<Student> matched = className.isEmpty()
                ? tenantStudents
                : tenantStudents.stream()
                    .filter(s -> className.equals(s.getClassName()) && (section.isEmpty() || section.equals(s.getSection())))
                    .toList();
        List<Student> classStudents = matched.isEmpty() ? tenantStudents : matched;

        String teacherId = firstNonBlank(str(body.get("teacherId")), meeting != null ? meeting.getTeacherId() : "");
        Teacher teacher = tenantTeachers.stream()
                .filter(t -> t.getId().equals(teacherId))
                .findFirst()
                .orElse(tenantTeachers.isEmpty() ? null : tenantTeachers.get(0));

        Set<String> presentIds = new HashSet<>();
        if (body.get("presentStudentIds") instanceof List<?> pList) {
            for (Object id : pList) presentIds.add(String.valueOf(id));
        }
        List<Student> presentStudents = classStudents.stream().filter(s -> presentIds.contains(s.getId())).toList();
        List<Student> absentStudents = classStudents.stream().filter(s -> !presentIds.contains(s.getId())).toList();

        String label = meeting != null
                ? meeting.getTitle() + " (" + meeting.getClassName() + "-" + meeting.getSection() + ")"
                : (!className.isEmpty() ? className + (section.isEmpty() ? "" : "-" + section) : "All Classes");

        record Cohort(String recipientType, String title, String message, String category,
                      List<String> emails, List<String> phones, int count, String recipientName) {}

        List<Cohort> cohorts = new ArrayList<>();
        if ("class_scheduled".equals(eventType)) {
            cohorts.add(new Cohort(
                    "Class",
                    firstNonBlank(str(body.get("title")), "Class Scheduled: " + label),
                    firstNonBlank(str(body.get("message")), "Live class " + label + " has been scheduled. Please join on time."),
                    "VideoClass",
                    extractEmails(classStudents),
                    extractPhones(classStudents),
                    classStudents.size(),
                    className.isEmpty() ? "Class Students" : className
            ));
            if (teacher != null) {
                cohorts.add(new Cohort(
                        "Teacher",
                        "Teaching Schedule: " + label,
                        "You are assigned to teach " + label + ".",
                        "VideoClass",
                        nonBlankList(teacher.getEmail()),
                        nonBlankList(teacher.getPhone()),
                        1,
                        teacher.getName()
                ));
            }
        } else if ("class_started".equals(eventType)) {
            cohorts.add(new Cohort(
                    "Class",
                    firstNonBlank(str(body.get("title")), "Class Started: " + label),
                    firstNonBlank(str(body.get("message")), label + " is now live. Join from the classroom link."),
                    "VideoClass",
                    extractEmails(classStudents),
                    extractPhones(classStudents),
                    classStudents.size(),
                    className.isEmpty() ? "Class Students" : className
            ));
            if (teacher != null) {
                cohorts.add(new Cohort(
                        "Teacher",
                        "Session Live: " + label,
                        "Your live classroom " + label + " has started and " + classStudents.size() + " student(s) have been notified.",
                        "VideoClass",
                        nonBlankList(teacher.getEmail()),
                        nonBlankList(teacher.getPhone()),
                        1,
                        teacher.getName()
                ));
            }
        } else if ("class_ended".equals(eventType)) {
            if (!presentStudents.isEmpty()) {
                cohorts.add(new Cohort(
                        "Participants",
                        "Class Completed: " + label,
                        "Thank you for attending " + label + ". Attendance marked Present for " + presentStudents.size() + " participating student(s).",
                        "VideoClass",
                        extractEmails(presentStudents),
                        extractPhones(presentStudents),
                        presentStudents.size(),
                        presentStudents.stream().map(Student::getName).limit(3).collect(Collectors.joining(", "))
                ));
            }
            if (!absentStudents.isEmpty()) {
                cohorts.add(new Cohort(
                        "Absent",
                        "Missed Class Alert: " + label,
                        absentStudents.size() + " student(s) did not join " + label + " and were marked Absent.",
                        "Absence",
                        extractEmails(absentStudents),
                        extractPhones(absentStudents),
                        absentStudents.size(),
                        absentStudents.stream().map(Student::getName).limit(3).collect(Collectors.joining(", "))
                ));
            }
            if (teacher != null) {
                cohorts.add(new Cohort(
                        "Teacher",
                        "Class Summary: " + label,
                        "Session ended. Present: " + presentStudents.size() + ", Absent: " + absentStudents.size() + ".",
                        "VideoClass",
                        nonBlankList(teacher.getEmail()),
                        nonBlankList(teacher.getPhone()),
                        1,
                        teacher.getName()
                ));
            }
        } else {
            String basis = firstNonBlank(str(body.get("recipientBasis")), "All");
            List<Student> targetStudents = classStudents;
            List<Teacher> targetTeachers = tenantTeachers;
            if ("Participants".equals(basis)) {
                targetStudents = presentStudents.isEmpty() ? classStudents : presentStudents;
                targetTeachers = List.of();
            } else if ("Absent".equals(basis)) {
                targetStudents = absentStudents;
                targetTeachers = List.of();
            } else if ("Teacher".equals(basis)) {
                targetStudents = List.of();
            } else if ("Parent".equals(basis) || "Class".equals(basis)) {
                targetTeachers = List.of();
            }
            List<String> emails = new ArrayList<>(extractEmails(targetStudents));
            targetTeachers.forEach(t -> { if (t.getEmail() != null && !t.getEmail().isBlank()) emails.add(t.getEmail()); });
            List<String> phones = new ArrayList<>(extractPhones(targetStudents));
            targetTeachers.forEach(t -> { if (t.getPhone() != null && !t.getPhone().isBlank()) phones.add(t.getPhone()); });
            cohorts.add(new Cohort(
                    basis,
                    firstNonBlank(str(body.get("title")), "School Announcement"),
                    str(body.get("message")),
                    "Absent".equals(basis) ? "Absence" : "General",
                    emails,
                    phones,
                    targetStudents.size() + targetTeachers.size(),
                    basis
            ));
        }

        List<SchoolNotification> saved = new ArrayList<>();
        int liveCount = 0;
        int queuedCount = 0;
        String nowStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        for (Cohort c : cohorts) {
            for (String channel : channels) {
                String deliveryMode = "Queued";
                if ("Email".equals(channel)) {
                    deliveryMode = sendEmailIfConfigured(c.emails(), c.title(), c.message());
                } else if ("WhatsApp".equals(channel)) {
                    deliveryMode = sendWhatsAppIfConfigured(c.phones(), c.title() + "\n\n" + c.message());
                }
                if ("Live".equals(deliveryMode)) liveCount++;
                else queuedCount++;

                SchoolNotification n = new SchoolNotification();
                n.setTenantId(tenantId);
                n.setTitle(c.title());
                n.setMessage(c.message());
                n.setRecipientType(c.recipientType());
                n.setRecipientName(c.recipientName());
                n.setRecipientCount(c.count());
                n.setDeliveryMode("Live".equals(deliveryMode) ? "Live" : "Queued");
                n.setChannel(channel);
                n.setStatus("Live".equals(deliveryMode) ? "Delivered" : "Failed".equals(deliveryMode) ? "Failed" : "Pending");
                n.setSentAt(nowStr);
                n.setCategory(c.category());
                saved.add(notificationRepository.save(n));
            }
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalDispatched", saved.size());
        summary.put("liveDelivered", liveCount);
        summary.put("queuedPreview", queuedCount);
        summary.put("emailConfigured", isConfigured(resendApiKey) && isConfigured(emailFrom));
        summary.put("whatsappConfigured", isConfigured(whatsappAccessToken) && isConfigured(whatsappPhoneNumberId));

        return ResponseEntity.status(201).body(Map.of(
                "notifications", saved,
                "summary", summary
        ));
    }

    private String sendEmailIfConfigured(List<String> recipients, String subject, String body) {
        if (!isConfigured(resendApiKey) || !isConfigured(emailFrom)) return "Queued";
        List<String> valid = recipients.stream().filter(e -> e != null && e.contains("@")).toList();
        if (valid.isEmpty()) return "Queued";
        try {
            String toJson = valid.stream().map(this::jsonStr).collect(Collectors.joining(","));
            String payload = "{\"from\":" + jsonStr(emailFrom) + ",\"to\":[" + toJson + "],\"subject\":" + jsonStr(subject) + ",\"text\":" + jsonStr(body) + "}";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .header("Authorization", "Bearer " + resendApiKey.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            return (resp.statusCode() >= 200 && resp.statusCode() < 300) ? "Live" : "Failed";
        } catch (Exception e) {
            return "Failed";
        }
    }

    private String sendWhatsAppIfConfigured(List<String> phones, String text) {
        if (!isConfigured(whatsappAccessToken) || !isConfigured(whatsappPhoneNumberId)) return "Queued";
        List<String> valid = phones.stream()
                .filter(Objects::nonNull)
                .map(p -> p.replaceAll("[^0-9]", ""))
                .filter(p -> p.length() >= 8)
                .toList();
        if (valid.isEmpty()) return "Queued";
        boolean anyOk = false;
        String encodedId = URLEncoder.encode(whatsappPhoneNumberId.trim(), StandardCharsets.UTF_8);
        for (String to : valid.stream().limit(50).toList()) {
            try {
                String payload = "{\"messaging_product\":\"whatsapp\",\"to\":" + jsonStr(to) + ",\"type\":\"text\",\"text\":{\"body\":" + jsonStr(text) + "}}";
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create("https://graph.facebook.com/v20.0/" + encodedId + "/messages"))
                        .header("Authorization", "Bearer " + whatsappAccessToken.trim())
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(payload))
                        .build();
                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) anyOk = true;
            } catch (Exception ignored) {
            }
        }
        return anyOk ? "Live" : "Failed";
    }

    private List<String> extractEmails(List<Student> students) {
        return students.stream().map(Student::getParentEmail).filter(this::isConfigured).toList();
    }

    private List<String> extractPhones(List<Student> students) {
        return students.stream().map(Student::getParentPhone).filter(this::isConfigured).toList();
    }

    private List<String> nonBlankList(String s) {
        return isConfigured(s) ? List.of(s.trim()) : List.of();
    }

    private boolean isConfigured(String s) {
        return s != null && !s.isBlank();
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private String firstNonBlank(String a, String b) {
        return (a != null && !a.isBlank()) ? a : (b == null ? "" : b);
    }

    private String jsonStr(String s) {
        String safe = (s == null ? "" : s)
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n");
        return "\"" + safe + "\"";
    }
}
