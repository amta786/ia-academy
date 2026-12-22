import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Building2, Plus, ArrowUpRight, AlertTriangle } from 'lucide-react';
import type {
  Tenant,
  TenantAdmin,
  SubscriptionInvoice,
  TenantSubscription,
} from '../../types';
import {
  PLATFORM_GROWTH_SERIES,
  TENANT_REPORTED_STUDENT_COUNTS,
} from '../../data/platformSeed';

interface SuperAdminDashboardProps {
  tenants: Tenant[];
  tenantAdmins: TenantAdmin[];
  subscriptions: TenantSubscription[];
  invoices: SubscriptionInvoice[];
  onRegisterSchool: () => void;
  onNavigateTab: (tab: string) => void;
  onOpenSchoolWorkspace: (tenantId: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  Active: '#10b981',
  Trial: '#38bdf8',
  Suspended: '#f59e0b',
  Expired: '#ef4444',
  Pending: '#a78bfa',
  Deactivated: '#64748b',
};

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  tenants,
  tenantAdmins,
  subscriptions,
  invoices,
  onRegisterSchool,
  onNavigateTab,
  onOpenSchoolWorkspace,
}) => {
  const metrics = useMemo(() => {
    const active = tenants.filter(t => t.status === 'Active').length;
    const trial = tenants.filter(t => t.status === 'Trial').length;
    const suspended = tenants.filter(t => t.status === 'Suspended').length;
    const inactive = tenants.filter(t =>
      ['Expired', 'Deactivated', 'Pending'].includes(t.status)
    ).length;

    const totalStudents = tenants.reduce(
      (sum, t) => sum + (TENANT_REPORTED_STUDENT_COUNTS[t.id] ?? 0),
      0
    );
    const totalTeachers = tenants.reduce((sum, t) => sum + (t.totalTeachersCount ?? 0), 0);
    const totalAdmins = tenantAdmins.length;

    const mrr = subscriptions
      .filter(s => s.status === 'Active')
      .reduce((sum, s) => sum + (s.billingCycle === 'Annual' ? Math.round(s.netAmount / 12) : s.netAmount), 0);

    const pendingInvoices = invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue');
    const pendingAmount = pendingInvoices.reduce((sum, i) => sum + (i.totalDue - i.paidAmount), 0);

    const thirtyDaysAgo = '2026-11-21';
    const newRegistrations = tenants.filter(t => t.createdAt >= thirtyDaysAgo).length;

    const expiryAlerts = tenants.filter(t => {
      const diffMs = new Date(t.subscriptionExpiryDate).getTime() - new Date('2026-12-21').getTime();
      const diffDays = diffMs / 86_400_000;
      return diffDays <= 30 && t.status !== 'Deactivated';
    });

    return {
      totalSchools: tenants.length,
      active,
      inactive,
      suspended,
      trial,
      totalStudents,
      totalTeachers,
      totalAdmins,
      mrr,
      pendingAmount,
      pendingCount: pendingInvoices.length,
      newRegistrations,
      expiryAlerts,
    };
  }, [tenants, tenantAdmins, subscriptions, invoices]);

  const studentDistribution = useMemo(
    () =>
      tenants.map(t => ({
        name: t.schoolCode,
        fullName: t.name,
        students: TENANT_REPORTED_STUDENT_COUNTS[t.id] ?? 0,
      })),
    [tenants]
  );

  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of tenants) {
      counts[t.status] = (counts[t.status] ?? 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: STATUS_COLORS[name] ?? '#64748b',
    }));
  }, [tenants]);

  const growthSeries = useMemo(() => {
    const last = PLATFORM_GROWTH_SERIES[PLATFORM_GROWTH_SERIES.length - 1];
    return PLATFORM_GROWTH_SERIES.map((pt, idx) =>
      idx === PLATFORM_GROWTH_SERIES.length - 1
        ? { ...pt, schools: metrics.totalSchools, students: metrics.totalStudents, revenue: metrics.mrr || last.revenue }
        : pt
    );
  }, [metrics]);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs text-slate-400">Platform Super Admin · Multi-School SaaS</p>
          <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
            Platform Overview
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Aggregate health, subscription revenue, and client school operations across all tenants.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigateTab('platform_subscriptions')}
            className="px-4 py-2 text-sm font-medium text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Manage Plans
          </button>
          <button
            onClick={onRegisterSchool}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register School</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid — 12 metrics organized cleanly with hairline dividers */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-800 border border-slate-800 rounded-lg overflow-hidden">
        {[
          { label: 'Registered Schools', value: metrics.totalSchools, sub: `${metrics.newRegistrations} new (30d)` },
          { label: 'Active Schools', value: metrics.active, sub: 'Full access enabled', tone: 'text-emerald-400' },
          { label: 'Trial Schools', value: metrics.trial, sub: 'Evaluation period', tone: 'text-sky-400' },
          { label: 'Suspended Schools', value: metrics.suspended, sub: 'Access paused', tone: 'text-amber-400' },
          { label: 'Inactive / Expired', value: metrics.inactive, sub: 'Renewal or archived', tone: 'text-rose-400' },
          { label: 'Expiry Alerts', value: metrics.expiryAlerts.length, sub: 'Within 30 days', tone: metrics.expiryAlerts.length > 0 ? 'text-amber-400' : 'text-slate-300' },
          { label: 'Total Students', value: metrics.totalStudents.toLocaleString(), sub: 'Across all tenants' },
          { label: 'Total Teachers', value: metrics.totalTeachers.toLocaleString(), sub: 'Verified faculty' },
          { label: 'School Admins', value: metrics.totalAdmins, sub: 'Tenant administrators' },
          { label: 'Monthly Revenue (MRR)', value: `$${metrics.mrr.toLocaleString()}`, sub: 'Active subscriptions', tone: 'text-emerald-400' },
          { label: 'Pending Payments', value: `$${metrics.pendingAmount.toLocaleString()}`, sub: `${metrics.pendingCount} open invoices`, tone: metrics.pendingAmount > 0 ? 'text-amber-400' : 'text-slate-300' },
          { label: 'New Registrations', value: metrics.newRegistrations, sub: 'Last 30 days' },
        ].map((item, idx) => (
          <div key={idx} className="bg-slate-900 p-4 flex flex-col justify-between">
            <span className="text-xs text-slate-400">{item.label}</span>
            <span className={`text-2xl font-semibold tabular-nums mt-2 ${item.tone ?? 'text-white'}`}>
              {item.value}
            </span>
            <span className="text-xs text-slate-500 mt-1">{item.sub}</span>
          </div>
        ))}
      </div>

      {/* Expiry Alerts Strip */}
      {metrics.expiryAlerts.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-white">Subscription Expiry Alerts</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {metrics.expiryAlerts.map(t => `${t.name} (${t.subscriptionExpiryDate})`).join(' · ')}
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('platform_subscriptions')}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            <span>Review renewals</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">School Registration Growth</h3>
            <span className="text-xs text-slate-400">Jul – Dec 2026</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthSeries}>
                <defs>
                  <linearGradient id="schoolsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }} />
                <Area type="monotone" dataKey="schools" stroke="#6366f1" strokeWidth={2} fill="url(#schoolsFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">School-wise Student Distribution</h3>
            <span className="text-xs text-slate-400">Aggregate enrollment</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
                  formatter={(value: any) => [Number(value).toLocaleString(), 'Students']}
                />
                <Bar dataKey="students" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Subscription Revenue (MRR)</h3>
            <span className="text-xs text-slate-400">USD / month</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'MRR']}
                />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Active vs Inactive Schools</h3>
            <span className="text-xs text-slate-400">By tenant status</span>
          </div>
          <div className="h-56 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusBreakdown} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={2}>
                    {statusBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2 pl-2">
              {statusBreakdown.map(s => (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="font-mono tabular-nums text-white">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Monthly Platform Growth</h3>
            <span className="text-xs text-slate-400">Students & revenue</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={growthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }} />
                <Bar dataKey="students" fill="#475569" radius={[3, 3, 0, 0]} />
                <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} dot={{ r: 2.5 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Client Schools Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Registered Client Schools</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated tenant directory. Individual student records require explicit school context entry.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('platform_schools')}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
          >
            View all schools
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-5 font-medium">School</th>
                <th className="py-3 px-4 font-medium">Tenant ID</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium text-right">Students</th>
                <th className="py-3 px-4 font-medium">Expiry</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tenants.map(t => (
                <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-indigo-300 shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{t.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {t.city}, {t.state} · {t.schoolBoard}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums">{t.id}</td>
                  <td className="py-3 px-4 text-xs text-slate-300">{t.planCode}</td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-slate-200">
                    {(TENANT_REPORTED_STUDENT_COUNTS[t.id] ?? 0).toLocaleString()} / {t.studentCapacity.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400">
                    {t.subscriptionExpiryDate}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium">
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
                  <td className="py-3 px-5 text-right">
                    <button
                      onClick={() => onOpenSchoolWorkspace(t.id)}
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
                    >
                      Open school
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
