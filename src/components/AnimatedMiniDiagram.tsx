import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import type { PhenomenonId } from '../data/bookContent';
import { PHENOMENON_MEDIA } from '../data/phenomenonMedia';

interface Props {
  id: PhenomenonId;
  showPins?: boolean;
  interactiveTilt?: boolean;
}

const PIN_COLOR_MAP: Record<'amber' | 'sky' | 'rose' | 'emerald', string> = {
  amber: 'border-amber-300/80 text-amber-50',
  sky: 'border-sky-300/80 text-sky-50',
  rose: 'border-rose-300/80 text-rose-50',
  emerald: 'border-emerald-300/80 text-emerald-50',
};

const PIN_DOT_MAP: Record<'amber' | 'sky' | 'rose' | 'emerald', string> = {
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  rose: 'bg-rose-400',
  emerald: 'bg-emerald-400',
};

/**
 * Photorealistic 3D geological diorama viewport with living motion,
 * animated scientific flow vectors, and crisp Arabic callout pins.
 */
export const AnimatedMiniDiagram: React.FC<Props> = ({
  id,
  showPins = true,
  interactiveTilt = false,
}) => {
  const media = PHENOMENON_MEDIA[id];
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 12 });
  };

  const handleMouseLeave = () => {
    if (!interactiveTilt) return;
    setTilt({ rx: 0, ry: 0 });
  };

  const renderAnimatedOverlay = () => {
    switch (media.motionType) {
      case 'waves':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <circle cx="140" cy="124" r="24" fill="none" stroke="#FACC15" strokeWidth="2.2" className="anim-wave-1" />
            <circle cx="140" cy="124" r="24" fill="none" stroke="#FB923C" strokeWidth="1.8" className="anim-wave-2" />
            <circle cx="140" cy="124" r="24" fill="none" stroke="#EF4444" strokeWidth="1.5" className="anim-wave-3" />
          </svg>
        );

      case 'tsunami':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <g className="anim-arrow-right">
              <path
                d="M74,64 L132,64 M120,56 L134,64 L120,72"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <path
              d="M84,132 L84,108 M78,116 L84,106 L90,116"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="anim-magma"
            />
          </svg>
        );

      case 'fault':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <g className="anim-arrow-right">
              <path d="M26,95 L64,95 M54,87 L66,95 L54,103" fill="none" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="anim-arrow-left">
              <path d="M294,95 L256,95 M266,87 L254,95 L266,103" fill="none" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <circle cx="164" cy="100" r="18" fill="none" stroke="#FACC15" strokeWidth="2" className="anim-wave-1" />
          </svg>
        );

      case 'folds':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <g className="anim-arrow-right">
              <path d="M18,108 L54,108 M44,100 L56,108 L44,116" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="anim-arrow-left">
              <path d="M302,108 L266,108 M276,100 L264,108 L276,116" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          </svg>
        );

      case 'drift':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <line x1="118" y1="92" x2="226" y2="92" stroke="#FDE047" strokeWidth="2.2" className="anim-dash-flow" />
            <g className="anim-arrow-left">
              <path d="M148,74 L118,74 M126,68 L116,74 L126,80" fill="none" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" />
            </g>
            <g className="anim-arrow-right">
              <path d="M196,74 L226,74 M218,68 L228,74 L218,80" fill="none" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" />
            </g>
          </svg>
        );

      case 'ridge':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <g className="anim-arrow-left">
              <path d="M132,96 L96,96 M106,90 L94,96 L106,102" fill="none" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g className="anim-arrow-right">
              <path d="M192,96 L228,96 M218,90 L230,96 L218,102" fill="none" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
            </g>
            <path d="M134,152 L144,116" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" className="anim-dash-flow" />
          </svg>
        );

      case 'convection':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <ellipse cx="104" cy="112" rx="44" ry="26" fill="none" stroke="#FEF08A" strokeWidth="2.4" className="anim-dash-flow" />
            <ellipse cx="216" cy="112" rx="44" ry="26" fill="none" stroke="#FEF08A" strokeWidth="2.4" className="anim-dash-flow" />
          </svg>
        );

      case 'subduction':
      case 'andes':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path
              d="M92,102 L168,118 L212,148"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="anim-dash-flow"
            />
            <path
              d="M226,138 L226,72"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.6"
              strokeLinecap="round"
              className="anim-dash-flow"
            />
          </svg>
        );

      case 'volcano':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path d="M236,138 L236,56" fill="none" stroke="#FACC15" strokeWidth="2.8" className="anim-dash-flow" />
            <path d="M114,58 L70,86" fill="none" stroke="#FB923C" strokeWidth="2.6" className="anim-dash-flow" />
          </svg>
        );

      case 'himalayas':
        return (
          <svg
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <g className="anim-arrow-right">
              <path d="M36,96 L82,96 M72,89 L84,96 L72,103" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g className="anim-arrow-left">
              <path d="M284,96 L238,96 M248,89 L236,96 L248,103" fill="none" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
            </g>
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full overflow-hidden bg-slate-900"
      style={interactiveTilt ? { perspective: '1000px' } : undefined}
    >
      <div
        className="w-full h-full transition-transform duration-200 ease-out"
        style={
          interactiveTilt
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.03)` }
            : undefined
        }
      >
        {!imgFailed ? (
          <img
            src={media.imageSrc}
            alt={media.alt}
            referrerPolicy="no-referrer"
            loading="eager"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover anim-diorama-float select-none"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex flex-col items-center justify-center gap-2 text-slate-300 p-4">
            <Layers className="w-8 h-8 text-amber-400" />
            <span className="text-xs font-medium text-center">{media.alt}</span>
          </div>
        )}
      </div>

      {/* Subtle radial vignette for crisp contrast */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20" />

      {/* Live Animated Scientific Motion Overlay */}
      {renderAnimatedOverlay()}

      {/* Crisp Explanatory Arabic Feature Callout Pins */}
      {showPins &&
        media.pins.map((pin, idx) => (
          <div
            key={idx}
            style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-slate-950/88 border text-[10px] sm:text-[11px] font-bold whitespace-nowrap shadow-md flex items-center gap-1 ${PIN_COLOR_MAP[pin.color]}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${PIN_DOT_MAP[pin.color]}`} />
            <span>{pin.text}</span>
          </div>
        ))}
    </div>
  );
};
