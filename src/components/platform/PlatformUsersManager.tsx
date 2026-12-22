import React, { useState } from 'react';
import { Plus, X, KeyRound } from 'lucide-react';
import type { PlatformUser, PlatformPermissionKey, PlatformAuditLog } from '../../types';
import { ALL_PLATFORM_PERMISSIONS } from '../../data/platformSeed';

interface PlatformUsersManagerProps {
  platformUsers: PlatformUser[];
  auditLogs: PlatformAuditLog[];
  onCreatePlatformUser: (user: Omit<PlatformUser, 'id' | 'status' | 'createdAt'>) => void;
  onUpdatePlatformUser: (id: string, updates: Partial<PlatformUser>) => void;
  onResetPlatformAccess: (id: string) => void;
}

export const PlatformUsersManager: React.FC<PlatformUsersManagerProps> = ({
  platformUsers,
  auditLogs,
  onCreatePlatformUser,
  onUpdatePlatformUser,
  onResetPlatformAccess,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    roleName: 'Platform Operations' as PlatformUser['roleName'],
    permissions: ['manage_schools', 'view_platform_reports'] as PlatformPermissionKey[],
  });

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const togglePermission = (user: PlatformUser, perm: PlatformPermissionKey) => {
    const has = user.permissions.includes(perm);
    const next = has ? user.permissions.filter(p => p !== perm) : [...user.permissions, perm];
    onUpdatePlatformUser(user.id, { permissions: next });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs text-slate-400">Platform Super Admin · Governance</p>
          <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
            Platform Administrators & Audit Logs
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Manage platform-level administrators, granular RBAC permissions, and immutable audit history.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Platform Admin</span>
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-200 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Permissions Matrix */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-3 px-5 font-medium">Administrator</th>
                <th className="py-3 px-3 font-medium">Status</th>
                {ALL_PLATFORM_PERMISSIONS.map(p => (
                  <th key={p.key} className="py-3 px-2 font-medium text-center max-w-[95px]">
                    {p.label}
                  </th>
                ))}
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {platformUsers.map(u => (
                <tr key={u.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-5">
                    <p className="font-medium text-white text-sm">{u.name}</p>
                    <p className="text-slate-400">{u.email} · {u.roleName}</p>
                  </td>
                  <td className="py-3 px-3 font-medium">
                    <span className={u.status === 'Active' ? 'text-emerald-400' : 'text-rose-400'}>
                      {u.status}
                    </span>
                  </td>
                  {ALL_PLATFORM_PERMISSIONS.map(p => (
                    <td key={p.key} className="py-3 px-2 text-center">
                      <input
                        type="checkbox"
                        checked={u.permissions.includes(p.key)}
                        onChange={() => togglePermission(u, p.key)}
                        className="accent-indigo-500 w-4 h-4 cursor-pointer"
                        aria-label={`${u.name} - ${p.label}`}
                      />
                    </td>
                  ))}
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        onClick={() => {
                          onResetPlatformAccess(u.id);
                          flash(`Password reset invitation issued for ${u.email}.`);
                        }}
                        className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                      <button
                        onClick={() => {
                          const next = u.status === 'Active' ? 'Disabled' : 'Active';
                          onUpdatePlatformUser(u.id, { status: next });
                          flash(`${u.name} account ${next.toLowerCase()}.`);
                        }}
                        className={u.status === 'Active' ? 'text-amber-400 hover:text-amber-300' : 'text-emerald-400 hover:text-emerald-300'}
                      >
                        {u.status === 'Active' ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Audit Logs */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-white">Platform Audit Trail</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Every registration, status transition, permission change, and access reset is recorded.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-3 px-5 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {auditLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-5 font-mono text-slate-400 tabular-nums whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-3 px-4 text-white font-medium whitespace-nowrap">{log.actorName}</td>
                  <td className="py-3 px-4 font-mono text-indigo-300 whitespace-nowrap">{log.action}</td>
                  <td className="py-3 px-4 text-slate-200 whitespace-nowrap">{log.targetName}</td>
                  <td className="py-3 px-5 text-slate-400">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Platform Admin Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Add Platform Administrator</h3>
              <button onClick={() => setShowAdd(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form
              onSubmit={e => {
                e.preventDefault();
                onCreatePlatformUser(form);
                flash(`Added platform administrator ${form.name}.`);
                setShowAdd(false);
                setForm({ name: '', email: '', roleName: 'Platform Operations', permissions: ['manage_schools', 'view_platform_reports'] });
              }}
              className="space-y-4 text-sm"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Email</label>
                <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Platform Role</label>
                <select value={form.roleName} onChange={e => setForm({ ...form, roleName: e.target.value as PlatformUser['roleName'] })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="Platform Operations">Platform Operations</option>
                  <option value="Billing Admin">Billing Admin</option>
                  <option value="Support Auditor">Support Auditor</option>
                  <option value="Primary Super Admin">Primary Super Admin</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-400">Granular Permissions</label>
                {ALL_PLATFORM_PERMISSIONS.map(p => (
                  <label key={p.key} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.permissions.includes(p.key)}
                      onChange={() =>
                        setForm(f => ({
                          ...f,
                          permissions: f.permissions.includes(p.key)
                            ? f.permissions.filter(x => x !== p.key)
                            : [...f.permissions, p.key],
                        }))
                      }
                      className="accent-indigo-500"
                    />
                    <span>{p.label} — <span className="text-slate-500">{p.description}</span></span>
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500">Create Administrator</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
