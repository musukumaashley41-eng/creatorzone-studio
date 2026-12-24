import { X } from 'lucide-react';
import type { PricingTier } from '../data/templates';
import type { BillingCycle, PosterTemplate } from '../types';

export type UnlockTarget =
  | { kind: 'template'; template: PosterTemplate }
  | { kind: 'plan'; tier: PricingTier; cycle: BillingCycle };

interface UnlockModalProps {
  target: UnlockTarget | null;
  isSignedIn: boolean;
  isProcessing: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  onSwitchToPro: () => void;
}

export function UnlockModal({
  target,
  isSignedIn,
  isProcessing,
  errorMsg,
  onClose,
  onConfirm,
  onSwitchToPro,
}: UnlockModalProps) {
  if (!target) return null;

  const title =
    target.kind === 'template'
      ? `Unlock ${target.template.name}`
      : `Switch to ${target.tier.name}`;

  const priceCents =
    target.kind === 'template'
      ? target.template.priceCents
      : (target.cycle === 'annual' ? target.tier.annualPrice * 12 : target.tier.monthlyPrice) * 100;

  const cadenceLabel =
    target.kind === 'template'
      ? 'One-time commercial license'
      : priceCents === 0
        ? 'Free plan'
        : target.cycle === 'annual'
          ? 'Billed annually'
          : 'Billed monthly';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="unlock-modal-title" className="font-display text-xl font-semibold text-slate-900">
              {title}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{cadenceLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 py-4 border-y border-slate-200 flex items-baseline justify-between">
          <span className="text-sm text-slate-700">
            {target.kind === 'template'
              ? `${target.template.category} · ${target.template.aspectRatio}`
              : target.tier.audience}
          </span>
          <span className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
            ${(priceCents / 100).toFixed(2)}
          </span>
        </div>

        <p className="mt-4 text-xs text-slate-600 leading-relaxed">
          {isSignedIn
            ? 'Interactive preview checkout — no payment card is charged. Confirming unlocks this item and records the receipt in your account.'
            : 'Sign in with Google when confirming so your unlocked license and billing receipt stay synced to your library.'}
        </p>

        {errorMsg ? (
          <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onConfirm}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isProcessing
              ? 'Processing…'
              : isSignedIn
                ? priceCents === 0
                  ? 'Confirm plan switch'
                  : `Confirm unlock ($${(priceCents / 100).toFixed(2)})`
                : 'Sign in & confirm'}
          </button>

          {target.kind === 'template' ? (
            <button
              type="button"
              onClick={onSwitchToPro}
              className="w-full py-2 px-4 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Or unlock all templates with Creator Pro ($15/mo annual)
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
