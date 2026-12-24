import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '1mb' }));

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getApiErrorPayload(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid')) {
    return {
      status: 400,
      message: 'API key is invalid or missing. Check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Permission denied by the content generation service. Check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Content generation failed. Please try again.',
  };
}

function ensureKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Open Settings > Secrets to attach your API key.',
    });
    return false;
  }
  return true;
}

function parseJsonSafe<T>(raw: string | undefined, fallbackError: string): T {
  const text = (raw ?? '').trim();
  if (!text) {
    throw new Error(fallbackError);
  }
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/generate/captions', async (req: Request, res: Response) => {
  if (!ensureKey(res)) return;
  try {
    const topic = clampString(req.body?.topic, 600);
    const platform = clampString(req.body?.platform, 40) || 'Instagram';
    const tone = clampString(req.body?.tone, 40) || 'Confident';
    const audience = clampString(req.body?.audience, 200) || 'creators and curious readers';
    const callToAction = clampString(req.body?.callToAction, 160);
    const includeHashtags = Boolean(req.body?.includeHashtags);
    const countRaw = Number(req.body?.count);
    const count = Number.isFinite(countRaw) ? Math.min(Math.max(Math.round(countRaw), 1), 5) : 3;

    if (!topic) {
      res.status(400).json({ error: 'Please enter a topic or brief for your caption.' });
      return;
    }

    const prompt = [
      `Write ${count} distinct, high-performing social media captions for ${platform}.`,
      `Topic: ${topic}`,
      `Tone: ${tone}`,
      `Target audience: ${audience}`,
      callToAction ? `Preferred call to action: ${callToAction}` : 'Include a natural, specific call to action.',
      includeHashtags
        ? 'Include 4 to 7 relevant, non-generic hashtags per caption.'
        : 'Return an empty hashtags array.',
      'Avoid clichés like "elevate", "unlock your potential", "game-changer", or excessive exclamation marks.',
      'Keep hooks punchy and readable on mobile.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a senior social-media copywriter for independent creators, studios, and modern brands. Return concise, natural, publication-ready JSON matching the requested schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            captions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  angle: { type: 'string', description: 'Short label for the copywriting angle, e.g. Story hook or Direct take' },
                  hook: { type: 'string', description: 'Opening line designed to stop the scroll' },
                  body: { type: 'string', description: 'Main caption body with natural spacing' },
                  cta: { type: 'string', description: 'Closing prompt or call to action' },
                  hashtags: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Relevant hashtags without leading spaces',
                  },
                },
                required: ['angle', 'hook', 'body', 'cta', 'hashtags'],
              },
            },
          },
          required: ['captions'],
        },
      },
    });

    const parsed = parseJsonSafe<{
      captions: Array<{ angle: string; hook: string; body: string; cta: string; hashtags: string[] }>;
    }>(interaction.output_text, 'No captions were returned.');

    res.json({
      captions: (parsed.captions || []).map((item) => {
        const cleanTags = (item.hashtags || [])
          .filter((t) => typeof t === 'string' && t.trim().length > 0)
          .map((t) => (t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`));
        const fullText = [item.hook, item.body, item.cta, cleanTags.join(' ')].filter(Boolean).join('\n\n');
        return {
          angle: clampString(item.angle, 80),
          hook: clampString(item.hook, 260),
          body: clampString(item.body, 1400),
          cta: clampString(item.cta, 260),
          hashtags: cleanTags.slice(0, 10),
          charCount: fullText.length,
        };
      }),
    });
  } catch (err) {
    const { status, message } = getApiErrorPayload(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/generate/bios', async (req: Request, res: Response) => {
  if (!ensureKey(res)) return;
  try {
    const name = clampString(req.body?.name, 100);
    const niche = clampString(req.body?.niche, 240);
    const highlights = clampString(req.body?.highlights, 400);
    const tone = clampString(req.body?.tone, 40) || 'Sharp';
    const linkCta = clampString(req.body?.linkCta, 120);
    const platform = clampString(req.body?.platform, 40) || 'Instagram';

    if (!name || !niche) {
      res.status(400).json({ error: 'Please include both your name or brand and what you do.' });
      return;
    }

    const platformLimitMap: Record<string, number> = {
      Instagram: 150,
      TikTok: 80,
      'X / Twitter': 160,
      LinkedIn: 220,
      YouTube: 1000,
      Threads: 160,
    };
    const maxChars = platformLimitMap[platform] ?? 160;

    const prompt = [
      `Write 4 distinct creator bio options for ${platform} (strictly under ${maxChars} characters each).`,
      `Name / Brand: ${name}`,
      `Niche / Craft: ${niche}`,
      highlights ? `Proof / Highlights: ${highlights}` : '',
      linkCta ? `Link CTA: ${linkCta}` : '',
      `Tone: ${tone}`,
      'Vary the structures: concise one-liner, editorial stack, outcome-focused, and conversational.',
      'Do not exceed the character limit on any option. Avoid buzzwords and spammy emoji chains.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You craft sharp, memorable social profile bios tailored to exact platform character limits. Return clean JSON matching the schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            bios: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  style: { type: 'string', description: 'Short label such as Editorial, Direct, Minimal, or Founder' },
                  text: { type: 'string', description: 'The complete profile bio text' },
                },
                required: ['style', 'text'],
              },
            },
          },
          required: ['bios'],
        },
      },
    });

    const parsed = parseJsonSafe<{ bios: Array<{ style: string; text: string }> }>(
      interaction.output_text,
      'No bios were returned.',
    );

    res.json({
      bios: (parsed.bios || []).map((b) => {
        const text = clampString(b.text, maxChars);
        return {
          style: clampString(b.style, 40),
          text,
          charCount: text.length,
          maxChars,
          platform,
        };
      }),
    });
  } catch (err) {
    const { status, message } = getApiErrorPayload(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/generate/poster-copy', async (req: Request, res: Response) => {
  if (!ensureKey(res)) return;
  try {
    const brief = clampString(req.body?.brief, 450);
    const tone = clampString(req.body?.tone, 40) || 'Editorial';
    const format = clampString(req.body?.format, 40) || '4:5 Portrait';

    if (!brief) {
      res.status(400).json({ error: 'Describe your poster event, launch, or quote first.' });
      return;
    }

    const prompt = [
      `Draft tight, poster-ready typography copy for a ${format} graphic.`,
      `Brief: ${brief}`,
      `Tone: ${tone}`,
      'Constraints:',
      '- kicker: 2 to 4 words (date, issue, or category)',
      '- headline: 3 to 7 impactful words (no trailing period)',
      '- subline: 1 short sentence, max 16 words',
      '- footerNote: 3 to 6 words (location, URL, handle, or callout)',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a creative director writing museum-quality poster typography. Every word must carry visual weight and fit cleanly on a poster layout.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            kicker: { type: 'string' },
            headline: { type: 'string' },
            subline: { type: 'string' },
            footerNote: { type: 'string' },
          },
          required: ['kicker', 'headline', 'subline', 'footerNote'],
        },
      },
    });

    const parsed = parseJsonSafe<{
      kicker: string;
      headline: string;
      subline: string;
      footerNote: string;
    }>(interaction.output_text, 'No poster copy was returned.');

    res.json({
      kicker: clampString(parsed.kicker, 48),
      headline: clampString(parsed.headline, 80),
      subline: clampString(parsed.subline, 160),
      footerNote: clampString(parsed.footerNote, 64),
    });
  } catch (err) {
    const { status, message } = getApiErrorPayload(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/generate/content-pack', async (req: Request, res: Response) => {
  if (!ensureKey(res)) return;
  try {
    const theme = clampString(req.body?.theme, 350);
    const niche = clampString(req.body?.niche, 180) || 'creative business';
    const platform = clampString(req.body?.platform, 40) || 'Instagram';
    const tone = clampString(req.body?.tone, 40) || 'Direct';
    const daysRaw = Number(req.body?.days);
    const days = Number.isFinite(daysRaw) ? Math.min(Math.max(Math.round(daysRaw), 3), 7) : 5;

    if (!theme) {
      res.status(400).json({ error: 'Enter a campaign goal or theme to generate your content plan.' });
      return;
    }

    const prompt = [
      `Build a practical ${days}-post social media content plan for ${platform}.`,
      `Campaign theme: ${theme}`,
      `Creator niche: ${niche}`,
      `Tone: ${tone}`,
      'Mix formats (e.g., Carousel, Reel script, Single poster, Story Q&A, Behind-the-scenes).',
      'Give each post a sharp hook, concrete visual direction, ready-to-paste caption, and 3-5 hashtags.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a content strategist building executable social media launch schedules for independent creators. Return crisp, actionable JSON matching the schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            campaignTitle: { type: 'string' },
            summary: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  day: { type: 'string', description: 'e.g. Day 1' },
                  format: { type: 'string', description: 'e.g. Carousel, Poster, Short Video' },
                  hook: { type: 'string' },
                  visualNote: { type: 'string' },
                  caption: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['day', 'format', 'hook', 'visualNote', 'caption', 'hashtags'],
              },
            },
          },
          required: ['campaignTitle', 'summary', 'items'],
        },
      },
    });

    const parsed = parseJsonSafe<{
      campaignTitle: string;
      summary: string;
      items: Array<{
        day: string;
        format: string;
        hook: string;
        visualNote: string;
        caption: string;
        hashtags: string[];
      }>;
    }>(interaction.output_text, 'No campaign plan was returned.');

    res.json({
      campaignTitle: clampString(parsed.campaignTitle, 100),
      summary: clampString(parsed.summary, 280),
      items: (parsed.items || []).slice(0, 7).map((item) => ({
        day: clampString(item.day, 24),
        format: clampString(item.format, 40),
        hook: clampString(item.hook, 200),
        visualNote: clampString(item.visualNote, 280),
        caption: clampString(item.caption, 800),
        hashtags: (item.hashtags || [])
          .filter((t) => typeof t === 'string' && t.trim().length > 0)
          .map((t) => (t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`))
          .slice(0, 8),
      })),
    });
  } catch (err) {
    const { status, message } = getApiErrorPayload(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Presskit server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
