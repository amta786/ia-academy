import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  X,
  Check,
  Copy,
  KeyRound,
  ShieldBan,
  Play,
  SlidersHorizontal,
  ExternalLink,
  History,
} from 'lucide-react';
import type {
  Tenant,
  TenantStatus,
  SubscriptionPlan,
  SchoolModuleKey,
  TenantAdmin,
  TenantInvitation,
  TenantAuditLog,
} from '../../types';
import { ALL_SCHOOL_MODULES, TENANT_REPORTED_STUDENT_COUNTS } from '../../data/platformSeed';

interface SchoolsManagerProps {
  tenants: Tenant[];
  plans: SubscriptionPlan[];
  tenantAdmins: TenantAdmin[];
  invitations: TenantInvitation[];
  tenantAuditLogs: TenantAuditLog[];
  openRegisterOnMount?: boolean;
  onRegisterClosed?: () => void;
  onCreateTenant: (payload: any) => { tenant: Tenant; credentials: { email: string; tempPassword: string; invitationToken: string; loginUrl: string } };
  onUpdateTenant: (tenantId: string, updates: Partial<Tenant>) => void;
  onChangeStatus: (tenantId: string, status: TenantStatus) => void;
  onInviteAdmin: (tenantId: string, email: string, name: string) => TenantInvitation;
  onResetAccess: (tenantId: string) => string;
  onOpenSchoolWorkspace: (tenantId: string) => void;
}

const ALL_STATUSES: ('All' | TenantStatus)[] = [
  'All', 'Active', 'Trial', 'Pending', 'Suspended', 'Expired', 'Deactivated',
];

export const SchoolsManager: React.FC<SchoolsManagerProps> = ({
  tenants,
  plans,
  tenantAdmins,
  invitations,
  tenantAuditLogs,
  openRegisterOnMount,
  onRegisterClosed,
  onCreateTenant,
  onUpdateTenant,
  onChangeStatus,
  onInviteAdmin,
  onResetAccess,
  onOpenSchoolWorkspace,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TenantStatus>('All');
  const [showRegister, setShowRegister] = useState(Boolean(openRegisterOnMount));
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    schoolName: string;
    tenantId: string;
    schoolCode: string;
    email: string;
    tempPassword: string;
    invitationToken: string;
    loginUrl: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    logo: '',
    schoolCode: '',
    registrationNumber: '',
    schoolType: 'Private' as Tenant['schoolType'],
    schoolBoard: 'CBSE' as Tenant['schoolBoard'],
    address: '',
    city: '',
    state: '',
    country: 'India',
    pinCode: '',
    email: '',
    contactNumber: '',
    principalName: '',
    website: '',
    academicYear: '2026-2027',
    studentCapacity: 500,
    planId: plans[1]?.id ?? plans[0]?.id ?? 'plan-standard',
    subscriptionStartDate: '2026-12-21',
    subscriptionExpiryDate: '2027-12-21',
    status: 'Trial' as TenantStatus,
    adminName: '',
    adminEmail: '',
  });

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter(t => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.schoolCode.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.principalName.toLowerCase().includes(q)
      );
    });
  }, [tenants, search, statusFilter]);

  const selectedTenant = tenants.find(t => t.id === selectedTenantId) ?? null;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const closeRegister = () => {
    setShowRegister(false);
    onRegisterClosed?.();
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreateTenant(form);
    setCreatedCredentials({
      schoolName: res.tenant.name,
      tenantId: res.tenant.id,
      schoolCode: res.tenant.schoolCode,
      ...res.credentials,
    });
    closeRegister();
    setForm(f => ({
      ...f,
      name: '',
      logo: '',
      schoolCode: '',
      registrationNumber: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      email: '',
      contactNumber: '',
      principalName: '',
      website: '',
      adminName: '',
      adminEmail: '',
    }));
  };

  const toggleModule = (tenant: Tenant, key: SchoolModuleKey) => {
    const has = tenant.enabledModules.includes(key);
    const next = has
      ? tenant.enabledModules.filter(m => m !== key)
      : [...tenant.enabledModules, key];
    onUpdateTenant(tenant.id, { enabledModules: next });
    notify(`${has ? 'Disabled' : 'Enabled'} module "${key.replace(/_/g, ' ')}" for ${tenant.name}.`);
  };

  const extendExpiry = (tenant: Tenant, months: number) => {
    const base = new Date(tenant.subscriptionExpiryDate);
    base.setMonth(base.getMonth() + months);
    const nextDate = base.toISOString().split('T')[0];
    onUpdateTenant(tenant.id, {
      subscriptionExpiryDate: nextDate,
      status: tenant.status === 'Expired' ? 'Active' : tenant.status,
    });
    notify(`Extended ${tenant.name} subscription to ${nextDate}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs text-slate-400">Platform Super Admin · Tenants</p>
          <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
            Client Schools & Access Management
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Register new schools, manage lifecycle status, restrict plan modules, and issue admin invitations.
          </p>
        </div>
        <button
          onClick={() => setShowRegister(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Register Client School</span>
        </button>
      </div>

      {feedback && (
        <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by school name, tenant ID, code, city, or principal..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
          {ALL_STATUSES.map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Schools Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-5 font-medium">School & Code</th>
                <th className="py-3 px-4 font-medium">Tenant ID</th>
                <th className="py-3 px-4 font-medium">Principal & Contact</th>
                <th className="py-3 px-4 font-medium">Plan & Expiry</th>
                <th className="py-3 px-4 font-medium text-right">Capacity</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                    No schools match the current search or status filter.
                  </td>
                </tr>
              ) : (
                filteredTenants.map(t => (
                  <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-white">{t.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {t.schoolCode} · {t.schoolBoard} · {t.city}, {t.country}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-xs text-slate-200 tabular-nums">{t.id}</p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5">{t.dashboardUrl}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs text-slate-200">{t.principalName}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{t.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-slate-200">{t.planCode}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                        Exp {t.subscriptionExpiryDate}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-200">
                      {(TENANT_REPORTED_STUDENT_COUNTS[t.id] ?? 0).toLocaleString()} / {t.studentCapacity.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span
                        className={
                          t.status === 'Active'
                            ? 'text-emerald-400'
                            : t.status === 'Trial'
                            ? 'text-sky-400'
                            : t.status === 'Suspended'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          onClick={() => setSelectedTenantId(t.id)}
                          className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
                        >
                          Manage
                        </button>
                        <button
                          onClick={() => onOpenSchoolWorkspace(t.id)}
                          className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Enter</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tenant Management Drawer / Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <p className="text-xs font-mono text-slate-400">
                  {selectedTenant.id} · {selectedTenant.schoolCode} · {selectedTenant.dashboardUrl}
                </p>
                <h3 className="text-xl font-semibold text-white mt-1">{selectedTenant.name}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedTenant.address}, {selectedTenant.city}, {selectedTenant.state} {selectedTenant.pinCode} · {selectedTenant.schoolType} · {selectedTenant.schoolBoard}
                </p>
              </div>
              <button
                onClick={() => setSelectedTenantId(null)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lifecycle Status Controls */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-white">School Access Lifecycle</h4>
              <div className="flex flex-wrap gap-2">
                {selectedTenant.status !== 'Active' && (
                  <button
                    onClick={() => {
                      onChangeStatus(selectedTenant.id, 'Active');
                      notify(`${selectedTenant.name} activated.`);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-500 flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{selectedTenant.status === 'Suspended' ? 'Reactivate School' : 'Activate School'}</span>
                  </button>
                )}
                {selectedTenant.status !== 'Suspended' && selectedTenant.status !== 'Deactivated' && (
                  <button
                    onClick={() => {
                      onChangeStatus(selectedTenant.id, 'Suspended');
                      notify(`${selectedTenant.name} suspended temporarily.`);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-amber-600 text-white rounded-md hover:bg-amber-500 flex items-center gap-1.5"
                  >
                    <ShieldBan className="w-3.5 h-3.5" />
                    <span>Suspend School</span>
                  </button>
                )}
                {selectedTenant.status !== 'Deactivated' && (
                  <button
                    onClick={() => {
                      onChangeStatus(selectedTenant.id, 'Deactivated');
                      notify(`${selectedTenant.name} permanently deactivated.`);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-slate-800 border border-rose-800 text-rose-300 rounded-md hover:bg-rose-950"
                  >
                    Deactivate
                  </button>
                )}
                <button
                  onClick={() => extendExpiry(selectedTenant, 6)}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200 rounded-md hover:bg-slate-700"
                >
                  Extend +6 Months
                </button>
                <button
                  onClick={() => {
                    const token = onResetAccess(selectedTenant.id);
                    notify(`Access rotated. Secure password reset token issued: ${token}`);
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200 rounded-md hover:bg-slate-700 flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Reset Admin Access</span>
                </button>
              </div>
            </div>

            {/* Capacity & Subscription Settings */}
            <div className="border-t border-slate-800 pt-5 space-y-3">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                <span>Student Capacity & Plan Assignment</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Subscription Plan</label>
                  <select
                    value={selectedTenant.planId}
                    onChange={e => {
                      const plan = plans.find(p => p.id === e.target.value);
                      if (plan) {
                        onUpdateTenant(selectedTenant.id, {
                          planId: plan.id,
                          planCode: plan.code,
                          enabledModules: [...plan.modules],
                          studentCapacity: plan.studentLimit > 0 ? plan.studentLimit : selectedTenant.studentCapacity,
                        });
                        notify(`Assigned ${plan.name} plan to ${selectedTenant.name}.`);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white"
                  >
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.studentLimit === -1 ? 'Unlimited' : `${p.studentLimit} students`})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Student Capacity Limit</label>
                  <input
                    type="number"
                    min={10}
                    value={selectedTenant.studentCapacity}
                    onChange={e =>
                      onUpdateTenant(selectedTenant.id, {
                        studentCapacity: Math.max(10, Number(e.target.value) || 100),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Module Entitlements */}
            <div className="border-t border-slate-800 pt-5 space-y-3">
              <h4 className="text-sm font-semibold text-white">Enabled Modules (Plan & Overrides)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ALL_SCHOOL_MODULES.map(mod => {
                  const enabled = selectedTenant.enabledModules.includes(mod.key);
                  return (
                    <label
                      key={mod.key}
                      className="flex items-center justify-between px-3 py-2 rounded-md border border-slate-800 bg-slate-950 cursor-pointer hover:border-slate-700"
                    >
                      <span className="text-xs text-slate-200">{mod.label}</span>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleModule(selectedTenant, mod.key)}
                        className="accent-indigo-500 w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Admins & Invitations */}
            <div className="border-t border-slate-800 pt-5 space-y-3">
              <h4 className="text-sm font-semibold text-white">School Administrators & Invitations</h4>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-950">
                {tenantAdmins
                  .filter(a => a.tenantId === selectedTenant.id)
                  .map(admin => (
                    <div key={admin.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-medium text-white">{admin.name}</p>
                        <p className="text-slate-400">{admin.email}</p>
                      </div>
                      <span className={admin.status === 'Active' ? 'text-emerald-400' : admin.status === 'Invited' ? 'text-sky-400' : 'text-rose-400'}>
                        {admin.status}
                      </span>
                    </div>
                  ))}
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!inviteEmail.trim()) return;
                  const inv = onInviteAdmin(selectedTenant.id, inviteEmail.trim(), inviteName.trim() || 'School Administrator');
                  notify(`Invitation sent to ${inv.email} (Token: ${inv.token})`);
                  setInviteEmail('');
                  setInviteName('');
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  placeholder="Admin name"
                  value={inviteName}
                  onChange={e => setInviteName(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                />
                <input
                  type="email"
                  required
                  placeholder="admin@school.edu"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 whitespace-nowrap"
                >
                  Send Invite
                </button>
              </form>

              {invitations.filter(i => i.tenantId === selectedTenant.id).length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs text-slate-400">Issued Invitation Tokens</p>
                  {invitations
                    .filter(i => i.tenantId === selectedTenant.id)
                    .map(inv => (
                      <div key={inv.id} className="flex items-center justify-between text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-md">
                        <span className="text-slate-300 truncate">
                          {inv.email} · Expires {inv.expiresAt} · {inv.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(inv.id, inv.token)}
                          className="font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 shrink-0 ml-2"
                        >
                          {copiedKey === inv.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{inv.token}</span>
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Tenant Activity Logs */}
            <div className="border-t border-slate-800 pt-5 space-y-3">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-slate-400" />
                <span>School Activity Logs</span>
              </h4>
              <div className="space-y-2">
                {tenantAuditLogs.filter(l => l.tenantId === selectedTenant.id).length === 0 ? (
                  <p className="text-xs text-slate-500">No recent tenant activity logged yet.</p>
                ) : (
                  tenantAuditLogs
                    .filter(l => l.tenantId === selectedTenant.id)
                    .map(log => (
                      <div key={log.id} className="text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-md">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-200">{log.action} · {log.userName}</span>
                          <span className="font-mono text-slate-500">{log.timestamp}</span>
                        </div>
                        <p className="text-slate-400 mt-1">{log.details}</p>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Client School Registration Modal */}
      {showRegister && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
              <div>
                <h3 className="text-lg font-semibold text-white">Register New Client School</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automatically provisions Tenant ID, School Code, Admin Account, Invitation Token, and Dashboard URL.
                </p>
              </div>
              <button onClick={closeRegister} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitRegister} className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Name *</label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Riverdale Modern Academy" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Code (auto if blank)</label>
                  <input value={form.schoolCode} onChange={e => setForm({ ...form, schoolCode: e.target.value })} placeholder="e.g. RMA-007" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Registration Number</label>
                  <input value={form.registrationNumber} onChange={e => setForm({ ...form, registrationNumber: e.target.value })} placeholder="REG-2026-8812" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Logo URL (optional)</label>
                  <input value={form.logo} onChange={e => setForm({ ...form, logo: e.target.value })} placeholder="https://..." className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Type</label>
                  <select value={form.schoolType} onChange={e => setForm({ ...form, schoolType: e.target.value as Tenant['schoolType'] })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="Private">Private</option>
                    <option value="Public">Public</option>
                    <option value="International">International</option>
                    <option value="Trust / Foundation">Trust / Foundation</option>
                    <option value="Coaching">Coaching</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Board</label>
                  <select value={form.schoolBoard} onChange={e => setForm({ ...form, schoolBoard: e.target.value as Tenant['schoolBoard'] })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB</option>
                    <option value="Cambridge">Cambridge</option>
                    <option value="State Board">State Board</option>
                    <option value="Common Core">Common Core</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">School Address</label>
                  <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Street address, campus block" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">City</label>
                  <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">State</label>
                  <input value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Country</label>
                  <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">PIN Code</label>
                  <input value={form.pinCode} onChange={e => setForm({ ...form, pinCode: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Email *</label>
                  <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="office@school.edu" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Contact Number</label>
                  <input value={form.contactNumber} onChange={e => setForm({ ...form, contactNumber: e.target.value })} placeholder="+91 98450 00000" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Principal Name</label>
                  <input value={form.principalName} onChange={e => setForm({ ...form, principalName: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">School Website</label>
                  <input value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://school.edu" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Academic Year</label>
                  <input value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Student Capacity</label>
                  <input type="number" min={10} value={form.studentCapacity} onChange={e => setForm({ ...form, studentCapacity: Number(e.target.value) || 100 })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Subscription Plan</label>
                  <select
                    value={form.planId}
                    onChange={e => {
                      const plan = plans.find(p => p.id === e.target.value);
                      setForm({
                        ...form,
                        planId: e.target.value,
                        studentCapacity: plan && plan.studentLimit > 0 ? plan.studentLimit : form.studentCapacity,
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ${p.monthlyPrice}/mo
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Initial Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TenantStatus })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="Trial">Trial</option>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Subscription Start Date</label>
                  <input type="date" value={form.subscriptionStartDate} onChange={e => setForm({ ...form, subscriptionStartDate: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Subscription Expiry Date</label>
                  <input type="date" value={form.subscriptionExpiryDate} onChange={e => setForm({ ...form, subscriptionExpiryDate: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Initial Admin Name</label>
                  <input value={form.adminName} onChange={e => setForm({ ...form, adminName: e.target.value })} placeholder="Defaults to Principal" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Initial Admin Login Email</label>
                  <input type="email" value={form.adminEmail} onChange={e => setForm({ ...form, adminEmail: e.target.value })} placeholder="Defaults to School Email" className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button type="button" onClick={closeRegister} className="px-4 py-2 text-sm text-slate-400 hover:text-white">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500">
                  Register & Provision Tenant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auto-generated Credentials Confirmation */}
      {createdCredentials && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-semibold text-white">School Provisioned: {createdCredentials.schoolName}</h3>
            <p className="text-xs text-slate-400">
              Share these auto-generated credentials or invitation token securely with the school administrator.
            </p>
            <div className="bg-slate-950 border border-slate-800 rounded-lg divide-y divide-slate-800 text-xs font-mono">
              {[
                ['Tenant ID', createdCredentials.tenantId],
                ['School Code', createdCredentials.schoolCode],
                ['Login Email', createdCredentials.email],
                ['Temporary Password', createdCredentials.tempPassword],
                ['Invitation Token', createdCredentials.invitationToken],
                ['Dashboard URL', createdCredentials.loginUrl],
              ].map(([label, val]) => (
                <div key={label} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400 font-sans">{label}</span>
                  <button
                    onClick={() => copyText(label, val)}
                    className="text-indigo-300 hover:text-indigo-200 flex items-center gap-1.5"
                  >
                    <span>{val}</span>
                    {copiedKey === label ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setCreatedCredentials(null)}
                className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
