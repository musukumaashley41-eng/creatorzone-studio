export type PlanId = 'free' | 'pro' | 'studio';
export type BillingCycle = 'monthly' | 'annual';
export type CreationType = 'poster' | 'caption' | 'bio' | 'campaign';
export type PosterAspect = '4:5' | '1:1' | '9:16' | '16:9';
export type PosterFontStyle = 'display' | 'serif' | 'mono';
export type TextAlignOption = 'left' | 'center' | 'right';
export type WorkspaceView =
  | 'overview'
  | 'poster'
  | 'captions'
  | 'bios'
  | 'campaigns'
  | 'templates'
  | 'library'
  | 'billing';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 200,
  HANDLE_MAX: 64,
  NICHE_MAX: 160,
  BRAND_VOICE_MAX: 240,
  TITLE_MAX: 120,
  PLATFORM_MAX: 40,
  TEMPLATE_ID_MAX: 64,
  BODY_TEXT_MAX: 6000,
  KICKER_MAX: 120,
  SUBLINE_MAX: 300,
  FOOTER_MAX: 120,
  ACCENT_HEX_MAX: 16,
  TAGS_MAX: 10,
  KIT_NAME_MAX: 80,
  KIT_TONE_MAX: 40,
  KIT_AUDIENCE_MAX: 200,
} as const;

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  plan: PlanId;
  billingCycle: BillingCycle;
  defaultHandle: string;
  defaultNiche: string;
  brandVoice: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreationRecord {
  id: string;
  ownerId: string;
  type: CreationType;
  title: string;
  platform: string;
  templateId: string;
  isFavorite: boolean;
  bodyText: string;
  metaKicker: string;
  metaSubline: string;
  metaFooter: string;
  aspectRatio: PosterAspect | 'text';
  fontStyle: PosterFontStyle;
  align: TextAlignOption;
  scrimOpacity: number;
  accentHex: string;
  tags: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PurchaseRecord {
  id: string;
  ownerId: string;
  itemType: 'template' | 'subscription';
  itemId: string;
  itemTitle: string;
  amountCents: number;
  currency: 'USD';
  status: 'completed';
  createdAt?: unknown;
}

export interface BrandKitRecord {
  id: string;
  ownerId: string;
  name: string;
  handle: string;
  tone: string;
  niche: string;
  audience: string;
  primaryColor: string;
  fontStyle: PosterFontStyle;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PosterTemplate {
  id: string;
  name: string;
  category: 'Poster' | 'Story' | 'Carousel' | 'Banner';
  tier: 'free' | 'pro';
  priceCents: number;
  description: string;
  aspectRatio: PosterAspect;
  fontStyle: PosterFontStyle;
  align: TextAlignOption;
  backgroundType: 'image' | 'solid' | 'gradient';
  imageUrl?: string;
  bgPrimary: string;
  bgSecondary?: string;
  textColor: string;
  mutedTextColor: string;
  accentHex: string;
  scrimOpacity: number;
  defaultKicker: string;
  defaultHeadline: string;
  defaultSubline: string;
  defaultFooter: string;
}

export interface CaptionDraft {
  angle: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
  charCount: number;
}

export interface BioDraft {
  style: string;
  text: string;
  charCount: number;
  maxChars: number;
  platform: string;
}

export interface CampaignItem {
  day: string;
  format: string;
  hook: string;
  visualNote: string;
  caption: string;
  hashtags: string[];
}

export interface CampaignPack {
  campaignTitle: string;
  summary: string;
  items: CampaignItem[];
}

export interface PosterState {
  templateId: string;
  aspectRatio: PosterAspect;
  kicker: string;
  headline: string;
  subline: string;
  footerNote: string;
  fontStyle: PosterFontStyle;
  align: TextAlignOption;
  scrimOpacity: number;
  accentHex: string;
}
