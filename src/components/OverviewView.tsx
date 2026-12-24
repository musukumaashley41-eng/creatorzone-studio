import { ArrowRight, CalendarDays, FileText, Image as ImageIcon, LayoutGrid, UserRound } from 'lucide-react';
import { POSTER_TEMPLATES } from '../data/templates';
import type { CreationRecord, PlanId, PosterTemplate, WorkspaceView } from '../types';
import { PosterCanvas } from './PosterCanvas';

interface OverviewViewProps {
  plan: PlanId;
  unlockedIds: Set<string>;
  creations: CreationRecord[];
  onNavigate: (view: WorkspaceView) => void;
  onSelectTemplate: (template: PosterTemplate) => void;
  onOpenCreation: (creation: CreationRecord) => void;
}

const STUDIO_TOOLS: Array<{
  view: WorkspaceView;
  title: string;
  description: string;
  icon: typeof ImageIcon;
}> = [
  {
    view: 'poster',
    title: 'Poster Studio',
    description: 'Compose editorial posters, story cards, and launch banners with PNG export.',
    icon: ImageIcon,
  },
  {
    view: 'captions',
    title: 'Caption Writer',
    description: 'Draft scroll-stopping hooks, narrative captions, and targeted hashtags.',
    icon: FileText,
  },
  {
    view: 'bios',
    title: 'Bio Builder',
    description: 'Tailor sharp creator bios fitted to exact platform character limits.',
    icon: UserRound,
  },
  {
    view: 'campaigns',
    title: 'Campaign Planner',
    description: 'Generate multi-day content schedules with visual notes and ready copy.',
    icon: CalendarDays,
  },
];

export function OverviewView({
  plan,
  unlockedIds,
  creations,
  onNavigate,
  onSelectTemplate,
  onOpenCreation,
}: OverviewViewProps) {
  const featured = POSTER_TEMPLATES.slice(0, 4);
  const recent = creations.slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 lg:py-10 space-y-12">
      {/* Studio intro row */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
            Publish sharper posters, captions, and bios in one place.
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-xl">
            Start from a studio-grade layout, generate copy calibrated for each channel, and keep every campaign saved to your library.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('poster')}
            className="px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open poster studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className="px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse templates
          </button>
        </div>
      </section>

      {/* Four creation workflows */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Creation workflows
          </h2>
          <span className="text-xs text-slate-500">Pick a studio tool to start</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STUDIO_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.view}
                type="button"
                onClick={() => onNavigate(tool.view)}
                className="group text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:bg-slate-50/50 transition-colors cursor-pointer flex flex-col justify-between min-h-[156px]"
              >
                <div>
                  <Icon className="w-5 h-5 text-slate-700 group-hover:text-[#1E40AF] transition-colors" strokeWidth={1.75} />
                  <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E40AF]">
                  Launch tool
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured templates gallery */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Featured templates
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Free foundations and Pro editorial frames ready to customize.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4" />
            All {POSTER_TEMPLATES.length} templates
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((tpl) => {
            const unlocked = tpl.tier === 'free' || plan !== 'free' || unlockedIds.has(tpl.id);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className="group text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] rounded-xl"
              >
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5 transition-transform duration-200 group-hover:-translate-y-0.5">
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
                </div>
                <div className="mt-2.5 px-0.5 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 truncate">{tpl.name}</p>
                  <span
                    className={`text-xs font-medium tabular-nums shrink-0 ${
                      unlocked ? 'text-slate-500' : 'text-amber-700'
                    }`}
                  >
                    {tpl.tier === 'free'
                      ? 'Free'
                      : unlocked
                        ? 'Unlocked'
                        : `Pro · $${(tpl.priceCents / 100).toFixed(0)}`}
                  </span>
                </div>
                <p className="mt-0.5 px-0.5 text-xs text-slate-500">
                  {tpl.category}
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  {tpl.aspectRatio}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent library table */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recent library items
          </h2>
          {creations.length > 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-sm font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View library ({creations.length})
            </button>
          ) : null}
        </div>

        {recent.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Your saved library is empty</p>
              <p className="mt-1 text-sm text-slate-600">
                Save any poster, caption draft, bio, or campaign schedule to reuse and export later.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('captions')}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Write first caption
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Type</th>
                  <th className="py-3 px-4 hidden md:table-cell">Platform</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recent.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px] truncate">
                      {item.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 capitalize hidden sm:table-cell">
                      {item.type}
                    </td>
                    <td className="py-3 px-4 text-slate-600 hidden md:table-cell">
                      {item.platform}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenCreation(item)}
                        className="text-xs font-medium text-[#1E40AF] hover:text-[#1E3A8A] whitespace-nowrap cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
