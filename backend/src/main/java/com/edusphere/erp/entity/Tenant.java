package com.edusphere.erp.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tenants")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Tenant {
    @Id
    private String id;

    @Column(name = "school_code", unique = true, nullable = false)
    private String schoolCode;

    @Column(unique = true, nullable = false)
    private String slug;

    @Column(nullable = false)
    private String name;

    @Column(name = "registration_number")
    private String registrationNumber;

    @Column(name = "school_type")
    private String schoolType;

    @Column(name = "school_board")
    private String schoolBoard;

    private String address;
    private String city;
    private String state;
    private String country;

    @Column(name = "pin_code")
    private String pinCode;

    private String email;

    @Column(name = "contact_number")
    private String contactNumber;

    @Column(name = "principal_name")
    private String principalName;

    private String website;

    @Column(name = "academic_year")
    private String academicYear;

    @Column(name = "student_capacity")
    private Integer studentCapacity = 100;

    @Column(name = "plan_id")
    private String planId;

    @Column(name = "plan_code")
    private String planCode;

    @Column(name = "enabled_modules_json", columnDefinition = "TEXT")
    private String enabledModulesJson;

    private String status = "Active";

    @Column(name = "dashboard_url")
    private String dashboardUrl;

    @Column(name = "subscription_start_date")
    private LocalDate subscriptionStartDate;

    @Column(name = "subscription_expiry_date")
    private LocalDate subscriptionExpiryDate;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    public void ensureDefaults() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "TEN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        if (this.slug == null || this.slug.isBlank()) {
            this.slug = this.id.toLowerCase();
        }
        if (this.dashboardUrl == null || this.dashboardUrl.isBlank()) {
            this.dashboardUrl = "/s/" + this.slug;
        }
        if (this.academicYear == null || this.academicYear.isBlank()) {
            this.academicYear = "2026-2027";
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getSchoolCode() { return schoolCode; }
    public void setSchoolCode(String schoolCode) { this.schoolCode = schoolCode; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }

    public String getSchoolType() { return schoolType; }
    public void setSchoolType(String schoolType) { this.schoolType = schoolType; }

    public String getSchoolBoard() { return schoolBoard; }
    public void setSchoolBoard(String schoolBoard) { this.schoolBoard = schoolBoard; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public String getPinCode() { return pinCode; }
    public void setPinCode(String pinCode) { this.pinCode = pinCode; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }

    public String getPrincipalName() { return principalName; }
    public void setPrincipalName(String principalName) { this.principalName = principalName; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }

    public Integer getStudentCapacity() { return studentCapacity; }
    public void setStudentCapacity(Integer studentCapacity) { this.studentCapacity = studentCapacity; }

    public String getPlanId() { return planId; }
    public void setPlanId(String planId) { this.planId = planId; }

    public String getPlanCode() { return planCode; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }

    public String getEnabledModulesJson() { return enabledModulesJson; }
    public void setEnabledModulesJson(String enabledModulesJson) { this.enabledModulesJson = enabledModulesJson; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDashboardUrl() { return dashboardUrl; }
    public void setDashboardUrl(String dashboardUrl) { this.dashboardUrl = dashboardUrl; }

    public LocalDate getSubscriptionStartDate() { return subscriptionStartDate; }
    public void setSubscriptionStartDate(LocalDate subscriptionStartDate) { this.subscriptionStartDate = subscriptionStartDate; }

    public LocalDate getSubscriptionExpiryDate() { return subscriptionExpiryDate; }
    public void setSubscriptionExpiryDate(LocalDate subscriptionExpiryDate) { this.subscriptionExpiryDate = subscriptionExpiryDate; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
