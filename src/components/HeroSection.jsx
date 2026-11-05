import React from 'react';
import { Sparkles } from 'lucide-react';

export const HeroSection = ({ isExiting }) => {
  return (
    <div
      className={`text-center max-w-2xl px-6 transition-all duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting
          ? 'opacity-0 -translate-y-6 scale-[0.98] pointer-events-none'
          : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      {/* Subtle brand tag */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/[0.08] border border-violet-500/15 text-violet-700 text-[11px] font-medium tracking-wider uppercase mb-5 select-none shadow-xs">
        <Sparkles className="w-3 h-3 text-violet-600" />
        <span>Intelligent Discovery</span>
      </div>

      {/* Hero Title */}
      <h1 className="text-4xl sm:text-6xl md:text-7xl font-light tracking-tight text-[#16151f] mb-4 select-none">
        Nexus <span className="text-violet-600 font-normal">AI</span>
      </h1>

      {/* Understated Tagline */}
      <p className="text-sm sm:text-base md:text-lg text-[#5e5b6e] font-normal tracking-normal max-w-lg mx-auto leading-relaxed select-none mb-2">
        Next-generation search intelligence with Okapi BM25 ranking &amp; Google-style AI Overview.
      </p>
    </div>
  );
};
