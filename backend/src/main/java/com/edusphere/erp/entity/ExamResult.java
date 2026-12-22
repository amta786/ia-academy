package com.edusphere.erp.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "exam_results")
public class ExamResult {
    @Id
    private String id;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @Column(name = "exam_id")
    private String examId;

    @Column(name = "exam_title", nullable = false)
    private String examTitle;

    @Column(name = "student_id", nullable = false)
    private String studentId;

    @Column(name = "student_name", nullable = false)
    private String studentName;

    @Column(name = "class_name")
    private String className;

    @Column(name = "subjects_json", columnDefinition = "TEXT", nullable = false)
    private String subjectsJson = "[]";

    @Column(name = "total_obtained")
    private Integer totalObtained = 0;

    @Column(name = "total_max")
    private Integer totalMax = 100;

    private Double percentage = 0.0;

    @Column(name = "final_grade")
    private String finalGrade = "A";

    private Integer rank = 1;

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "res_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getExamId() { return examId; }
    public void setExamId(String examId) { this.examId = examId; }

    public String getExamTitle() { return examTitle; }
    public void setExamTitle(String examTitle) { this.examTitle = examTitle; }

    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public String getSubjectsJson() { return subjectsJson; }
    public void setSubjectsJson(String subjectsJson) { this.subjectsJson = subjectsJson; }

    public Integer getTotalObtained() { return totalObtained; }
    public void setTotalObtained(Integer totalObtained) { this.totalObtained = totalObtained; }

    public Integer getTotalMax() { return totalMax; }
    public void setTotalMax(Integer totalMax) { this.totalMax = totalMax; }

    public Double getPercentage() { return percentage; }
    public void setPercentage(Double percentage) { this.percentage = percentage; }

    public String getFinalGrade() { return finalGrade; }
    public void setFinalGrade(String finalGrade) { this.finalGrade = finalGrade; }

    public Integer getRank() { return rank; }
    public void setRank(Integer rank) { this.rank = rank; }
}
