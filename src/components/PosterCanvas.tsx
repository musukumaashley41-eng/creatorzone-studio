import { useState } from 'react';
import type { PosterAspect, PosterFontStyle, PosterTemplate, TextAlignOption } from '../types';

interface PosterCanvasProps {
  template: PosterTemplate;
  aspectRatio: PosterAspect;
  kicker: string;
  headline: string;
  subline: string;
  footerNote: string;
  fontStyle: PosterFontStyle;
  align: TextAlignOption;
  scrimOpacity: number;
  accentHex: string;
  compact?: boolean;
  lockedOverlay?: boolean;
}

const ASPECT_CLASS: Record<PosterAspect, string> = {
  '4:5': 'aspect-[4/5]',
  '1:1': 'aspect-square',
  '9:16': 'aspect-[9/16]',
  '16:9': 'aspect-[16/9]',
};

export function PosterCanvas({
  template,
  aspectRatio,
  kicker,
  headline,
  subline,
  footerNote,
  fontStyle,
  align,
  scrimOpacity,
  accentHex,
  compact = false,
  lockedOverlay = false,
}: PosterCanvasProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isLightText =
    template.textColor.toLowerCase() === '#f8fafc' ||
    template.textColor.toLowerCase() === '#ffffff';

  const alignClass =
    align === 'center'
      ? 'text-center items-center'
      : align === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

  const fontStyleClass =
    fontStyle === 'serif'
      ? 'font-serif'
      : fontStyle === 'mono'
        ? 'font-mono tracking-tight'
        : 'font-display tracking-tight';

  const backgroundStyle: React.CSSProperties =
    template.backgroundType === 'gradient' && template.bgSecondary
      ? { backgroundImage: `linear-gradient(135deg, ${template.bgPrimary}, ${template.bgSecondary})` }
      : { backgroundColor: template.bgPrimary };

  const scrimStyle: React.CSSProperties | undefined =
    scrimOpacity > 0
      ? {
          backgroundImage: isLightText
            ? `linear-gradient(to bottom, rgba(15,23,42,${Math.min(scrimOpacity * 0.9, 0.92)}), rgba(15,23,42,${Math.min(scrimOpacity * 0.45, 0.72)}) 50%, rgba(15,23,42,${Math.min(scrimOpacity * 1.15, 0.94)}))`
            : `linear-gradient(to bottom, rgba(255,255,255,${Math.min(scrimOpacity * 0.9, 0.92)}), rgba(255,255,255,${Math.min(scrimOpacity * 0.25, 0.6)}) 52%, rgba(255,255,255,${Math.min(scrimOpacity * 1.1, 0.92)}))`,
        }
      : undefined;

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${ASPECT_CLASS[aspectRatio]} ${
        compact ? 'rounded-lg' : 'rounded-xl shadow-[0_12px_36px_-16px_rgba(15,23,42,0.22)]'
      }`}
      style={backgroundStyle}
    >
      {template.backgroundType === 'image' && template.imageUrl && !imgFailed ? (
        <img
          src={template.imageUrl}
          alt={template.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : null}

      {scrimStyle ? <div className="absolute inset-0" style={scrimStyle} /> : null}

      {/* Inner editorial hairline frame */}
      <div
        className={`absolute pointer-events-none ${compact ? 'inset-2.5' : 'inset-5'} border`}
        style={{
          borderColor: isLightText ? 'rgba(248, 250, 252, 0.22)' : 'rgba(15, 23, 42, 0.14)',
        }}
      />

      <div
        className={`relative z-10 h-full flex flex-col justify-between ${
          compact ? 'p-4' : aspectRatio === '16:9' ? 'p-8 sm:p-10' : 'p-7 sm:p-9'
        }`}
      >
        <div className={`flex flex-col ${alignClass}`}>
          {kicker ? (
            <p
              className={`font-medium ${
                compact ? 'text-[9px] leading-tight' : 'text-[11px] sm:text-xs'
              }`}
              style={{ color: accentHex || template.accentHex }}
            >
              {kicker}
            </p>
          ) : null}

          <h3
            className={`${fontStyleClass} font-bold text-balance ${
              compact
                ? aspectRatio === '16:9'
                  ? 'mt-1.5 text-sm leading-[1.1]'
                  : 'mt-1.5 text-base leading-[1.08]'
                : aspectRatio === '16:9'
                  ? 'mt-3 text-2xl sm:text-3xl md:text-4xl leading-[1.08] max-w-[82%]'
                  : 'mt-3 text-2xl sm:text-4xl leading-[1.06]'
            }`}
            style={{ color: template.textColor }}
          >
            {headline || 'Untitled poster'}
          </h3>

          {subline ? (
            <p
              className={`${
                compact
                  ? 'mt-1 text-[9px] leading-snug line-clamp-2 max-w-[92%]'
                  : 'mt-3 text-xs sm:text-sm leading-relaxed max-w-[88%]'
              }`}
              style={{ color: template.mutedTextColor }}
            >
              {subline}
            </p>
          ) : null}
        </div>

        <div
          className={`pt-2 border-t flex ${
            align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'
          }`}
          style={{
            borderColor: isLightText ? 'rgba(248, 250, 252, 0.25)' : 'rgba(15, 23, 42, 0.16)',
          }}
        >
          <p
            className={`font-mono truncate ${compact ? 'text-[8px]' : 'text-[10px] sm:text-xs'}`}
            style={{ color: template.mutedTextColor }}
          >
            {footerNote}
          </p>
        </div>
      </div>

      {lockedOverlay ? (
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/75 to-transparent pointer-events-none flex items-end justify-end p-3">
          <span className="text-[11px] font-medium text-white">Pro template preview</span>
        </div>
      ) : null}
    </div>
  );
}
