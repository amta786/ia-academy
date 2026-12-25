package com.edusphere.erp.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "school_notifications")
public class SchoolNotification {
    @Id
    private String id;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "recipient_type")
    private String recipientType = "All";

    @Column(name = "recipient_name")
    private String recipientName;

    @Column(name = "recipient_count")
    private Integer recipientCount;

    @Column(name = "delivery_mode")
    private String deliveryMode = "Queued";

    private String channel = "WhatsApp";
    private String status = "Delivered";

    @Column(name = "sent_at")
    private String sentAt;

    private String category = "General";

    @PrePersist
    public void ensureId() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "notif_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getRecipientType() { return recipientType; }
    public void setRecipientType(String recipientType) { this.recipientType = recipientType; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public Integer getRecipientCount() { return recipientCount; }
    public void setRecipientCount(Integer recipientCount) { this.recipientCount = recipientCount; }

    public String getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(String deliveryMode) { this.deliveryMode = deliveryMode; }

    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getSentAt() { return sentAt; }
    public void setSentAt(String sentAt) { this.sentAt = sentAt; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
}
