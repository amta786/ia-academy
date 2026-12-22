-- Module 23: Multi-School SaaS Platform (PostgreSQL + Row-Level Security)
-- IA academy Multi-Tenant Database Migration

-- 1. Tenants (Client Schools)
CREATE TABLE tenants (
    id VARCHAR(40) PRIMARY KEY,
    school_code VARCHAR(32) UNIQUE NOT NULL,
    slug VARCHAR(80) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    registration_number VARCHAR(100),
    school_type VARCHAR(50),
    school_board VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pin_code VARCHAR(20),
    email VARCHAR(255) UNIQUE NOT NULL,
    contact_number VARCHAR(40),
    principal_name VARCHAR(255),
    website VARCHAR(255),
    academic_year VARCHAR(20) NOT NULL,
    student_capacity INT NOT NULL DEFAULT 100,
    status VARCHAR(24) NOT NULL CHECK (status IN ('Pending','Trial','Active','Suspended','Expired','Deactivated')),
    dashboard_url VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tenant Domains
CREATE TABLE tenant_domains (
    id VARCHAR(40) PRIMARY KEY,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    domain VARCHAR(255) UNIQUE NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    ssl_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Platform Users (Super Admins & Ops)
CREATE TABLE platform_users (
    id VARCHAR(40) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Active',
    last_login_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Platform Roles
CREATE TABLE platform_roles (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL
);

-- 5. Platform Permissions
CREATE TABLE platform_permissions (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(80) UNIQUE NOT NULL,
    label VARCHAR(120) NOT NULL,
    description TEXT
);

-- 6. Platform Role Permissions
CREATE TABLE platform_role_permissions (
    role_id VARCHAR(40) NOT NULL REFERENCES platform_roles(id) ON DELETE CASCADE,
    permission_id VARCHAR(40) NOT NULL REFERENCES platform_permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 7. Tenant Admins
CREATE TABLE tenant_admins (
    id VARCHAR(40) PRIMARY KEY,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    phone VARCHAR(40),
    status VARCHAR(20) NOT NULL DEFAULT 'Invited',
    last_login_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, email)
);

-- 8. Subscription Plans
CREATE TABLE subscription_plans (
    id VARCHAR(40) PRIMARY KEY,
    code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    tagline VARCHAR(255),
    monthly_price NUMERIC(10,2) NOT NULL,
    annual_price NUMERIC(10,2) NOT NULL,
    student_limit INT NOT NULL, -- -1 = unlimited
    priority_support BOOLEAN NOT NULL DEFAULT FALSE,
    modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 9. Tenant Subscriptions
CREATE TABLE tenant_subscriptions (
    id VARCHAR(40) PRIMARY KEY,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id VARCHAR(40) NOT NULL REFERENCES subscription_plans(id),
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('Monthly','Annual')),
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    base_amount NUMERIC(10,2) NOT NULL,
    discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
    net_amount NUMERIC(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Active','Trial','Expired','Cancelled')),
    auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 10. Subscription Invoices
CREATE TABLE subscription_invoices (
    id VARCHAR(40) PRIMARY KEY,
    invoice_no VARCHAR(50) UNIQUE NOT NULL,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    subscription_id VARCHAR(40) NOT NULL REFERENCES tenant_subscriptions(id),
    billing_period VARCHAR(60) NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_due NUMERIC(10,2) NOT NULL,
    paid_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Paid','Pending','Overdue'))
);

-- 11. Subscription Payments
CREATE TABLE subscription_payments (
    id VARCHAR(40) PRIMARY KEY,
    invoice_id VARCHAR(40) NOT NULL REFERENCES subscription_invoices(id) ON DELETE CASCADE,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    amount NUMERIC(10,2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    transaction_ref VARCHAR(120) UNIQUE NOT NULL,
    paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 12. Tenant Modules (Plan Entitlements & Overrides)
CREATE TABLE tenant_modules (
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    module_key VARCHAR(64) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, module_key)
);

-- 13. Tenant Settings
CREATE TABLE tenant_settings (
    tenant_id VARCHAR(40) PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    currency VARCHAR(8) NOT NULL DEFAULT 'USD',
    attendance_warning_threshold NUMERIC(5,2) NOT NULL DEFAULT 85.00,
    whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    settings_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- 14. Tenant Audit Logs
CREATE TABLE tenant_audit_logs (
    id VARCHAR(40) PRIMARY KEY,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id VARCHAR(40) NOT NULL,
    role VARCHAR(40) NOT NULL,
    action VARCHAR(80) NOT NULL,
    details TEXT,
    ip_address VARCHAR(64),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. Platform Audit Logs
CREATE TABLE platform_audit_logs (
    id VARCHAR(40) PRIMARY KEY,
    actor_id VARCHAR(40) NOT NULL REFERENCES platform_users(id),
    action VARCHAR(80) NOT NULL,
    target_tenant_id VARCHAR(40) REFERENCES tenants(id),
    details TEXT,
    ip_address VARCHAR(64),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. Tenant Invitations
CREATE TABLE tenant_invitations (
    id VARCHAR(40) PRIMARY KEY,
    tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Pending','Accepted','Expired','Revoked')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Enforce tenant_id & Indexes on School-Scoped Tables
ALTER TABLE students ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id);
ALTER TABLE classes ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id);
ALTER TABLE fees ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(40) NOT NULL REFERENCES tenants(id);

CREATE INDEX idx_students_tenant ON students(tenant_id);
CREATE INDEX idx_teachers_tenant ON teachers(tenant_id);
CREATE INDEX idx_attendance_tenant_date ON attendance(tenant_id, date);
CREATE INDEX idx_subscriptions_tenant ON tenant_subscriptions(tenant_id);
CREATE INDEX idx_invoices_tenant_status ON subscription_invoices(tenant_id, status);
CREATE INDEX idx_platform_audit_tenant ON platform_audit_logs(target_tenant_id);

-- PostgreSQL Row-Level Security (RLS)
-- Application sets: SET LOCAL app.current_tenant_id = '<tenant_id_from_jwt>';
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_students ON students
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_teachers ON teachers
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_attendance ON attendance
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_fees ON fees
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_audit ON tenant_audit_logs
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
