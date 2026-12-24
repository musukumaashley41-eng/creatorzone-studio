import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Search, Star, Trash2 } from 'lucide-react';
import { TONES } from '../data/templates';
import type { BrandKitRecord, CreationRecord, CreationType, PosterFontStyle } from '../types';

interface SavedLibraryViewProps {
  isSignedIn: boolean;
  creations: CreationRecord[];
  brandKits: BrandKitRecord[];
  isLoading: boolean;
  onSignIn: () => void;
  onOpenCreation: (item: CreationRecord) => void;
  onToggleFavorite: (item: CreationRecord) => Promise<void>;
  onDeleteCreation: (id: string) => Promise<void>;
  onCreateBrandKit: (kit: Omit<BrandKitRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteBrandKit: (id: string) => Promise<void>;
}

const FILTER_TABS: Array<{ value: 'all' | 'favorites' | CreationType; label: string }> = [
  { value: 'all', label: 'All items' },
  { value: 'favorites', label: 'Starred' },
  { value: 'poster', label: 'Posters' },
  { value: 'caption', label: 'Captions' },
  { value: 'bio', label: 'Bios' },
  { value: 'campaign', label: 'Campaigns' },
];

export function SavedLibraryView({
  isSignedIn,
  creations,
  brandKits,
  isLoading,
  onSignIn,
  onOpenCreation,
  onToggleFavorite,
  onDeleteCreation,
  onCreateBrandKit,
  onDeleteBrandKit,
}: SavedLibraryViewProps) {
  const [filter, setFilter] = useState<'all' | 'favorites' | CreationType>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [kitName, setKitName] = useState('');
  const [kitHandle, setKitHandle] = useState('');
  const [kitTone, setKitTone] = useState<string>('Editorial');
  const [kitNiche, setKitNiche] = useState('');
  const [kitFont, setKitFont] = useState<PosterFontStyle>('display');
  const [kitOpen, setKitOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return creations.filter((item) => {
      if (filter === 'favorites' && !item.isFavorite) return false;
      if (filter !== 'all' && filter !== 'favorites' && item.type !== filter) return false;
      if (q && !`${item.title} ${item.bodyText} ${item.platform}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [creations, filter, search]);

  async function handleCopy(item: CreationRecord) {
    await navigator.clipboard.writeText(item.bodyText || item.title);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  async function handleAddKit(e: React.FormEvent) {
    e.preventDefault();
    if (!kitName.trim()) return;
    await onCreateBrandKit({
      name: kitName.trim(),
      handle: kitHandle.trim(),
      tone: kitTone,
      niche: kitNiche.trim(),
      audience: '',
      primaryColor: '#1E40AF',
      fontStyle: kitFont,
    });
    setKitName('');
    setKitHandle('');
    setKitNiche('');
    setKitOpen(false);
  }

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-10">
      <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Saved Library
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Every poster layout, caption, bio, and campaign pack synced to your account.
          </p>
        </div>
        {!isSignedIn ? (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in to sync library
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter saved items…"
            aria-label="Filter saved items"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          />
        </div>
      </div>

      {/* Saved creations list */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
          <div className="h-10 bg-slate-100 rounded" />
          <div className="h-10 bg-slate-100 rounded" />
          <div className="h-10 bg-slate-100 rounded" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            {creations.length === 0 ? 'Nothing saved yet' : 'No items match this filter'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            {isSignedIn
              ? 'Save outputs from the Poster Studio, Caption Writer, Bio Builder, or Campaign Planner.'
              : 'Sign in with Google to save drafts permanently across sessions and devices.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item)}
                    aria-label={item.isFavorite ? 'Unstar item' : 'Star item'}
                    className="text-slate-400 hover:text-amber-600 transition-colors cursor-pointer shrink-0"
                  >
                    <Star
                      className={`w-4 h-4 ${item.isFavorite ? 'fill-amber-500 text-amber-500' : ''}`}
                    />
                  </button>
                  <p className="font-medium text-sm text-slate-900 truncate">{item.title}</p>
                </div>
                <p className="mt-1 pl-6 text-xs text-slate-500">
                  <span className="capitalize">{item.type}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{item.platform}</span>
                  {item.tags.length > 0 ? (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono">{item.tags.slice(0, 3).join(' ')}</span>
                    </>
                  ) : null}
                </p>
                {item.bodyText ? (
                  <p className="mt-1.5 pl-6 text-xs text-slate-600 line-clamp-2 max-w-2xl">
                    {item.bodyText}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(item)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
                {item.type === 'poster' ? (
                  <button
                    type="button"
                    onClick={() => onOpenCreation(item)}
                    className="text-xs font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap cursor-pointer"
                  >
                    Edit poster
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onDeleteCreation(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Brand voice kits */}
      <section className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">Brand voice kits</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save handles, tones, and preferred typography for quick reuse.
            </p>
          </div>
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => setKitOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New kit
            </button>
          ) : null}
        </div>

        {kitOpen ? (
          <form
            onSubmit={handleAddKit}
            className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <input
              type="text"
              value={kitName}
              onChange={(e) => setKitName(e.target.value)}
              placeholder="Kit name"
              required
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
            <input
              type="text"
              value={kitHandle}
              onChange={(e) => setKitHandle(e.target.value)}
              placeholder="@handle"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
            <input
              type="text"
              value={kitNiche}
              onChange={(e) => setKitNiche(e.target.value)}
              placeholder="Niche / audience"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
            />
            <div className="flex gap-2">
              <select
                value={kitTone}
                onChange={(e) => setKitTone(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs bg-white"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={kitFont}
                onChange={(e) => setKitFont(e.target.value as PosterFontStyle)}
                className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs bg-white"
              >
                <option value="display">Grotesk</option>
                <option value="serif">Serif</option>
                <option value="mono">Mono</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] cursor-pointer"
            >
              Save kit
            </button>
          </form>
        ) : null}

        {brandKits.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {brandKits.map((kit) => (
              <div
                key={kit.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{kit.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {kit.handle || 'No handle'}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    {kit.tone}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    {kit.fontStyle}
                  </p>
                  {kit.niche ? <p className="mt-1.5 text-xs text-slate-600">{kit.niche}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteBrandKit(kit.id)}
                  aria-label={`Delete ${kit.name}`}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No brand kits saved yet.</p>
        )}
      </section>
    </div>
  );
}
