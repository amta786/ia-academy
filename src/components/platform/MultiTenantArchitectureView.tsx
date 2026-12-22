import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

const MULTI_TENANT_TABLES = [
  { name: 'tenants', cols: 'id PK, school_code UNIQUE, slug UNIQUE, name, registration_number, school_type, school_board, city, state, country, student_capacity, status, dashboard_url' },
  { name: 'tenant_domains', cols: 'id PK, tenant_id FK, domain UNIQUE, is_primary, verified, ssl_status' },
  { name: 'platform_users', cols: 'id PK, name, email UNIQUE, password_hash, status, last_login_at' },
  { name: 'platform_roles', cols: 'id PK, code UNIQUE, name' },
  { name: 'platform_permissions', cols: 'id PK, code UNIQUE, label, description' },
  { name: 'platform_role_permissions', cols: 'role_id PK/FK, permission_id PK/FK' },
  { name: 'tenant_admins', cols: 'id PK, tenant_id FK, name, email, password_hash, phone, status, last_login_at' },
  { name: 'subscription_plans', cols: 'id PK, code UNIQUE, name, monthly_price, annual_price, student_limit, modules_json' },
  { name: 'tenant_subscriptions', cols: 'id PK, tenant_id FK, plan_id FK, billing_cycle, start_date, expiry_date, discount_percent, net_amount, status' },
  { name: 'subscription_invoices', cols: 'id PK, invoice_no UNIQUE, tenant_id FK, subscription_id FK, total_due, paid_amount, due_date, status' },
  { name: 'subscription_payments', cols: 'id PK, invoice_id FK, tenant_id FK, amount, payment_method, transaction_ref UNIQUE, paid_at' },
  { name: 'tenant_modules', cols: 'tenant_id PK/FK, module_key PK, enabled, updated_at' },
  { name: 'tenant_settings', cols: 'tenant_id PK/FK, timezone, currency, attendance_warning_threshold, whatsapp_enabled' },
  { name: 'tenant_audit_logs', cols: 'id PK, tenant_id FK, user_id, role, action, details, ip_address, created_at' },
  { name: 'platform_audit_logs', cols: 'id PK, actor_id FK, action, target_tenant_id FK, details, ip_address, created_at' },
  { name: 'tenant_invitations', cols: 'id PK, tenant_id FK, email, role, token_hash UNIQUE, expires_at, status' },
];

const API_ENDPOINTS = [
  ['POST', '/api/platform/tenants', 'Register client school & auto-provision tenant ID + admin invite'],
  ['GET', '/api/platform/tenants', 'List all client schools with aggregate enrollment counts'],
  ['GET', '/api/platform/tenants/{tenantId}', 'Inspect tenant metadata, admins, subscriptions, and logs'],
  ['PUT', '/api/platform/tenants/{tenantId}', 'Update school details, capacity, and enabled modules'],
  ['PATCH', '/api/platform/tenants/{tenantId}/status', 'Activate, suspend, expire, reactivate, or deactivate school'],
  ['POST', '/api/platform/tenants/{tenantId}/invite-admin', 'Issue expiring invitation token for a new school admin'],
  ['POST', '/api/platform/tenants/{tenantId}/reset-access', 'Rotate active sessions and issue secure reset token'],
  ['POST', '/api/platform/subscriptions/plans', 'Create a new SaaS subscription plan tier'],
  ['GET', '/api/platform/subscriptions/plans', 'List all subscription plans with pricing & module limits'],
  ['POST', '/api/platform/tenants/{tenantId}/subscriptions', 'Assign plan with cycle, expiry, and discount'],
  ['GET', '/api/platform/tenants/{tenantId}/subscriptions', 'Get subscription history for a client school'],
  ['PATCH', '/api/platform/subscriptions/{subscriptionId}', 'Extend expiry, toggle auto-renew, or update status'],
  ['GET', '/api/school/dashboard', 'Tenant-isolated KPIs derived strictly from JWT session'],
  ['GET', '/api/school/students', 'List students belonging exclusively to session tenant_id'],
  ['POST', '/api/school/students', 'Enroll student (ignores body tenant_id, checks plan cap)'],
  ['GET', '/api/school/teachers', 'List teachers belonging exclusively to session tenant_id'],
  ['GET', '/api/school/attendance', 'Fetch tenant-isolated attendance records'],
  ['GET', '/api/school/fees', 'Fetch tenant-isolated student fee invoices'],
];

const RLS_SNIPPET = `-- PostgreSQL Row-Level Security (Module 23)
-- Migration file: backend/src/main/resources/db/migration/V2__multi_tenant_module23.sql

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_students ON students
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_teachers ON teachers
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- Spring Boot TenantSecurityFilter sets per-transaction scope:
-- SELECT set_config('app.current_tenant_id', :tenantIdFromJwt, true);`;

export const MultiTenantArchitectureView: React.FC = () => {
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-5">
        <p className="text-xs text-slate-400">Architecture & Security</p>
        <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
          Multi-Tenant Schema, RLS & API Specification
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          16 PostgreSQL platform tables, Row-Level Security isolation policies, and tenant-aware REST endpoints.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white">16 Multi-Tenant PostgreSQL Tables</h3>
          </div>
          <div className="divide-y divide-slate-800/80 max-h-[460px] overflow-y-auto">
            {MULTI_TENANT_TABLES.map((tbl, i) => (
              <div key={tbl.name} className="px-5 py-3 text-xs">
                <p className="font-mono font-medium text-indigo-300">
                  {String(i + 1).padStart(2, '0')}. {tbl.name}
                </p>
                <p className="text-slate-400 font-mono mt-1 leading-relaxed">{tbl.cols}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">PostgreSQL Row-Level Security Policy</h3>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(RLS_SNIPPET);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy SQL'}</span>
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-emerald-300 overflow-x-auto flex-1 leading-relaxed bg-slate-950/60">
            {RLS_SNIPPET}
          </pre>
          <div className="px-5 py-3 border-t border-slate-800 text-xs text-slate-400">
            Source files generated in <span className="font-mono text-slate-300">backend/src/main/resources/db/migration/V2__multi_tenant_module23.sql</span> and <span className="font-mono text-slate-300">TenantSecurityFilter.java</span>.
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-white">Platform, Subscription & School Admin APIs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-5 font-medium">Method</th>
                <th className="py-2.5 px-4 font-medium">Endpoint</th>
                <th className="py-2.5 px-5 font-medium">Purpose & Tenant Isolation Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {API_ENDPOINTS.map(([method, path, desc]) => (
                <tr key={`${method}-${path}`} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-5 font-mono font-semibold text-sky-400 whitespace-nowrap">{method}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-200 whitespace-nowrap">{path}</td>
                  <td className="py-2.5 px-5 text-slate-400">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
