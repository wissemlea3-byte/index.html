import { useState } from 'react';
import { Book3D } from './components/Book3D';
import { PhenomenonViewer3D } from './components/PhenomenonViewer3D';
import { BOOK_SPREADS, CHAPTERS, type PhenomenonId } from './data/bookContent';
import { soundFx } from './utils/soundFx';

export default function App() {
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [activePhenomenon, setActivePhenomenon] = useState<PhenomenonId | null>(null);
  const [exploredIds, setExploredIds] = useState<Set<PhenomenonId>>(() => new Set());
  const [masteredIds, setMasteredIds] = useState<Set<PhenomenonId>>(() => new Set());

  const currentChapterId = BOOK_SPREADS[spreadIndex].chapterId;

  const handleOpenBook = () => {
    setIsBookOpen(true);
  };

  const handleJumpChapter = (firstSpread: number) => {
    setActivePhenomenon(null);
    if (!isBookOpen) {
      soundFx.playBookOpen();
      setIsBookOpen(true);
    } else if (firstSpread !== spreadIndex) {
      soundFx.playPageFlip();
    }
    setSpreadIndex(firstSpread);
  };

  const handleSelectPhenomenon = (id: PhenomenonId) => {
    soundFx.playLaunch3D();
    setActivePhenomenon(id);
    setExploredIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleQuizMastered = (id: PhenomenonId) => {
    setMasteredIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleTopAction = () => {
    if (activePhenomenon) {
      soundFx.playPageFlip();
      setActivePhenomenon(null);
      return;
    }
    if (isBookOpen) {
      soundFx.playBookOpen();
      setIsBookOpen(false);
    } else {
      soundFx.playBookOpen();
      setIsBookOpen(true);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0C1422] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract (only shown in Book mode; full-screen WebGL uses unobstructed HUD) */}
      {!activePhenomenon && (
        <header className="shrink-0 h-16 px-5 sm:px-8 border-b border-slate-800/90 bg-[#0C1422] flex items-center justify-between gap-8 z-20">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => {
              setActivePhenomenon(null);
              setIsBookOpen(false);
            }}
            className="font-display text-lg font-extrabold tracking-tight text-amber-50 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            أطلس الجيولوجيا 3D
          </button>

          {/* Zone 2: Clean Single-Line Chapter Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            {CHAPTERS.map((ch) => {
              const active = isBookOpen && currentChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleJumpChapter(ch.firstSpread)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-amber-400 text-amber-100'
                      : 'border-transparent hover:text-slate-100 hover:border-slate-600'
                  }`}
                >
                  {ch.title}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleTopAction}
              className="px-4 py-2 text-xs sm:text-sm font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBookOpen ? 'إغلاق الكتاب' : 'افتح الكتاب'}
            </button>
          </div>
        </header>
      )}

      {/* Main Stage: Either 3D Opening Book on Study Desk OR Full-Viewport 3D Interactive Phenomenon */}
      <main
        className="flex-1 min-h-0 relative overflow-hidden"
        style={
          !activePhenomenon
            ? {
                backgroundImage:
                  'radial-gradient(ellipse at 50% 35%, rgba(30, 58, 95, 0.45) 0%, rgba(12, 20, 34, 1) 72%)',
              }
            : undefined
        }
      >
        {activePhenomenon ? (
          <PhenomenonViewer3D
            phenomenonId={activePhenomenon}
            onBackToBook={() => {
              soundFx.playPageFlip();
              setActivePhenomenon(null);
            }}
            onQuizMastered={handleQuizMastered}
            isMastered={masteredIds.has(activePhenomenon)}
          />
        ) : (
          <Book3D
            isOpen={isBookOpen}
            spreadIndex={spreadIndex}
            exploredIds={exploredIds}
            masteredIds={masteredIds}
            onOpenBook={handleOpenBook}
            onChangeSpread={setSpreadIndex}
            onSelectPhenomenon={handleSelectPhenomenon}
          />
        )}
      </main>
    </div>
  );
}
