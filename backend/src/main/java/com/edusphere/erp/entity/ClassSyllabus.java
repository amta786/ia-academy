package com.edusphere.erp.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "class_syllabus")
public class ClassSyllabus {
    @Id
    private String id;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @Column(name = "class_name", nullable = false)
    private String className;

    private String section;

    @Column(nullable = false)
    private String subject;

    @Column(name = "unit_title", nullable = false)
    private String unitTitle;

    @Column(columnDefinition = "TEXT")
    private String topics;

    @Column(name = "teacher_name")
    private String teacherName;

    @Column(name = "completion_percentage")
    private Integer completionPercentage = 0;

    @Column(nullable = false)
    private String status = "Planned";

    @Column(name = "target_date")
    private String targetDate;

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "syl_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getUnitTitle() { return unitTitle; }
    public void setUnitTitle(String unitTitle) { this.unitTitle = unitTitle; }

    public String getTopics() { return topics; }
    public void setTopics(String topics) { this.topics = topics; }

    public String getTeacherName() { return teacherName; }
    public void setTeacherName(String teacherName) { this.teacherName = teacherName; }

    public Integer getCompletionPercentage() { return completionPercentage; }
    public void setCompletionPercentage(Integer completionPercentage) { this.completionPercentage = completionPercentage; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTargetDate() { return targetDate; }
    public void setTargetDate(String targetDate) { this.targetDate = targetDate; }
}
