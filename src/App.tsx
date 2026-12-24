import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bookmark,
  CalendarDays,
  CreditCard,
  FileText,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react';
import { BillingView } from './components/BillingView';
import { BioBuilderView } from './components/BioBuilderView';
import { CampaignPlannerView } from './components/CampaignPlannerView';
import { CaptionWriterView } from './components/CaptionWriterView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { PosterStudioView } from './components/PosterStudioView';
import { SavedLibraryView } from './components/SavedLibraryView';
import { TemplateLibraryView } from './components/TemplateLibraryView';
import { UnlockModal, type UnlockTarget } from './components/UnlockModal';
import { POSTER_TEMPLATES, PRICING_TIERS, type PricingTier } from './data/templates';
import {
  auth,
  deleteBrandKit,
  deleteCreation,
  ensureUserProfile,
  listBrandKits,
  listCreations,
  listPurchases,
  recordPurchase,
  saveBrandKit,
  saveCreation,
  signInWithGoogle,
  signOutUser,
  toggleCreationFavorite,
  updateUserPlan,
} from './lib/firebase';
import type {
  BillingCycle,
  BioDraft,
  BrandKitRecord,
  CampaignPack,
  CaptionDraft,
  CreationRecord,
  PlanId,
  PosterAspect,
  PosterState,
  PosterTemplate,
  PurchaseRecord,
  UserProfile,
  WorkspaceView,
} from './types';

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string; icon: typeof Home; group: 'studio' | 'library' }> = [
  { id: 'overview', label: 'Overview', icon: Home, group: 'studio' },
  { id: 'poster', label: 'Poster Studio', icon: ImageIcon, group: 'studio' },
  { id: 'captions', label: 'Caption Writer', icon: FileText, group: 'studio' },
  { id: 'bios', label: 'Bio Builder', icon: UserRound, group: 'studio' },
  { id: 'campaigns', label: 'Campaign Planner', icon: CalendarDays, group: 'studio' },
  { id: 'templates', label: 'Templates', icon: LayoutGrid, group: 'library' },
  { id: 'library', label: 'Saved Library', icon: Bookmark, group: 'library' },
  { id: 'billing', label: 'Plans & Billing', icon: CreditCard, group: 'library' },
];

const VIEW_LABELS: Record<WorkspaceView, string> = {
  overview: 'Overview',
  poster: 'Poster Studio',
  captions: 'Caption Writer',
  bios: 'Bio Builder',
  campaigns: 'Campaign Planner',
  templates: 'Templates',
  library: 'Saved Library',
  billing: 'Plans & Billing',
};

const INITIAL_TEMPLATE = POSTER_TEMPLATES[0];

function StudioApp() {
  const [view, setView] = useState<WorkspaceView>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [creations, setCreations] = useState<CreationRecord[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [brandKits, setBrandKits] = useState<BrandKitRecord[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const [poster, setPoster] = useState<PosterState>({
    templateId: INITIAL_TEMPLATE.id,
    aspectRatio: INITIAL_TEMPLATE.aspectRatio,
    kicker: INITIAL_TEMPLATE.defaultKicker,
    headline: INITIAL_TEMPLATE.defaultHeadline,
    subline: INITIAL_TEMPLATE.defaultSubline,
    footerNote: INITIAL_TEMPLATE.defaultFooter,
    fontStyle: INITIAL_TEMPLATE.fontStyle,
    align: INITIAL_TEMPLATE.align,
    scrimOpacity: INITIAL_TEMPLATE.scrimOpacity,
    accentHex: INITIAL_TEMPLATE.accentHex,
  });

  const [unlockTarget, setUnlockTarget] = useState<UnlockTarget | null>(null);
  const [isProcessingUnlock, setIsProcessingUnlock] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setCreations([]);
        setPurchases([]);
        setBrandKits([]);
        return;
      }
      setLibraryLoading(true);
      try {
        const [prof, items, orders, kits] = await Promise.all([
          ensureUserProfile(nextUser),
          listCreations(nextUser.uid),
          listPurchases(nextUser.uid),
          listBrandKits(nextUser.uid),
        ]);
        setProfile(prof);
        setCreations(items);
        setPurchases(orders);
        setBrandKits(kits);
      } catch (err) {
        console.error('Failed to hydrate creator workspace:', err);
        showToast('Could not sync cloud library.');
      } finally {
        setLibraryLoading(false);
      }
    });
    return unsub;
  }, []);

  const currentPlan: PlanId = profile?.plan ?? 'free';
  const currentCycle: BillingCycle = profile?.billingCycle ?? 'monthly';

  const unlockedTemplateIds = useMemo(() => {
    const set = new Set<string>();
    for (const p of purchases) {
      if (p.itemType === 'template' && p.status === 'completed') {
        set.add(p.itemId);
      }
    }
    return set;
  }, [purchases]);

  async function requireAuth(): Promise<User | null> {
    if (user) return user;
    try {
      const cred = await signInWithGoogle();
      showToast(`Signed in as ${cred.user.displayName || 'Creator'}.`);
      return cred.user;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in was cancelled.');
      return null;
    }
  }

  function handleNavigate(next: WorkspaceView) {
    setView(next);
    setMobileNavOpen(false);
  }

  function handleSelectTemplate(tpl: PosterTemplate) {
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
    setView('poster');
  }

  function handleSendToPoster(headline: string, subline: string, kicker: string) {
    setPoster((prev) => ({
      ...prev,
      headline: headline.slice(0, 90),
      subline: subline.slice(0, 180),
      kicker: kicker.slice(0, 48),
    }));
    setView('poster');
  }

  function handleOpenCreation(item: CreationRecord) {
    if (item.type === 'poster') {
      const aspect: PosterAspect =
        item.aspectRatio === '1:1' || item.aspectRatio === '9:16' || item.aspectRatio === '16:9'
          ? item.aspectRatio
          : '4:5';
      setPoster({
        templateId: item.templateId || INITIAL_TEMPLATE.id,
        aspectRatio: aspect,
        kicker: item.metaKicker,
        headline: item.title,
        subline: item.metaSubline,
        footerNote: item.metaFooter,
        fontStyle: item.fontStyle,
        align: item.align,
        scrimOpacity: item.scrimOpacity,
        accentHex: item.accentHex,
      });
      setView('poster');
    } else {
      setView('library');
    }
  }

  async function handleSavePoster(title: string) {
    const activeUser = await requireAuth();
    if (!activeUser) return;
    const saved = await saveCreation(activeUser.uid, {
      type: 'poster',
      title: title || 'Untitled poster',
      platform: poster.aspectRatio === '9:16' ? 'Instagram Story' : poster.aspectRatio === '16:9' ? 'Banner' : 'Instagram',
      templateId: poster.templateId,
      isFavorite: false,
      bodyText: [poster.kicker, poster.headline, poster.subline, poster.footerNote]
        .filter(Boolean)
        .join(' — '),
      metaKicker: poster.kicker,
      metaSubline: poster.subline,
      metaFooter: poster.footerNote,
      aspectRatio: poster.aspectRatio,
      fontStyle: poster.fontStyle,
      align: poster.align,
      scrimOpacity: poster.scrimOpacity,
      accentHex: poster.accentHex,
      tags: ['poster'],
    });
    setCreations((prev) => [saved, ...prev]);
    showToast('Poster saved to library.');
  }

  async function handleSaveCaption(draft: CaptionDraft, platform: string) {
    const activeUser = await requireAuth();
    if (!activeUser) return;
    const fullText = [draft.hook, draft.body, draft.cta, draft.hashtags.join(' ')]
      .filter(Boolean)
      .join('\n\n');
    const saved = await saveCreation(activeUser.uid, {
      type: 'caption',
      title: draft.hook.slice(0, 96) || `${platform} caption`,
      platform,
      templateId: 'none',
      isFavorite: false,
      bodyText: fullText,
      metaKicker: draft.angle,
      metaSubline: draft.cta,
      metaFooter: `${draft.charCount} chars`,
      aspectRatio: 'text',
      fontStyle: 'display',
      align: 'left',
      scrimOpacity: 0,
      accentHex: '#1E40AF',
      tags: draft.hashtags.slice(0, 10),
    });
    setCreations((prev) => [saved, ...prev]);
    showToast('Caption saved to library.');
  }

  async function handleSaveBio(draft: BioDraft, name: string) {
    const activeUser = await requireAuth();
    if (!activeUser) return;
    const saved = await saveCreation(activeUser.uid, {
      type: 'bio',
      title: `${name} · ${draft.style} bio`,
      platform: draft.platform,
      templateId: 'none',
      isFavorite: false,
      bodyText: draft.text,
      metaKicker: draft.style,
      metaSubline: `${draft.charCount}/${draft.maxChars} chars`,
      metaFooter: draft.platform,
      aspectRatio: 'text',
      fontStyle: 'display',
      align: 'left',
      scrimOpacity: 0,
      accentHex: '#1E40AF',
      tags: ['bio', draft.platform.toLowerCase()],
    });
    setCreations((prev) => [saved, ...prev]);
    showToast('Bio saved to library.');
  }

  async function handleSaveCampaign(pack: CampaignPack, platform: string) {
    const activeUser = await requireAuth();
    if (!activeUser) return;
    const bodyText = pack.items
      .map((item) => `${item.day} (${item.format}): ${item.hook}\n${item.caption}`)
      .join('\n\n');
    const saved = await saveCreation(activeUser.uid, {
      type: 'campaign',
      title: pack.campaignTitle,
      platform,
      templateId: 'none',
      isFavorite: false,
      bodyText,
      metaKicker: `${pack.items.length}-post plan`,
      metaSubline: pack.summary,
      metaFooter: platform,
      aspectRatio: 'text',
      fontStyle: 'display',
      align: 'left',
      scrimOpacity: 0,
      accentHex: '#1E40AF',
      tags: ['campaign'],
    });
    setCreations((prev) => [saved, ...prev]);
    showToast('Campaign plan saved.');
  }

  async function handleToggleFavorite(item: CreationRecord) {
    if (!user) return;
    await toggleCreationFavorite(item.id, item.isFavorite);
    setCreations((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, isFavorite: !c.isFavorite } : c)),
    );
  }

  async function handleDeleteCreation(id: string) {
    if (!user) return;
    await deleteCreation(id);
    setCreations((prev) => prev.filter((c) => c.id !== id));
    showToast('Removed from library.');
  }

  async function handleCreateBrandKit(
    kit: Omit<BrandKitRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) {
    const activeUser = await requireAuth();
    if (!activeUser) return;
    const saved = await saveBrandKit(activeUser.uid, kit);
    setBrandKits((prev) => [saved, ...prev]);
    showToast('Brand kit created.');
  }

  async function handleDeleteBrandKit(id: string) {
    if (!user) return;
    await deleteBrandKit(id);
    setBrandKits((prev) => prev.filter((k) => k.id !== id));
  }

  async function handleConfirmUnlock() {
    if (!unlockTarget) return;
    setUnlockError(null);
    setIsProcessingUnlock(true);
    try {
      const activeUser = await requireAuth();
      if (!activeUser) {
        setIsProcessingUnlock(false);
        return;
      }
      if (unlockTarget.kind === 'template') {
        const receipt = await recordPurchase(activeUser.uid, {
          itemType: 'template',
          itemId: unlockTarget.template.id,
          itemTitle: `${unlockTarget.template.name} template license`,
          amountCents: unlockTarget.template.priceCents,
        });
        setPurchases((prev) => [receipt, ...prev]);
        showToast(`${unlockTarget.template.name} unlocked.`);
      } else {
        const { tier, cycle } = unlockTarget;
        const amountCents =
          (cycle === 'annual' ? tier.annualPrice * 12 : tier.monthlyPrice) * 100;
        await updateUserPlan(activeUser.uid, tier.id, cycle);
        if (amountCents > 0) {
          const receipt = await recordPurchase(activeUser.uid, {
            itemType: 'subscription',
            itemId: `${tier.id}-${cycle}`,
            itemTitle: `${tier.name} (${cycle})`,
            amountCents,
          });
          setPurchases((prev) => [receipt, ...prev]);
        }
        setProfile((prev) =>
          prev ? { ...prev, plan: tier.id, billingCycle: cycle } : prev,
        );
        showToast(`Switched to ${tier.name}.`);
      }
      setUnlockTarget(null);
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setIsProcessingUnlock(false);
    }
  }

  function handleSelectPlan(tier: PricingTier, cycle: BillingCycle) {
    setUnlockError(null);
    setUnlockTarget({ kind: 'plan', tier, cycle });
  }

  function handleUnlockTemplate(template: PosterTemplate) {
    setUnlockError(null);
    setUnlockTarget({ kind: 'template', template });
  }

  const proTier = PRICING_TIERS.find((t) => t.id === 'pro') || PRICING_TIERS[1];

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
          >
            Presskit
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Workspace navigation">
          <div>
            <p className="px-2.5 mb-2 text-[11px] font-medium text-slate-400">Studio</p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === 'studio').map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1E40AF]/8 text-[#1E3A8A] font-medium'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.75} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2.5 mb-2 text-[11px] font-medium text-slate-400">Assets & Billing</p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === 'library').map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1E40AF]/8 text-[#1E3A8A] font-medium'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.75} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2">
          {authReady && user ? (
            <div className="px-2.5 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {profile?.displayName || user.displayName || 'Creator'}
                </p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {currentPlan} plan
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                title="Sign out"
                aria-label="Sign out"
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void requireAuth()}
              className="w-full py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </aside>

      {/* Mobile navigation drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/35"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[82vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">Presskit</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer ${
                      active
                        ? 'bg-[#1E40AF]/8 text-[#1E3A8A] font-medium'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="w-full py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Sign out ({currentPlan})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    void requireAuth();
                  }}
                  className="w-full py-2 px-3 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-slate-500 truncate whitespace-nowrap">
              <span className="font-display font-semibold text-slate-900 lg:hidden mr-2">
                Presskit
              </span>
              <span className="hidden lg:inline">Studio</span>
              <span aria-hidden="true" className="mx-2 text-slate-300 hidden lg:inline">
                /
              </span>
              <span className="text-slate-900 font-medium">{VIEW_LABELS[view]}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentPlan === 'free' ? (
              <button
                type="button"
                onClick={() => handleNavigate('billing')}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Upgrade to Pro
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('poster')}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New poster
              </button>
            )}
          </div>
        </header>

        <main className="flex-1">
          {view === 'overview' ? (
            <OverviewView
              plan={currentPlan}
              unlockedIds={unlockedTemplateIds}
              creations={creations}
              onNavigate={handleNavigate}
              onSelectTemplate={handleSelectTemplate}
              onOpenCreation={handleOpenCreation}
            />
          ) : null}

          {view === 'poster' ? (
            <PosterStudioView
              poster={poster}
              setPoster={setPoster}
              plan={currentPlan}
              unlockedIds={unlockedTemplateIds}
              onUnlockTemplate={handleUnlockTemplate}
              onSavePoster={handleSavePoster}
            />
          ) : null}

          {view === 'captions' ? (
            <CaptionWriterView
              defaultNiche={profile?.defaultNiche || ''}
              onSaveCaption={handleSaveCaption}
              onSendToPoster={handleSendToPoster}
            />
          ) : null}

          {view === 'bios' ? (
            <BioBuilderView
              defaultHandle={profile?.defaultHandle || ''}
              defaultNiche={profile?.defaultNiche || ''}
              onSaveBio={handleSaveBio}
            />
          ) : null}

          {view === 'campaigns' ? (
            <CampaignPlannerView
              defaultNiche={profile?.defaultNiche || ''}
              onSaveCampaign={handleSaveCampaign}
              onSendToPoster={handleSendToPoster}
            />
          ) : null}

          {view === 'templates' ? (
            <TemplateLibraryView
              plan={currentPlan}
              unlockedIds={unlockedTemplateIds}
              onSelectTemplate={handleSelectTemplate}
              onUnlockTemplate={handleUnlockTemplate}
              onOpenBilling={() => handleNavigate('billing')}
            />
          ) : null}

          {view === 'library' ? (
            <SavedLibraryView
              isSignedIn={Boolean(user)}
              creations={creations}
              brandKits={brandKits}
              isLoading={libraryLoading}
              onSignIn={() => void requireAuth()}
              onOpenCreation={handleOpenCreation}
              onToggleFavorite={handleToggleFavorite}
              onDeleteCreation={handleDeleteCreation}
              onCreateBrandKit={handleCreateBrandKit}
              onDeleteBrandKit={handleDeleteBrandKit}
            />
          ) : null}

          {view === 'billing' ? (
            <BillingView
              currentPlan={currentPlan}
              currentCycle={currentCycle}
              purchases={purchases}
              onSelectPlan={handleSelectPlan}
            />
          ) : null}
        </main>
      </div>

      <UnlockModal
        target={unlockTarget}
        isSignedIn={Boolean(user)}
        isProcessing={isProcessingUnlock}
        errorMsg={unlockError}
        onClose={() => setUnlockTarget(null)}
        onConfirm={handleConfirmUnlock}
        onSwitchToPro={() => {
          setUnlockError(null);
          setUnlockTarget({ kind: 'plan', tier: proTier, cycle: 'annual' });
        }}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
