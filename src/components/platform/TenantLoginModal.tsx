import React, { useState } from 'react';
import { Lock, X, ShieldCheck } from 'lucide-react';
import type { Tenant, User } from '../../types';
import { clearAuthToken, loginToBackend } from '../../lib/apiClient';

interface TenantLoginModalProps {
  tenants: Tenant[];
  users: User[];
  onAuthenticated: (user: User, tenantId?: string) => void;
  onClose: () => void;
}

export const TenantLoginModal: React.FC<TenantLoginModalProps> = ({
  tenants,
  users,
  onAuthenticated,
  onClose,
}) => {
  const [schoolSlug, setSchoolSlug] = useState<string>('');
  const [email, setEmail] = useState('admin@iaacademy.edu');
  const [password, setPassword] = useState('••••••••');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    const localUser = users.find(u => u.email.toLowerCase() === normalizedEmail);
    const requestedTenant = schoolSlug ? tenants.find(t => t.slug === schoolSlug) : undefined;

    if (localUser) {
      const isSuperAdmin = localUser.role === 'super_admin';
      if (schoolSlug && !isSuperAdmin) {
        if (!requestedTenant || requestedTenant.id !== localUser.tenantId) {
          setError(
            `Cross-tenant login blocked. This account is not bound to /s/${schoolSlug}. Changing the URL cannot switch tenants.`
          );
          return;
        }
        if (requestedTenant.status === 'Suspended' || requestedTenant.status === 'Deactivated') {
          setError(`Access denied: ${requestedTenant.name} is currently ${requestedTenant.status.toLowerCase()}.`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    const targetTenantId = localUser?.role === 'super_admin'
      ? requestedTenant?.id
      : (localUser?.tenantId ?? requestedTenant?.id);

    const authResult = await loginToBackend(normalizedEmail, schoolSlug || undefined, targetTenantId);
    setIsSubmitting(false);

    if (!authResult.ok) {
      if (authResult.status === 403) {
        setError(authResult.error || 'Access denied by server.');
        return;
      }
      clearAuthToken();
      if (!localUser) {
        setError(authResult.error || 'No account matches that email address.');
        return;
      }
    }

    const authenticatedUser: User = localUser ?? {
      id: `remote-${Date.now()}`,
      tenantId: authResult.data?.tenantId,
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: authResult.data?.isPlatformSuperAdmin ? 'super_admin' : 'school_admin',
      schoolId: authResult.data?.tenantId ?? '',
      phone: '',
      status: 'active',
    };

    const isSuperAdmin = authenticatedUser.role === 'super_admin';
    onAuthenticated(
      authenticatedUser,
      isSuperAdmin ? requestedTenant?.id : (authResult.data?.tenantId ?? authenticatedUser.tenantId)
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-lg w-full max-w-md p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Tenant-Bound Authentication</span>
            </div>
            <h3 className="text-lg font-semibold text-white mt-1">Sign in to IA academy</h3>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              {schoolSlug ? `schoolmanagement.com/s/${schoolSlug}` : 'schoolmanagement.com/login'}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Login Portal URL</label>
            <select
              value={schoolSlug}
              onChange={e => setSchoolSlug(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono text-xs"
            >
              <option value="">Platform Login (/login)</option>
              {tenants.map(t => (
                <option key={t.id} value={t.slug}>
                  /s/{t.slug} — {t.name} ({t.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Account Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
            />
          </div>

          {error && (
            <div className="bg-rose-950/60 border border-rose-800 text-rose-200 px-3 py-2 rounded-md text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-500 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>{isSubmitting ? 'Authenticating...' : 'Authenticate Session'}</span>
          </button>
        </form>

        <div className="border-t border-slate-800 pt-4 space-y-2">
          <p className="text-xs text-slate-400">Sample accounts (click to autofill):</p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Super Admin', email: 'superadmin@iaacademy.edu', slug: '' },
              { label: 'IA academy Admin', email: 'admin@iaacademy.edu', slug: 'ia-academy' },
              { label: 'Green Valley Admin', email: 'rohan.admin@greenvalleyschool.edu', slug: 'green-valley-school' },
              { label: 'IA Teacher', email: 'teacher@iaacademy.edu', slug: 'ia-academy' },
            ].map(acc => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setSchoolSlug(acc.slug);
                  setError(null);
                }}
                className="px-2.5 py-1 text-xs bg-slate-950 border border-slate-700 text-slate-300 rounded-md hover:border-indigo-500"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
