import { useState } from 'react';
import { PRICING_TIERS, type PricingTier } from '../data/templates';
import type { BillingCycle, PlanId, PurchaseRecord } from '../types';

interface BillingViewProps {
  currentPlan: PlanId;
  currentCycle: BillingCycle;
  purchases: PurchaseRecord[];
  onSelectPlan: (tier: PricingTier, cycle: BillingCycle) => void;
}

const COMPARISON_ROWS: Array<{
  label: string;
  key: keyof PricingTier['limits'];
}> = [
  { label: 'Template catalog', key: 'templates' },
  { label: 'Copy generations', key: 'aiGenerations' },
  { label: 'Cloud library capacity', key: 'savedItems' },
  { label: 'Export resolution', key: 'exports' },
  { label: 'Brand voice kits', key: 'brandKits' },
  { label: 'Workspace seats', key: 'seats' },
  { label: 'Usage license', key: 'license' },
];

export function BillingView({
  currentPlan,
  currentCycle,
  purchases,
  onSelectPlan,
}: BillingViewProps) {
  const [cycle, setCycle] = useState<BillingCycle>(currentCycle);

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Plans & Billing
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-xl">
            Earn more from your publishing rhythm with full commercial templates, unlimited drafts, and team brand kits.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              cycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              cycle === 'annual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Annual (save 20%)
          </button>
        </div>
      </div>

      {/* Pricing tier cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const price = cycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
          const isCurrent = currentPlan === tier.id;
          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-xl p-6 bg-white border ${
                tier.featured ? 'border-[#1E40AF] ring-1 ring-[#1E40AF]/15' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-slate-900">{tier.name}</h2>
                  {tier.featured ? (
                    <span className="text-xs font-medium text-[#1E40AF]">Most popular</span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">{tier.audience}</p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    ${price}
                  </span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {price === 0
                    ? 'Free forever'
                    : cycle === 'annual'
                      ? `Billed $${price * 12} yearly`
                      : 'Billed monthly, cancel anytime'}
                </p>
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{tier.description}</p>
              </div>

              <button
                type="button"
                disabled={isCurrent && currentCycle === cycle}
                onClick={() => onSelectPlan(tier, cycle)}
                className={`mt-6 w-full py-2.5 px-4 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                  isCurrent && currentCycle === cycle
                    ? 'bg-slate-100 text-slate-500'
                    : tier.featured
                      ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A]'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent && currentCycle === cycle ? 'Current plan' : tier.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Concrete comparison matrix */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900">Plan comparison</h2>
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3.5 px-5">Included</th>
                {PRICING_TIERS.map((t) => (
                  <th key={t.id} className="py-3.5 px-5 text-slate-900 font-semibold">
                    {t.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.key}>
                  <td className="py-3.5 px-5 text-slate-600">{row.label}</td>
                  {PRICING_TIERS.map((t) => (
                    <td key={t.id} className="py-3.5 px-5 text-slate-900 tabular-nums">
                      {t.limits[row.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Receipt / unlock ledger */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          License & billing history
        </h2>
        {purchases.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
            No template licenses or plan upgrades recorded yet. Upgrades and single-template purchases appear here immediately.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Item</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-5 font-medium text-slate-900">{p.itemTitle}</td>
                    <td className="py-3 px-5 text-slate-600 capitalize">{p.itemType}</td>
                    <td className="py-3 px-5 text-emerald-700 capitalize">{p.status}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-900">
                      ${(p.amountCents / 100).toFixed(2)} {p.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-500">
          Checkout runs in interactive preview mode so you can test template licensing and subscription switching without entering a card.
        </p>
      </section>
    </div>
  );
}
