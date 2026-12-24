import { useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Copy, Wand2 } from 'lucide-react';
import { PLATFORMS, TONES } from '../data/templates';
import { generateCaptions } from '../lib/api';
import type { CaptionDraft } from '../types';

interface CaptionWriterViewProps {
  defaultNiche: string;
  onSaveCaption: (draft: CaptionDraft, platform: string) => Promise<void>;
  onSendToPoster: (headline: string, subline: string, kicker: string) => void;
}

export function CaptionWriterView({
  defaultNiche,
  onSaveCaption,
  onSendToPoster,
}: CaptionWriterViewProps) {
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState<string>('Instagram');
  const [tone, setTone] = useState<string>('Confident');
  const [audience, setAudience] = useState(defaultNiche);
  const [callToAction, setCallToAction] = useState('');
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [count, setCount] = useState(3);

  const [drafts, setDrafts] = useState<CaptionDraft[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [savedIdx, setSavedIdx] = useState<number | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) {
      setErrorMsg('Describe what you are posting about to generate captions.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await generateCaptions({
        topic: topic.trim(),
        platform,
        tone,
        audience: audience.trim(),
        callToAction: callToAction.trim(),
        includeHashtags,
        count,
      });
      setDrafts(res.captions);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Caption generation failed.');
    } finally {
      setIsLoading(false);
    }
  }

  function formatFull(d: CaptionDraft): string {
    return [d.hook, d.body, d.cta, d.hashtags.join(' ')].filter(Boolean).join('\n\n');
  }

  async function handleCopy(d: CaptionDraft, idx: number) {
    await navigator.clipboard.writeText(formatFull(d));
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  }

  async function handleSave(d: CaptionDraft, idx: number) {
    try {
      await onSaveCaption(d, platform);
      setSavedIdx(idx);
      setTimeout(() => setSavedIdx(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save caption.');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          Caption Writer
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Generate tailored hooks, readable bodies, and hashtags calibrated to your chosen channel.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start">
        <form
          onSubmit={handleGenerate}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <label htmlFor="cap-topic" className="block text-xs font-semibold text-slate-800 mb-1.5">
              Post topic or brief
            </label>
            <textarea
              id="cap-topic"
              rows={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Behind the scenes of printing our first run of 200 risograph posters this weekend"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 focus:border-[#1E40AF] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cap-platform" className="block text-xs font-medium text-slate-600 mb-1">
                Platform
              </label>
              <select
                id="cap-platform"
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
              <label htmlFor="cap-tone" className="block text-xs font-medium text-slate-600 mb-1">
                Tone
              </label>
              <select
                id="cap-tone"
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
            <label htmlFor="cap-audience" className="block text-xs font-medium text-slate-600 mb-1">
              Target audience
            </label>
            <input
              id="cap-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. independent illustrators & design students"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </div>

          <div>
            <label htmlFor="cap-cta" className="block text-xs font-medium text-slate-600 mb-1">
              Call to action (optional)
            </label>
            <input
              id="cap-cta"
              type="text"
              value={callToAction}
              onChange={(e) => setCallToAction(e.target.value)}
              placeholder="e.g. Save this for your next launch"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHashtags}
                onChange={(e) => setIncludeHashtags(e.target.checked)}
                className="rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]"
              />
              Include hashtags
            </label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-label="Number of variations"
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700 bg-white tabular-nums"
            >
              <option value={2}>2 drafts</option>
              <option value={3}>3 drafts</option>
              <option value={5}>5 drafts</option>
            </select>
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
            {isLoading ? 'Writing captions…' : 'Generate captions'}
          </button>
        </form>

        {/* Results pane */}
        <section className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: count }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse"
                >
                  <div className="h-3.5 w-28 bg-slate-200 rounded" />
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-16 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : drafts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                No caption drafts yet
              </p>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                Enter your post topic on the left to generate multiple hooks, bodies, and calls to action tailored to {platform}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {drafts.map((draft, idx) => (
                <article
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{draft.angle}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{platform}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums">{draft.charCount} chars</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSendToPoster(draft.hook, draft.cta, `${platform} Post`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Use on poster
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSave(draft, idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1E40AF] whitespace-nowrap cursor-pointer"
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
                        onClick={() => handleCopy(draft, idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap cursor-pointer"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                    <p className="font-semibold text-slate-900">{draft.hook}</p>
                    <p>{draft.body}</p>
                    <p className="text-slate-700">{draft.cta}</p>
                  </div>

                  {draft.hashtags.length > 0 ? (
                    <p className="text-xs font-mono text-slate-500 leading-relaxed">
                      {draft.hashtags.join('  ')}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
