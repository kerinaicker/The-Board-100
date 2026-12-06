import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Board100Logo } from './Logo';

interface OpeningExperienceProps {
  onEnter: () => void;
  reducedMotion?: boolean;
}

export const OpeningExperience: React.FC<OpeningExperienceProps> = ({
  onEnter,
  reducedMotion = false,
}) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 11) % 96 + 2}%`,
        top: `${(i * 53 + 7) % 90 + 5}%`,
        size: (i % 3) + 1.5,
        opacity: 0.14 + (i % 4) * 0.08,
        delay: `${(i % 7) * 0.8}s`,
      })),
    [],
  );

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#080809] text-[#F5F1E8] flex flex-col justify-between px-6 py-8 md:px-12 md:py-10">
      {/* Subtle Golden Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(212, 175, 55, 0.11) 0%, rgba(198, 166, 107, 0.03) 38%, rgba(8, 8, 9, 0) 70%)',
        }}
      />

      {/* Delicate Ambient Gold Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className={`absolute rounded-full bg-[#D4AF37] ${reducedMotion ? '' : 'animate-pulse'}`}
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              opacity: p.opacity,
              animationDelay: p.delay,
              animationDuration: '4.5s',
            }}
          />
        ))}
      </div>

      {/* Top Bar: Institutional Identity & Skip Introduction */}
      <header className="relative z-10 flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
        <div className="text-xs tracking-[0.2em] uppercase text-[#C6A66B]">
          Kerissa Naicker&apos;s THE BOARD 100
        </div>
        <button
          type="button"
          onClick={onEnter}
          className="text-xs tracking-[0.14em] uppercase text-[#929296] hover:text-[#F1DCA7] transition-colors py-2 px-3 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] whitespace-nowrap shrink-0"
        >
          Skip Introduction
        </button>
      </header>

      {/* Centerpiece: Bespoke 100-Node Monogram & Editorial Typography */}
      <main className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto my-auto py-8">
        <div className="mb-7">
          <Board100Logo size={184} animate={!reducedMotion} />
        </div>

        <p className="text-xs md:text-sm tracking-[0.26em] uppercase text-[#C6A66B] mb-3">
          Collective Intelligence AI Boardroom
        </p>

        <h1 className="font-serif-luxury text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-[#F5F1E8] mb-4 text-balance">
          THE BOARD <span className="gold-gradient-text">100</span>
        </h1>

        <p className="font-serif-luxury italic text-2xl sm:text-3xl text-[#F1DCA7] mb-3 text-balance">
          One Idea. One Hundred Minds.
        </p>

        <p className="text-sm sm:text-base text-[#929296] max-w-xl leading-relaxed mb-8">
          Extraordinary ideas deserve extraordinary intelligence. Enter a private virtual
          boardroom of one hundred specialised AI minds engineered to critique, debate, refine,
          and vote on your vision.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            type="button"
            onClick={onEnter}
            className="gold-metallic-btn inline-flex items-center gap-3 px-8 py-3.5 rounded-lg text-sm font-semibold tracking-[0.08em] uppercase cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F1DCA7]"
          >
            <span>Enter the Boardroom</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-[#D4AF37]/20 w-full max-w-md">
          <p className="font-serif-luxury text-lg tracking-wide text-[#F1DCA7]">
            An Original Concept by Kerissa Naicker
          </p>
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="relative z-10 text-center text-xs tracking-[0.08em] text-[#929296] max-w-6xl w-full mx-auto">
        THE BOARD 100 | Conceived &amp; Created by Kerissa Naicker
      </footer>
    </div>
  );
};
