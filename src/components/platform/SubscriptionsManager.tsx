import React, { useState } from 'react';
import { Plus, X, Download, Check } from 'lucide-react';
import type {
  SubscriptionPlan,
  Tenant,
  TenantSubscription,
  SubscriptionInvoice,
  SchoolModuleKey,
} from '../../types';
import { ALL_SCHOOL_MODULES } from '../../data/platformSeed';

interface SubscriptionsManagerProps {
  plans: SubscriptionPlan[];
  tenants: Tenant[];
  subscriptions: TenantSubscription[];
  invoices: SubscriptionInvoice[];
  onCreatePlan: (plan: Omit<SubscriptionPlan, 'id' | 'isActive'>) => void;
  onUpdatePlan: (planId: string, updates: Partial<SubscriptionPlan>) => void;
  onAssignSubscription: (payload: {
    tenantId: string;
    planId: string;
    billingCycle: 'Monthly' | 'Annual';
    discountPercent: number;
    expiryDate: string;
  }) => void;
  onMarkInvoicePaid: (invoiceId: string, method: string) => void;
}

export const SubscriptionsManager: React.FC<SubscriptionsManagerProps> = ({
  plans,
  tenants,
  subscriptions,
  invoices,
  onCreatePlan,
  onUpdatePlan,
  onAssignSubscription,
  onMarkInvoicePaid,
}) => {
  const [subTab, setSubTab] = useState<'plans' | 'subscriptions' | 'invoices'>('plans');
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [showAssign, setShowAssign] = useState(false);
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<SubscriptionInvoice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [assignForm, setAssignForm] = useState({
    tenantId: tenants[0]?.id ?? '',
    planId: plans[1]?.id ?? plans[0]?.id ?? '',
    billingCycle: 'Monthly' as 'Monthly' | 'Annual',
    discountPercent: 0,
    expiryDate: '2027-12-31',
  });

  const [newPlanForm, setNewPlanForm] = useState({
    code: 'PREMIUM' as SubscriptionPlan['code'],
    name: '',
    tagline: '',
    monthlyPrice: 399,
    annualPrice: 3990,
    studentLimit: 1000,
    prioritySupport: true,
    modules: ['students', 'teachers', 'attendance', 'examinations', 'basic_reports', 'fees'] as SchoolModuleKey[],
  });

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const downloadReceipt = (inv: SubscriptionInvoice) => {
    const lines = [
      'IA academy — Subscription Receipt',
      '=================================',
      `Invoice No: ${inv.invoiceNo}`,
      `School: ${inv.tenantName} (${inv.tenantId})`,
      `Plan: ${inv.planCode}`,
      `Billing Period: ${inv.billingPeriod}`,
      `Base Amount: $${inv.amount.toFixed(2)}`,
      `Discount: -$${inv.discountAmount.toFixed(2)}`,
      `Total Due: $${inv.totalDue.toFixed(2)}`,
      `Paid Amount: $${inv.paidAmount.toFixed(2)}`,
      `Status: ${inv.status}`,
      inv.paidAt ? `Paid Date: ${inv.paidAt}` : '',
      inv.transactionRef ? `Transaction Ref: ${inv.transactionRef}` : '',
    ].filter(Boolean);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inv.invoiceNo}-receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs text-slate-400">Platform Super Admin · Subscriptions & Billing</p>
          <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
            Plans, Subscriptions & Invoices
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Configure student limits, module entitlements, discounts, renewals, and subscription receipts.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setShowCreatePlan(true)}
            className="px-4 py-2 text-sm font-medium text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            New Plan
          </button>
          <button
            onClick={() => setShowAssign(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Plan</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-200 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
        {[
          { id: 'plans', label: `Subscription Plans (${plans.length})` },
          { id: 'subscriptions', label: `Tenant Subscriptions (${subscriptions.length})` },
          { id: 'invoices', label: `Invoices & Receipts (${invoices.length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Plans Grid */}
      {subTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {plans.map(plan => (
            <div key={plan.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-base font-semibold text-white">{plan.name}</h3>
                  <span className="text-xs font-mono text-slate-400">{plan.code}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{plan.tagline}</p>

                <div className="mt-4 pt-4 border-t border-slate-800">
                  <p className="text-2xl font-semibold text-white tabular-nums">
                    ${plan.monthlyPrice}
                    <span className="text-xs font-normal text-slate-400"> / month</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1 tabular-nums">
                    ${plan.annualPrice.toLocaleString()} / year · {plan.studentLimit === -1 ? 'Custom student limit' : `Up to ${plan.studentLimit.toLocaleString()} students`}
                  </p>
                </div>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
                  {plan.modules.slice(0, 7).map(mk => (
                    <li key={mk} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{ALL_SCHOOL_MODULES.find(m => m.key === mk)?.label ?? mk}</span>
                    </li>
                  ))}
                  {plan.modules.length > 7 && (
                    <li className="text-slate-500 pl-5">+ {plan.modules.length - 7} more modules</li>
                  )}
                </ul>
              </div>

              <button
                onClick={() => setEditingPlan(plan)}
                className="mt-5 w-full py-2 text-xs font-medium text-slate-200 bg-slate-950 border border-slate-700 rounded-md hover:bg-slate-800 transition-colors"
              >
                Edit Pricing & Limits
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tenant Subscriptions Table */}
      {subTab === 'subscriptions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">School</th>
                  <th className="py-3 px-4 font-medium">Plan & Cycle</th>
                  <th className="py-3 px-4 font-medium">Validity</th>
                  <th className="py-3 px-4 font-medium text-right">Base</th>
                  <th className="py-3 px-4 font-medium text-right">Discount</th>
                  <th className="py-3 px-4 font-medium text-right">Net</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {subscriptions.map(sub => {
                  const tenant = tenants.find(t => t.id === sub.tenantId);
                  return (
                    <tr key={sub.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-5">
                        <p className="font-medium text-white">{tenant?.name ?? sub.tenantId}</p>
                        <p className="text-xs font-mono text-slate-400">{sub.tenantId}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-200">{sub.planCode} · {sub.billingCycle}</td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-300">
                        {sub.startDate} → {sub.expiryDate}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-slate-300">${sub.baseAmount.toLocaleString()}</td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-slate-400">{sub.discountPercent}%</td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-white font-medium">${sub.netAmount.toLocaleString()}</td>
                      <td className="py-3 px-5 text-xs font-medium">
                        <span className={sub.status === 'Active' ? 'text-emerald-400' : sub.status === 'Trial' ? 'text-sky-400' : 'text-rose-400'}>
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoices & Payments Table */}
      {subTab === 'invoices' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">Invoice</th>
                  <th className="py-3 px-4 font-medium">School</th>
                  <th className="py-3 px-4 font-medium">Period & Plan</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Due Date</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-5 font-mono text-xs text-indigo-300 tabular-nums">{inv.invoiceNo}</td>
                    <td className="py-3 px-4 text-xs text-white font-medium">{inv.tenantName}</td>
                    <td className="py-3 px-4 text-xs text-slate-300">{inv.billingPeriod} · {inv.planCode}</td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-right text-white">${inv.totalDue.toLocaleString()}</td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400">{inv.dueDate}</td>
                    <td className="py-3 px-4 text-xs font-medium">
                      <span className={inv.status === 'Paid' ? 'text-emerald-400' : inv.status === 'Overdue' ? 'text-rose-400' : 'text-amber-400'}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      {inv.status === 'Paid' ? (
                        <button
                          onClick={() => setReceiptInvoice(inv)}
                          className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                        >
                          View Receipt
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            onMarkInvoicePaid(inv.id, 'Bank Transfer');
                            flash(`Recorded payment for ${inv.invoiceNo} (${inv.tenantName}).`);
                          }}
                          className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          Record Payment
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Edit Plan: {editingPlan.name}</h3>
              <button onClick={() => setEditingPlan(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Monthly Price ($)</label>
                <input type="number" value={editingPlan.monthlyPrice} onChange={e => setEditingPlan({ ...editingPlan, monthlyPrice: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Annual Price ($)</label>
                <input type="number" value={editingPlan.annualPrice} onChange={e => setEditingPlan({ ...editingPlan, annualPrice: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Student Limit (-1 for unlimited)</label>
                <input type="number" value={editingPlan.studentLimit} onChange={e => setEditingPlan({ ...editingPlan, studentLimit: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setEditingPlan(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
              <button
                onClick={() => {
                  onUpdatePlan(editingPlan.id, {
                    monthlyPrice: editingPlan.monthlyPrice,
                    annualPrice: editingPlan.annualPrice,
                    studentLimit: editingPlan.studentLimit,
                  });
                  flash(`Updated ${editingPlan.name} plan pricing and student limit.`);
                  setEditingPlan(null);
                }}
                className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Subscription Modal */}
      {showAssign && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Assign Plan to School</h3>
              <button onClick={() => setShowAssign(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Client School</label>
                <select value={assignForm.tenantId} onChange={e => setAssignForm({ ...assignForm, tenantId: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  {tenants.map(t => <option key={t.id} value={t.id}>{t.name} ({t.schoolCode})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Plan</label>
                  <select value={assignForm.planId} onChange={e => setAssignForm({ ...assignForm, planId: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    {plans.map(p => <option key={p.id} value={p.id}>{p.name} (${p.monthlyPrice}/mo)</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Billing Cycle</label>
                  <select value={assignForm.billingCycle} onChange={e => setAssignForm({ ...assignForm, billingCycle: e.target.value as 'Monthly' | 'Annual' })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Discount (%)</label>
                  <input type="number" min={0} max={100} value={assignForm.discountPercent} onChange={e => setAssignForm({ ...assignForm, discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Expiry Date</label>
                  <input type="date" value={assignForm.expiryDate} onChange={e => setAssignForm({ ...assignForm, expiryDate: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowAssign(false)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
              <button
                onClick={() => {
                  onAssignSubscription(assignForm);
                  flash('Subscription assigned and invoice generated.');
                  setShowAssign(false);
                }}
                className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
              >
                Assign & Generate Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Plan Modal */}
      {showCreatePlan && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Create Subscription Plan</h3>
              <button onClick={() => setShowCreatePlan(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form
              onSubmit={e => {
                e.preventDefault();
                onCreatePlan(newPlanForm);
                flash(`Created subscription plan "${newPlanForm.name}".`);
                setShowCreatePlan(false);
              }}
              className="space-y-3 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Plan name" value={newPlanForm.name} onChange={e => setNewPlanForm({ ...newPlanForm, name: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
                <select value={newPlanForm.code} onChange={e => setNewPlanForm({ ...newPlanForm, code: e.target.value as SubscriptionPlan['code'] })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white">
                  <option value="BASIC">BASIC</option>
                  <option value="STANDARD">STANDARD</option>
                  <option value="PREMIUM">PREMIUM</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>
              <input placeholder="Target audience tagline" value={newPlanForm.tagline} onChange={e => setNewPlanForm({ ...newPlanForm, tagline: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" placeholder="Monthly $" value={newPlanForm.monthlyPrice} onChange={e => setNewPlanForm({ ...newPlanForm, monthlyPrice: Number(e.target.value) })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                <input type="number" placeholder="Annual $" value={newPlanForm.annualPrice} onChange={e => setNewPlanForm({ ...newPlanForm, annualPrice: Number(e.target.value) })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                <input type="number" placeholder="Student cap" value={newPlanForm.studentLimit} onChange={e => setNewPlanForm({ ...newPlanForm, studentLimit: Number(e.target.value) })} className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreatePlan(false)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500">Create Plan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {receiptInvoice && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-md space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <p className="text-xs text-slate-400">IA academy Subscription Receipt</p>
                <h3 className="text-lg font-mono text-white mt-0.5">{receiptInvoice.invoiceNo}</h3>
              </div>
              <button onClick={() => setReceiptInvoice(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-slate-400">School</span><span className="text-white">{receiptInvoice.tenantName}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Plan</span><span className="text-white">{receiptInvoice.planCode}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Period</span><span className="text-white">{receiptInvoice.billingPeriod}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Base Amount</span><span className="font-mono text-white">${receiptInvoice.amount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Discount</span><span className="font-mono text-slate-300">-${receiptInvoice.discountAmount.toFixed(2)}</span></div>
              <div className="flex justify-between border-t border-slate-800 pt-2 font-semibold"><span className="text-slate-200">Total Paid</span><span className="font-mono text-emerald-400">${receiptInvoice.paidAmount.toFixed(2)}</span></div>
              {receiptInvoice.transactionRef && (
                <div className="flex justify-between"><span className="text-slate-400">Reference</span><span className="font-mono text-slate-300">{receiptInvoice.transactionRef}</span></div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => downloadReceipt(receiptInvoice)} className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Download Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
