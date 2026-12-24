import { useState } from 'react';
import { Bookmark, Check, Copy, Wand2 } from 'lucide-react';
import { PLATFORMS, TONES } from '../data/templates';
import { generateBios } from '../lib/api';
import type { BioDraft } from '../types';

interface BioBuilderViewProps {
  defaultHandle: string;
  defaultNiche: string;
  onSaveBio: (draft: BioDraft, name: string) => Promise<void>;
}

const CHAR_LIMITS: Record<string, number> = {
  Instagram: 150,
  TikTok: 80,
  'X / Twitter': 160,
  LinkedIn: 220,
  Threads: 160,
  YouTube: 1000,
};

export function BioBuilderView({ defaultHandle, defaultNiche, onSaveBio }: BioBuilderViewProps) {
  const [name, setName] = useState(defaultHandle ? defaultHandle.replace(/^@/, '') : '');
  const [niche, setNiche] = useState(defaultNiche);
  const [platform, setPlatform] = useState<string>('Instagram');
  const [tone, setTone] = useState<string>('Sharp');
  const [highlights, setHighlights] = useState('');
  const [linkCta, setLinkCta] = useState('');

  const [bios, setBios] = useState<BioDraft[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [savedIdx, setSavedIdx] = useState<number | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !niche.trim()) {
      setErrorMsg('Enter your name or brand and what you create.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await generateBios({
        name: name.trim(),
        niche: niche.trim(),
        platform,
        tone,
        highlights: highlights.trim(),
        linkCta: linkCta.trim(),
      });
      setBios(res.bios);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bio generation failed.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy(text: string, idx: number) {
    await navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  }

  async function handleSave(draft: BioDraft, idx: number) {
    try {
      await onSaveBio(draft, name || 'Creator Profile');
      setSavedIdx(idx);
      setTimeout(() => setSavedIdx(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save bio.');
    }
  }

  const activeLimit = CHAR_LIMITS[platform] ?? 160;
  const initials = (name.trim() || 'PK')
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8">
      <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Bio Builder
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Write concise, memorable profile bios calibrated to exact character ceilings.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {platform} limit: {activeLimit} characters
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start">
        <form
          onSubmit={handleGenerate}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <label htmlFor="bio-name" className="block text-xs font-semibold text-slate-800 mb-1">
              Name or brand
            </label>
            <input
              id="bio-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Clara Mensah"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </div>

          <div>
            <label htmlFor="bio-niche" className="block text-xs font-semibold text-slate-800 mb-1">
              What you create
            </label>
            <textarea
              id="bio-niche"
              rows={2}
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Independent ceramicist sharing studio vlogs and monthly kiln drops"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bio-platform" className="block text-xs font-medium text-slate-600 mb-1">
                Platform
              </label>
              <select
                id="bio-platform"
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
            <div>
              <label htmlFor="bio-tone" className="block text-xs font-medium text-slate-600 mb-1">
                Tone
              </label>
              <select
                id="bio-tone"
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
          </div>

          <div>
            <label htmlFor="bio-highlights" className="block text-xs font-medium text-slate-600 mb-1">
              Proof or highlights (optional)
            </label>
            <input
              id="bio-highlights"
              type="text"
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder="e.g. Featured in Sight Unseen · 40k newsletter readers"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </div>

          <div>
            <label htmlFor="bio-cta" className="block text-xs font-medium text-slate-600 mb-1">
              Link prompt (optional)
            </label>
            <input
              id="bio-cta"
              type="text"
              value={linkCta}
              onChange={(e) => setLinkCta(e.target.value)}
              placeholder="e.g. Shop the autumn drop below"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </div>

          {errorMsg ? (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            {isLoading ? 'Drafting bios…' : 'Generate 4 bios'}
          </button>
        </form>

        <section className="space-y-4">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 animate-pulse"
                >
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-16 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : bios.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                Preview your profile bio
              </p>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                Fill in your name and niche to get four distinct bio variations that stay inside the {platform} character limit.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bios.map((bio, idx) => (
                <article
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <span className="text-xs font-semibold text-slate-800">{bio.style}</span>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {bio.charCount} / {bio.maxChars}
                      </span>
                    </div>

                    {/* Lightweight profile preview */}
                    <div className="mt-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-display font-semibold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {name || 'Your Name'}
                        </p>
                        <p className="mt-1 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {bio.text}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleSave(bio, idx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1E40AF] cursor-pointer"
                    >
                      {savedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          Save
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(bio.text, idx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:text-[#1E3A8A] cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy bio
                        </>
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
