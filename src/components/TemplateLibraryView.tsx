import { useMemo, useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { POSTER_TEMPLATES } from '../data/templates';
import type { PlanId, PosterTemplate } from '../types';
import { PosterCanvas } from './PosterCanvas';

interface TemplateLibraryViewProps {
  plan: PlanId;
  unlockedIds: Set<string>;
  onSelectTemplate: (template: PosterTemplate) => void;
  onUnlockTemplate: (template: PosterTemplate) => void;
  onOpenBilling: () => void;
}

const CATEGORIES = ['All', 'Poster', 'Carousel', 'Story', 'Banner'] as const;
const TIERS = ['all', 'free', 'pro'] as const;

export function TemplateLibraryView({
  plan,
  unlockedIds,
  onSelectTemplate,
  onUnlockTemplate,
  onOpenBilling,
}: TemplateLibraryViewProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [tier, setTier] = useState<(typeof TIERS)[number]>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POSTER_TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (tier !== 'all' && t.tier !== tier) return false;
      if (q && !`${t.name} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, tier, query]);

  const proCount = POSTER_TEMPLATES.filter((t) => t.tier === 'pro').length;

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Template Marketplace
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-xl">
            Buy individual studio templates once with a commercial license, or unlock all {proCount} Pro layouts with Creator Pro.
          </p>
        </div>
        {plan === 'free' ? (
          <button
            type="button"
            onClick={onOpenBilling}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Unlock all with Pro
          </button>
        ) : (
          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
            All templates unlocked on {plan === 'studio' ? 'Studio Team' : 'Creator Pro'}
          </span>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {TIERS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTier(opt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  tier === opt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt === 'all' ? 'All tiers' : opt}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates…"
            aria-label="Search templates"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No templates match these filters</p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setTier('all');
              setQuery('');
            }}
            className="mt-3 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((tpl) => {
            const unlocked = tpl.tier === 'free' || plan !== 'free' || unlockedIds.has(tpl.id);
            return (
              <article
                key={tpl.id}
                className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-2 bg-slate-50 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] rounded-lg"
                  >
                    <PosterCanvas
                      template={tpl}
                      aspectRatio="4:5"
                      kicker={tpl.defaultKicker}
                      headline={tpl.defaultHeadline}
                      subline={tpl.defaultSubline}
                      footerNote={tpl.defaultFooter}
                      fontStyle={tpl.fontStyle}
                      align={tpl.align}
                      scrimOpacity={tpl.scrimOpacity}
                      accentHex={tpl.accentHex}
                      compact
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-slate-900 truncate">
                        {tpl.name}
                      </h2>
                      <span
                        className={`text-xs font-medium tabular-nums shrink-0 ${
                          unlocked ? 'text-slate-500' : 'text-amber-700'
                        }`}
                      >
                        {tpl.tier === 'free'
                          ? 'Free'
                          : unlocked
                            ? 'Owned'
                            : `$${(tpl.priceCents / 100).toFixed(0)}`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {tpl.category}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {tpl.aspectRatio}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {tpl.tier === 'pro' ? 'Commercial license' : 'Standard license'}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectTemplate(tpl)}
                      className="flex-1 py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {unlocked ? 'Open in studio' : 'Preview'}
                    </button>
                    {!unlocked ? (
                      <button
                        type="button"
                        onClick={() => onUnlockTemplate(tpl)}
                        className="inline-flex items-center gap-1 py-2 px-3 text-xs font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" />
                        Unlock
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
