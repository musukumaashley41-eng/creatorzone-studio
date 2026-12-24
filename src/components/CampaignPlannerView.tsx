import { useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Download, Wand2 } from 'lucide-react';
import { PLATFORMS, TONES } from '../data/templates';
import { generateContentPack } from '../lib/api';
import type { CampaignItem, CampaignPack } from '../types';

interface CampaignPlannerViewProps {
  defaultNiche: string;
  onSaveCampaign: (pack: CampaignPack, platform: string) => Promise<void>;
  onSendToPoster: (headline: string, subline: string, kicker: string) => void;
}

export function CampaignPlannerView({
  defaultNiche,
  onSaveCampaign,
  onSendToPoster,
}: CampaignPlannerViewProps) {
  const [theme, setTheme] = useState('');
  const [niche, setNiche] = useState(defaultNiche);
  const [platform, setPlatform] = useState<string>('Instagram');
  const [tone, setTone] = useState<string>('Editorial');
  const [days, setDays] = useState(5);

  const [pack, setPack] = useState<CampaignPack | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!theme.trim()) {
      setErrorMsg('Describe your launch or weekly content theme first.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const result = await generateContentPack({
        theme: theme.trim(),
        niche: niche.trim(),
        platform,
        tone,
        days,
      });
      setPack(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not build campaign plan.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave() {
    if (!pack) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSaveCampaign(pack, platform);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save campaign.');
    } finally {
      setIsSaving(false);
    }
  }

  function exportCsv() {
    if (!pack) return;
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      ['Day', 'Format', 'Hook', 'Visual Direction', 'Caption', 'Hashtags'].join(','),
      ...pack.items.map((item: CampaignItem) =>
        [
          escapeCell(item.day),
          escapeCell(item.format),
          escapeCell(item.hook),
          escapeCell(item.visualNote),
          escapeCell(item.caption),
          escapeCell(item.hashtags.join(' ')),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${pack.campaignTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'campaign'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          Campaign Planner
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Turn a single launch brief into a structured multi-day social schedule with visual direction and ready copy.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-5">
          <label htmlFor="camp-theme" className="block text-xs font-semibold text-slate-800 mb-1">
            Launch goal or weekly theme
          </label>
          <input
            id="camp-theme"
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="e.g. Launching my digital Notion template bundle at $29"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="camp-platform" className="block text-xs font-medium text-slate-600 mb-1">
            Channel
          </label>
          <select
            id="camp-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="camp-tone" className="block text-xs font-medium text-slate-600 mb-1">
            Tone
          </label>
          <select
            id="camp-tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          >
            {TONES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-1">
          <label htmlFor="camp-days" className="block text-xs font-medium text-slate-600 mb-1">
            Posts
          </label>
          <select
            id="camp-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm text-slate-800 bg-white tabular-nums"
          >
            <option value={3}>3</option>
            <option value={5}>5</option>
            <option value={7}>7</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            {isLoading ? 'Building…' : 'Build plan'}
          </button>
        </div>
        <div className="md:col-span-12">
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="Creator niche (optional), e.g. freelance brand designer"
            aria-label="Creator niche"
            className="w-full md:w-1/2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          />
        </div>
      </form>

      {errorMsg ? (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      ) : null}

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
          <div className="h-5 w-64 bg-slate-200 rounded" />
          <div className="h-12 w-full bg-slate-100 rounded" />
          <div className="h-12 w-full bg-slate-100 rounded" />
          <div className="h-12 w-full bg-slate-100 rounded" />
        </div>
      ) : pack ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                {pack.campaignTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{pack.summary}</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {savedFlag ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaving ? 'Saving…' : 'Save plan'}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            {pack.items.map((item, i) => (
              <div key={i} className="p-5 grid grid-cols-1 lg:grid-cols-[120px_minmax(0,1fr)_auto] gap-4 items-start">
                <div>
                  <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                    {item.day}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.format}</p>
                </div>
                <div className="space-y-2 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{item.hook}</p>
                  <p className="text-xs text-slate-600">
                    Visual note: {item.visualNote}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {item.caption}
                  </p>
                  {item.hashtags.length > 0 ? (
                    <p className="text-xs font-mono text-slate-500">{item.hashtags.join('  ')}</p>
                  ) : null}
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onSendToPoster(item.hook, item.visualNote, `${item.day} · ${item.format}`)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Design poster
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            Map out your next publishing week
          </p>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            Enter a product drop, event, or content pillar above to generate a ready-to-export multi-day calendar.
          </p>
        </div>
      )}
    </div>
  );
}
