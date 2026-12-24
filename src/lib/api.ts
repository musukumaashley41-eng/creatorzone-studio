import type { BioDraft, CampaignPack, CaptionDraft, PosterAspect } from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}

export function generateCaptions(payload: {
  topic: string;
  platform: string;
  tone: string;
  audience: string;
  callToAction: string;
  includeHashtags: boolean;
  count: number;
}): Promise<{ captions: CaptionDraft[] }> {
  return postJson('/api/generate/captions', payload);
}

export function generateBios(payload: {
  name: string;
  niche: string;
  platform: string;
  tone: string;
  highlights: string;
  linkCta: string;
}): Promise<{ bios: BioDraft[] }> {
  return postJson('/api/generate/bios', payload);
}

export function generatePosterCopy(payload: {
  brief: string;
  tone: string;
  format: PosterAspect | string;
}): Promise<{ kicker: string; headline: string; subline: string; footerNote: string }> {
  return postJson('/api/generate/poster-copy', payload);
}

export function generateContentPack(payload: {
  theme: string;
  niche: string;
  platform: string;
  tone: string;
  days: number;
}): Promise<CampaignPack> {
  return postJson('/api/generate/content-pack', payload);
}
