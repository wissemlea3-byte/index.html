import React, { useEffect, useState } from 'react';
import {
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  BOOK_SPREADS,
  PHENOMENA,
  type PhenomenonId,
} from '../data/bookContent';
import { AnimatedMiniDiagram } from './AnimatedMiniDiagram';
import { soundFx } from '../utils/soundFx';

interface Book3DProps {
  isOpen: boolean;
  spreadIndex: number;
  exploredIds: Set<PhenomenonId>;
  masteredIds: Set<PhenomenonId>;
  onOpenBook: () => void;
  onChangeSpread: (index: number) => void;
  onSelectPhenomenon: (id: PhenomenonId) => void;
}

export const Book3D: React.FC<Book3DProps> = ({
  isOpen,
  spreadIndex,
  exploredIds,
  masteredIds,
  onOpenBook,
  onChangeSpread,
  onSelectPhenomenon,
}) => {
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [isSwingingOpen, setIsSwingingOpen] = useState(false);
  const spread = BOOK_SPREADS[spreadIndex];
  const rightItem = PHENOMENA[spread.rightPhenomenonId];
  const leftItem = PHENOMENA[spread.leftPhenomenonId];

  const handleTriggerOpen = () => {
    if (isSwingingOpen || isOpen) return;
    setIsSwingingOpen(true);
    soundFx.playBookOpen();
    window.setTimeout(() => {
      onOpenBook();
      setIsSwingingOpen(false);
    }, 780);
  };

  const triggerTurn = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= BOOK_SPREADS.length || nextIdx === spreadIndex) return;
    setFlipDirection(nextIdx > spreadIndex ? 'next' : 'prev');
    soundFx.playPageFlip();
    window.setTimeout(() => {
      onChangeSpread(nextIdx);
    }, 240);
    window.setTimeout(() => {
      setFlipDirection(null);
    }, 640);
  };

  // Keyboard navigation while book is open (RTL: Left arrow goes to next spread, Right arrow goes to previous)
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        triggerTurn(spreadIndex + 1);
      } else if (e.key === 'ArrowRight') {
        triggerTurn(spreadIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const renderElementCard = (
    phenomenonId: PhenomenonId,
    pageNumber: number,
    pageHeader: string,
    pageIntro: string,
    side: 'right' | 'left',
  ) => {
    const item = PHENOMENA[phenomenonId];
    const isExplored = exploredIds.has(phenomenonId);
    const isMastered = masteredIds.has(phenomenonId);

    return (
      <div
        className={`paper-page relative flex flex-col justify-between p-5 sm:p-7 h-full text-slate-900 ${
          side === 'right'
            ? 'gutter-shadow-left rounded-r-xl border-l border-amber-900/15'
            : 'gutter-shadow-right rounded-l-xl'
        }`}
      >
        {/* Top Page Running Header (Zero-pill clean editorial typography) */}
        <div>
          <div className="flex items-center justify-between text-xs text-stone-500 pb-2.5 border-b border-stone-300/80">
            <span className="font-medium truncate">{spread.chapterTitle}</span>
            <span className="font-mono-num shrink-0">صفحة {pageNumber}</span>
          </div>

          <div className="mt-4">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {pageHeader}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 mt-1.5 leading-relaxed">
              {pageIntro}
            </p>
          </div>

          {/* Interactive Clickable Element Card with Moving Animated Diagram */}
          <button
            type="button"
            onClick={() => onSelectPhenomenon(phenomenonId)}
            className="group mt-4 w-full text-right rounded-xl border border-stone-300/90 bg-white/90 hover:bg-white hover:border-amber-600/70 transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600"
          >
            {/* Photorealistic 3D Diorama Window with Living Motion & Explanatory Pins */}
            <div className="relative h-44 sm:h-48 w-full bg-slate-900 border-b border-stone-200 overflow-hidden">
              <AnimatedMiniDiagram id={phenomenonId} showPins />

              {/* Clean bottom scrim for crisp CTA visibility */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-amber-300" />
                  <span>اضغط لتدوير المجسم 3D بالكامل</span>
                </span>
                <span className="text-[11px] font-semibold text-amber-200 group-hover:translate-x-[-3px] transition-transform">
                  تفاعل 3D ←
                </span>
              </div>
            </div>

            {/* Element Title & Concise Textbook Summary */}
            <div className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-amber-800 transition-colors leading-snug">
                  {item.title}
                </h4>
                {isMastered ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-label="تم إتقان المفهوم" />
                ) : isExplored ? (
                  <Layers className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-label="تم الاستكشاف" />
                ) : null}
              </div>

              <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                {item.shortSummary}
              </p>

              {/* Key scientific bullet points preview */}
              <div className="pt-2 border-t border-stone-200/80 space-y-1">
                {item.keyPoints.slice(0, 2).map((kp, i) => (
                  <p key={i} className="text-[11px] sm:text-xs text-stone-700 leading-relaxed flex items-start gap-1.5">
                    <span className="text-amber-700 font-bold">•</span>
                    <span className="line-clamp-2">{kp}</span>
                  </p>
                ))}
              </div>
            </div>
          </button>
        </div>

        {/* Bottom Page Footer Note */}
        <div className="mt-4 pt-2.5 border-t border-stone-300/70 flex items-center justify-between text-[11px] text-stone-500">
          <span>
            {isMastered
              ? 'مفهوم مكتمل · أحسنت'
              : isExplored
              ? 'تمت مشاهدة المجسم 3D'
              : 'صورة ثلاثية الأبعاد واقعية ومتحركة'}
          </span>
          <span className="font-mono-num">
            {pageNumber} / {BOOK_SPREADS.length * 2}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-4 py-4 sm:py-6 overflow-y-auto">
      {/* 3D Book Perspective Stage */}
      <div className="book-stage w-full flex flex-col items-center justify-center my-auto">
        {!isOpen ? (
          /* ================= CLOSED 3D HARDCOVER BOOK ================= */
          <div className="flex flex-col items-center gap-6">
            <div
              onClick={handleTriggerOpen}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTriggerOpen();
                }
              }}
              aria-label="افتح الكتاب التفاعلي ثلاثي الأبعاد"
              className="book-assembly relative w-[min(360px,88vw)] sm:w-[415px] h-[515px] sm:h-[560px] cursor-pointer group"
              style={{
                transform: isSwingingOpen
                  ? 'rotateY(0deg) rotateX(0deg) scale(1.04)'
                  : 'rotateY(16deg) rotateX(6deg)',
              }}
            >
              {/* Soft Desk Ground Shadow */}
              <div
                className="absolute -bottom-8 inset-x-4 h-12 rounded-full bg-black/65 blur-xl pointer-events-none"
                style={{ transform: 'translateZ(-40px)' }}
              />

              {/* Inside First Cream Page revealed underneath the swinging 3D front cover */}
              <div className="absolute inset-0 rounded-l-2xl rounded-r-md paper-page border border-amber-900/20 shadow-inner p-7 flex flex-col justify-center items-center text-center text-slate-800">
                <p className="text-xs font-semibold text-amber-800">الفصل الأول</p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-1">الزلازل وأسبابها</h2>
                <p className="text-sm text-stone-600 mt-2 max-w-[26ch]">
                  جارٍ فتح الكتاب التفاعلي ثلاثي الأبعاد...
                </p>
              </div>

              {/* Stacked Paper Edges (Left edge in RTL book) */}
              <div
                className="absolute top-3 bottom-3 -left-4 w-6 rounded-l-sm bg-gradient-to-r from-[#E6DCC6] via-[#F7F1E3] to-[#D6C7A9] border-y border-l border-amber-900/30"
                style={{
                  transform: 'rotateY(-84deg) translateZ(10px)',
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(120,90,50,0.12) 0px, rgba(120,90,50,0.12) 1px, transparent 1px, transparent 3px)',
                }}
              />

              {/* Thick Hardcover Spine (Right side in RTL book) */}
              <div
                className="absolute top-0 bottom-0 -right-5 w-10 rounded-r-md bg-gradient-to-l from-[#0B1F2E] via-[#173B54] to-[#0D2436] border border-amber-400/30 flex flex-col items-center justify-center shadow-inner"
                style={{ transform: 'rotateY(82deg) translateZ(16px)' }}
              >
                <span className="text-[11px] font-bold tracking-wider text-amber-300/90 [writing-mode:vertical-rl]">
                  أطلس الجيولوجيا ثلاثي الأبعاد
                </span>
              </div>

              {/* Swinging Front Hardcover Flap (rotates open 168deg around the right spine!) */}
              <div
                className="book-cover-flap absolute inset-0"
                style={{
                  transform: isSwingingOpen ? 'rotateY(168deg)' : 'rotateY(0deg)',
                }}
              >
                <div className="book-cover-face absolute inset-0 rounded-l-2xl rounded-r-md bg-gradient-to-br from-[#163850] via-[#10293B] to-[#0B1C29] border-2 border-amber-400/45 shadow-[0_28px_60px_rgba(0,0,0,0.65)] p-6 sm:p-8 flex flex-col justify-between overflow-hidden transition-transform duration-300 group-hover:scale-[1.015]">
                {/* Embossed Gold Corner Frame */}
                <div className="absolute inset-3.5 rounded-xl border border-amber-300/30 pointer-events-none" />
                <div className="absolute inset-5 rounded-lg border border-amber-300/15 pointer-events-none" />

                {/* Top Editorial Classification */}
                <div className="relative z-10 text-center space-y-1">
                  <p className="text-xs font-medium text-amber-300/90">
                    علوم الطبيعة والحياة · الكتاب التفاعلي 3D
                  </p>
                  <div className="w-16 h-px bg-amber-400/50 mx-auto mt-2" />
                </div>

                {/* Central Photorealistic 3D Geological Medallion on Cover */}
                <div className="relative z-10 my-auto flex flex-col items-center">
                  <div className="w-52 h-36 rounded-xl overflow-hidden border-2 border-amber-400/55 shadow-[0_14px_34px_rgba(0,0,0,0.55)] bg-slate-950">
                    <AnimatedMiniDiagram id="convection-currents" showPins={false} />
                  </div>

                  <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold text-amber-50 text-center leading-tight">
                    الديناميكية الداخلية للكرة الأرضية
                  </h1>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 text-center max-w-[28ch] leading-relaxed">
                    افتح الكتاب واضغط على أي ظاهرة لتشاهدها بواقعية عالية وتتحرك في مجسم ثلاثي الأبعاد
                  </p>
                </div>

                {/* Cover Action Trigger */}
                <div className="relative z-10 flex flex-col items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm shadow-lg group-hover:bg-amber-400 transition-colors">
                    <Sparkles className="w-4 h-4" />
                    <span>افتح الكتاب</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    3 فصول · 12 مجسماً ثلاثي الأبعاد متحركاً
                  </span>
                </div>
                </div>
                {/* Inside endpaper revealed as the 3D hardcover swings past 90 degrees */}
                <div className="book-cover-back absolute inset-0 rounded-r-2xl rounded-l-md bg-[#EFE7D6] border-2 border-amber-900/25 shadow-inner p-6 flex items-center justify-center">
                  <div className="w-full h-full rounded-lg border border-amber-800/20 flex flex-col items-center justify-center text-stone-600">
                    <span className="text-sm font-bold text-stone-700">أطلس الجيولوجيا ثلاثي الأبعاد</span>
                    <span className="text-xs text-stone-500 mt-1">الديناميكية الداخلية للكرة الأرضية</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= OPEN 3D DOUBLE-PAGE SPREAD ================= */
          <div className="w-full max-w-[1160px] flex flex-col items-center gap-4">
            {/* Hardcover Backing + Open 3D Book Spread */}
            <div className="relative w-full rounded-2xl bg-[#10293B] p-2 sm:p-3 border border-amber-400/35 shadow-[0_30px_70px_rgba(0,0,0,0.65)]">
              {/* Outer paper thickness rim */}
              <div className="relative w-full rounded-xl bg-[#EAE0CC] p-[3px] shadow-inner">
                {/* 2-Page RTL Book Grid (Right Page = Odd, Left Page = Even) */}
                <div className="relative grid grid-cols-1 lg:grid-cols-2 min-h-[530px] sm:min-h-[565px] rounded-xl overflow-hidden">
                  {/* Right Page (Read First in Arabic) */}
                  {renderElementCard(
                    spread.rightPhenomenonId,
                    spread.rightPageNumber,
                    spread.rightPageHeader,
                    spread.rightIntro,
                    'right',
                  )}

                  {/* Left Page (Read Second in Arabic) */}
                  {renderElementCard(
                    spread.leftPhenomenonId,
                    spread.leftPageNumber,
                    spread.leftPageHeader,
                    spread.leftIntro,
                    'left',
                  )}

                  {/* Center Spine Binding Shadow Line (Desktop) */}
                  <div className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-transparent via-stone-900/20 to-transparent" />

                  {/* Real 3D Page-Flip Overlay Sheet during page transitions */}
                  {flipDirection && (
                    <div
                      className={`hidden lg:block flip-sheet absolute top-0 bottom-0 w-1/2 z-30 paper-page border border-stone-300 shadow-2xl ${
                        flipDirection === 'next'
                          ? 'left-0 animate-flip-next rounded-l-xl'
                          : 'right-0 animate-flip-prev rounded-r-xl'
                      }`}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Quiet Fact Note + Page Turn Navigation Bar */}
            <div className="w-full flex flex-col md:flex-row items-center justify-between gap-3 px-1">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl text-center md:text-right">
                {spread.factNote}
              </p>

              {/* Page Turn Controls (RTL: Previous is Right, Next is Left) */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => triggerTurn(spreadIndex - 1)}
                  disabled={spreadIndex === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>الصفحة السابقة</span>
                </button>

                {/* Direct Spread Selector Dots/Numbers */}
                <div className="flex items-center gap-1 px-2">
                  {BOOK_SPREADS.map((sp) => (
                    <button
                      key={sp.spreadIndex}
                      onClick={() => triggerTurn(sp.spreadIndex)}
                      aria-label={`الانتقال إلى الصفحة ${sp.rightPageNumber}-${sp.leftPageNumber}`}
                      className={`w-7 h-7 rounded-md font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                        sp.spreadIndex === spreadIndex
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                      }`}
                    >
                      {sp.spreadIndex + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => triggerTurn(spreadIndex + 1)}
                  disabled={spreadIndex === BOOK_SPREADS.length - 1}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-35 disabled:cursor-not-allowed text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>الصفحة التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Subtle Click Reminder */}
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span>{rightItem.title}</span>
              <span aria-hidden="true">·</span>
              <span>{leftItem.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-amber-300/90">
                {exploredIds.size} / 12 مستكشف
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
