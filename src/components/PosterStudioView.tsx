import { useState } from 'react';
import { Bookmark, Check, Download, Lock, Wand2 } from 'lucide-react';
import { ASPECT_DIMENSIONS, POSTER_TEMPLATES, TONES } from '../data/templates';
import { generatePosterCopy } from '../lib/api';
import { exportPosterToPng } from '../lib/exportPoster';
import type {
  PlanId,
  PosterAspect,
  PosterFontStyle,
  PosterState,
  PosterTemplate,
  TextAlignOption,
} from '../types';
import { PosterCanvas } from './PosterCanvas';

interface PosterStudioViewProps {
  poster: PosterState;
  setPoster: React.Dispatch<React.SetStateAction<PosterState>>;
  plan: PlanId;
  unlockedIds: Set<string>;
  onUnlockTemplate: (template: PosterTemplate) => void;
  onSavePoster: (title: string) => Promise<void>;
}

const ACCENT_SWATCHES = ['#1E40AF', '#0F172A', '#B45309', '#047857', '#60A5FA', '#E2E8F0'];

export function PosterStudioView({
  poster,
  setPoster,
  plan,
  unlockedIds,
  onUnlockTemplate,
  onSavePoster,
}: PosterStudioViewProps) {
  const [aiBrief, setAiBrief] = useState('');
  const [aiTone, setAiTone] = useState<string>('Editorial');
  const [isDrafting, setIsDrafting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeTemplate =
    POSTER_TEMPLATES.find((t) => t.id === poster.templateId) || POSTER_TEMPLATES[0];
  const isUnlocked =
    activeTemplate.tier === 'free' || plan !== 'free' || unlockedIds.has(activeTemplate.id);

  function applyTemplate(tpl: PosterTemplate) {
    setPoster({
      templateId: tpl.id,
      aspectRatio: tpl.aspectRatio,
      kicker: tpl.defaultKicker,
      headline: tpl.defaultHeadline,
      subline: tpl.defaultSubline,
      footerNote: tpl.defaultFooter,
      fontStyle: tpl.fontStyle,
      align: tpl.align,
      scrimOpacity: tpl.scrimOpacity,
      accentHex: tpl.accentHex,
    });
    setErrorMsg(null);
  }

  async function handleDraftCopy() {
    if (!aiBrief.trim()) {
      setErrorMsg('Enter a short description of your event, launch, or post first.');
      return;
    }
    setErrorMsg(null);
    setIsDrafting(true);
    try {
      const result = await generatePosterCopy({
        brief: aiBrief.trim(),
        tone: aiTone,
        format: ASPECT_DIMENSIONS[poster.aspectRatio].label,
      });
      setPoster((prev) => ({
        ...prev,
        kicker: result.kicker,
        headline: result.headline,
        subline: result.subline,
        footerNote: result.footerNote,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not draft poster copy.');
    } finally {
      setIsDrafting(false);
    }
  }

  async function handleExport() {
    if (!isUnlocked) {
      onUnlockTemplate(activeTemplate);
      return;
    }
    setErrorMsg(null);
    setIsExporting(true);
    try {
      await exportPosterToPng(activeTemplate, poster, plan !== 'free');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  }

  async function handleSave() {
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSavePoster(poster.headline || activeTemplate.name);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save poster.');
    } finally {
      setIsSaving(false);
    }
  }

  const previewWidthClass =
    poster.aspectRatio === '16:9'
      ? 'max-w-[700px]'
      : poster.aspectRatio === '9:16'
        ? 'max-w-[340px]'
        : poster.aspectRatio === '1:1'
          ? 'max-w-[460px]'
          : 'max-w-[420px]';

  const dimensions = ASPECT_DIMENSIONS[poster.aspectRatio];

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 lg:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start">
        {/* Controls panel */}
        <aside className="space-y-6 bg-white border border-slate-200 rounded-xl p-5">
          {/* Template strip */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <label className="text-xs font-semibold text-slate-800">Template</label>
              <span
                className={`text-xs font-medium tabular-nums ${
                  isUnlocked ? 'text-slate-500' : 'text-amber-700'
                }`}
              >
                {activeTemplate.tier === 'free'
                  ? 'Free template'
                  : isUnlocked
                    ? 'Pro unlocked'
                    : `Pro · $${(activeTemplate.priceCents / 100).toFixed(0)}`}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {POSTER_TEMPLATES.map((tpl) => {
                const selected = tpl.id === poster.templateId;
                const locked = tpl.tier === 'pro' && plan === 'free' && !unlockedIds.has(tpl.id);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#1E40AF] bg-[#1E40AF]/5 text-[#1E3A8A] font-medium'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate">{tpl.name}</span>
                      {locked ? <Lock className="w-3 h-3 text-amber-700 shrink-0" /> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Copy writer helper */}
          <div className="pt-5 border-t border-slate-200 space-y-2.5">
            <label htmlFor="poster-brief" className="block text-xs font-semibold text-slate-800">
              Draft copy with brief
            </label>
            <textarea
              id="poster-brief"
              rows={2}
              value={aiBrief}
              onChange={(e) => setAiBrief(e.target.value)}
              placeholder="e.g. Ceramic studio pop-up in Lisbon on May 18, limited run"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 focus:border-[#1E40AF] resize-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value)}
                aria-label="Poster tone"
                className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleDraftCopy}
                disabled={isDrafting}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                {isDrafting ? 'Drafting…' : 'Draft copy'}
              </button>
            </div>
          </div>

          {/* Direct typography fields */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <div>
              <label htmlFor="poster-kicker" className="block text-xs font-medium text-slate-600 mb-1">
                Kicker
              </label>
              <input
                id="poster-kicker"
                type="text"
                value={poster.kicker}
                onChange={(e) => setPoster((prev) => ({ ...prev, kicker: e.target.value }))}
                maxLength={120}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
              />
            </div>

            <div>
              <label htmlFor="poster-headline" className="block text-xs font-medium text-slate-600 mb-1">
                Headline
              </label>
              <input
                id="poster-headline"
                type="text"
                value={poster.headline}
                onChange={(e) => setPoster((prev) => ({ ...prev, headline: e.target.value }))}
                maxLength={120}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
              />
            </div>

            <div>
              <label htmlFor="poster-subline" className="block text-xs font-medium text-slate-600 mb-1">
                Subline
              </label>
              <textarea
                id="poster-subline"
                rows={2}
                value={poster.subline}
                onChange={(e) => setPoster((prev) => ({ ...prev, subline: e.target.value }))}
                maxLength={300}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 resize-none"
              />
            </div>

            <div>
              <label htmlFor="poster-footer" className="block text-xs font-medium text-slate-600 mb-1">
                Footer / Handle
              </label>
              <input
                id="poster-footer"
                type="text"
                value={poster.footerNote}
                onChange={(e) => setPoster((prev) => ({ ...prev, footerNote: e.target.value }))}
                maxLength={120}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
              />
            </div>
          </div>

          {/* Layout & format controls */}
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1.5">Format</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['4:5', '1:1', '9:16', '16:9'] as PosterAspect[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setPoster((prev) => ({ ...prev, aspectRatio: ratio }))}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      poster.aspectRatio === ratio
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ASPECT_DIMENSIONS[ratio].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Type style</span>
                <select
                  value={poster.fontStyle}
                  onChange={(e) =>
                    setPoster((prev) => ({
                      ...prev,
                      fontStyle: e.target.value as PosterFontStyle,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                >
                  <option value="display">Grotesk</option>
                  <option value="serif">Editorial Serif</option>
                  <option value="mono">Swiss Mono</option>
                </select>
              </div>
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Alignment</span>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
                  {(['left', 'center', 'right'] as TextAlignOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPoster((prev) => ({ ...prev, align: opt }))}
                      className={`py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                        poster.align === opt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt[0].toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {activeTemplate.backgroundType === 'image' ? (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600">Contrast scrim</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {Math.round(poster.scrimOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={poster.scrimOpacity}
                  onChange={(e) =>
                    setPoster((prev) => ({ ...prev, scrimOpacity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#1E40AF] cursor-pointer"
                />
              </div>
            ) : null}

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1.5">Kicker color</span>
              <div className="flex items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Set kicker color ${hex}`}
                    onClick={() => setPoster((prev) => ({ ...prev, accentHex: hex }))}
                    className={`w-6 h-6 rounded-full border cursor-pointer transition-transform hover:scale-105 ${
                      poster.accentHex.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-offset-2 ring-[#1E40AF] border-slate-400'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {errorMsg ? (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          ) : null}
        </aside>

        {/* Live canvas stage */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-semibold text-slate-900">
                {activeTemplate.name}
              </h1>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {dimensions.width} × {dimensions.height} px
                <span aria-hidden="true" className="mx-1.5">·</span>
                {plan !== 'free' ? 'High-res PNG export' : 'Standard PNG export'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savedFlag ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    {isSaving ? 'Saving…' : 'Save'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isUnlocked ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {isUnlocked
                  ? isExporting
                    ? 'Exporting…'
                    : 'Download PNG'
                  : `Unlock to export ($${(activeTemplate.priceCents / 100).toFixed(0)})`}
              </button>
            </div>
          </div>

          <div className="min-h-[540px] bg-slate-100/80 border border-slate-200 rounded-xl p-6 sm:p-10 flex items-center justify-center">
            <div className={`w-full ${previewWidthClass}`}>
              <PosterCanvas
                template={activeTemplate}
                aspectRatio={poster.aspectRatio}
                kicker={poster.kicker}
                headline={poster.headline}
                subline={poster.subline}
                footerNote={poster.footerNote}
                fontStyle={poster.fontStyle}
                align={poster.align}
                scrimOpacity={poster.scrimOpacity}
                accentHex={poster.accentHex}
                lockedOverlay={!isUnlocked}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
