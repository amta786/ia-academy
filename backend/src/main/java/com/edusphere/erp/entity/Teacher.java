package com.edusphere.erp.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "teachers")
public class Teacher {
    @Id
    private String id;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @Column(name = "employee_id", nullable = false)
    private String employeeId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    private String phone;
    private String qualification;

    @Column(name = "experience_years")
    private Integer experienceYears = 1;

    @Column(name = "subjects_json", columnDefinition = "TEXT")
    private String subjectsJson = "[]";

    @Column(name = "assigned_classes_json", columnDefinition = "TEXT")
    private String assignedClassesJson = "[]";

    private String status = "Active";

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "t_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
        if (this.employeeId == null || this.employeeId.isBlank()) {
            this.employeeId = "TCH-" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getEmployeeId() { return employeeId; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }

    public Integer getExperienceYears() { return experienceYears; }
    public void setExperienceYears(Integer experienceYears) { this.experienceYears = experienceYears; }

    public String getSubjectsJson() { return subjectsJson; }
    public void setSubjectsJson(String subjectsJson) { this.subjectsJson = subjectsJson; }

    public String getAssignedClassesJson() { return assignedClassesJson; }
    public void setAssignedClassesJson(String assignedClassesJson) { this.assignedClassesJson = assignedClassesJson; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
