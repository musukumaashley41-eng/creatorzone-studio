import { ASPECT_DIMENSIONS } from '../data/templates';
import type { PosterState, PosterTemplate } from '../types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load template backdrop image.'));
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ');
        while (ctx.measureText(`${current}…`).width > maxWidth && current.length > 1) {
          current = current.slice(0, -1);
        }
        if (i < words.length - 1) {
          current = `${current.trim()}…`;
        }
        break;
      }
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function getFontFamily(style: PosterState['fontStyle']): string {
  if (style === 'serif') return 'Georgia, "Times New Roman", serif';
  if (style === 'mono') return '"JetBrains Mono", ui-monospace, monospace';
  return '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
}

export async function exportPosterToPng(
  template: PosterTemplate,
  state: PosterState,
  highRes = false,
): Promise<void> {
  const base = ASPECT_DIMENSIONS[state.aspectRatio] || ASPECT_DIMENSIONS['4:5'];
  const scale = highRes ? 1.5 : 1;
  const width = Math.round(base.width * scale);
  const height = Math.round(base.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas rendering is unavailable in this browser.');

  // Background fill or gradient
  if (template.backgroundType === 'gradient' && template.bgSecondary) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, template.bgPrimary);
    grad.addColorStop(1, template.bgSecondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = template.bgPrimary;
    ctx.fillRect(0, 0, width, height);
  }

  // Optional photographic backdrop with object-cover math
  if (template.backgroundType === 'image' && template.imageUrl) {
    try {
      const img = await loadImage(template.imageUrl);
      const imgRatio = img.width / img.height;
      const canvasRatio = width / height;
      let drawW = width;
      let drawH = height;
      let offsetX = 0;
      let offsetY = 0;
      if (imgRatio > canvasRatio) {
        drawW = height * imgRatio;
        offsetX = -(drawW - width) / 2;
      } else {
        drawH = width / imgRatio;
        offsetY = -(drawH - height) / 2;
      }
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    } catch {
      // Keep base solid color fallback if image fails to load
    }
  }

  // Contrast scrim for legibility
  const isLightText = template.textColor.toLowerCase() === '#f8fafc' || template.textColor.toLowerCase() === '#ffffff';
  if (state.scrimOpacity > 0) {
    const scrimGrad = ctx.createLinearGradient(0, 0, 0, height);
    const topAlpha = Math.min(state.scrimOpacity * 0.9, 0.92);
    const midAlpha = Math.min(state.scrimOpacity * 0.45, 0.72);
    const botAlpha = Math.min(state.scrimOpacity * 1.15, 0.94);
    if (isLightText) {
      scrimGrad.addColorStop(0, `rgba(15, 23, 42, ${topAlpha})`);
      scrimGrad.addColorStop(0.5, `rgba(15, 23, 42, ${midAlpha})`);
      scrimGrad.addColorStop(1, `rgba(15, 23, 42, ${botAlpha})`);
    } else {
      scrimGrad.addColorStop(0, `rgba(255, 255, 255, ${topAlpha})`);
      scrimGrad.addColorStop(0.5, `rgba(255, 255, 255, ${midAlpha * 0.6})`);
      scrimGrad.addColorStop(1, `rgba(255, 255, 255, ${botAlpha})`);
    }
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle hairline frame border for Swiss/editorial templates
  const pad = Math.round(Math.min(width, height) * 0.085);
  const contentW = width - pad * 2;
  ctx.strokeStyle = isLightText ? 'rgba(248, 250, 252, 0.22)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
  ctx.strokeRect(pad * 0.65, pad * 0.65, width - pad * 1.3, height - pad * 1.3);

  ctx.textAlign = state.align;
  ctx.textBaseline = 'top';
  const anchorX =
    state.align === 'center' ? width / 2 : state.align === 'right' ? width - pad : pad;

  // Kicker
  const kickerSize = Math.round(width * (state.aspectRatio === '16:9' ? 0.017 : 0.028));
  ctx.font = `600 ${kickerSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = state.accentHex || template.accentHex;
  if (state.kicker.trim()) {
    ctx.fillText(state.kicker.trim(), anchorX, pad);
  }

  // Headline
  const headlineSize = Math.round(
    width *
      (state.aspectRatio === '16:9'
        ? 0.058
        : state.aspectRatio === '9:16'
          ? 0.088
          : 0.078),
  );
  const fontFam = getFontFamily(state.fontStyle);
  ctx.font = `700 ${headlineSize}px ${fontFam}`;
  ctx.fillStyle = template.textColor;
  const headlineLines = wrapText(ctx, state.headline || 'Untitled poster', contentW, 4);
  const lineHeight = Math.round(headlineSize * 1.08);
  let cursorY = pad + kickerSize * 2.1;

  for (const line of headlineLines) {
    ctx.fillText(line, anchorX, cursorY);
    cursorY += lineHeight;
  }

  // Subline positioned cleanly below headline
  const subSize = Math.round(width * (state.aspectRatio === '16:9' ? 0.021 : 0.033));
  ctx.font = `400 ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = template.mutedTextColor;
  const subLines = wrapText(ctx, state.subline || '', contentW * 0.9, 3);
  cursorY += Math.round(headlineSize * 0.38);
  for (const line of subLines) {
    ctx.fillText(line, anchorX, cursorY);
    cursorY += Math.round(subSize * 1.45);
  }

  // Footer rule & footer text pinned cleanly to bottom
  const footerSize = Math.round(width * (state.aspectRatio === '16:9' ? 0.015 : 0.024));
  const footerY = height - pad - footerSize;
  ctx.strokeStyle = isLightText ? 'rgba(248, 250, 252, 0.25)' : 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.moveTo(pad, footerY - Math.round(footerSize * 1.1));
  ctx.lineTo(width - pad, footerY - Math.round(footerSize * 1.1));
  ctx.stroke();

  ctx.font = `500 ${footerSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = template.mutedTextColor;
  if (state.footerNote.trim()) {
    ctx.fillText(state.footerNote.trim(), anchorX, footerY);
  }

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeName = (state.headline || template.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  link.download = `${safeName || 'presskit-poster'}-${state.aspectRatio.replace(':', 'x')}.png`;
  link.href = dataUrl;
  link.click();
}
