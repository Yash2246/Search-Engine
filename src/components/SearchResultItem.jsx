import React, { useState } from 'react';
import { ExternalLink, Copy, Check, Hash, FileText } from 'lucide-react';

export const SearchResultItem = ({ item, index, onResultClick }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <article
      className="animate-result-in group relative p-5 rounded-2xl glass-surface hover:glass-surface-hover hover:-translate-y-[2px] transition-all duration-300 select-text"
      style={{
        animationDelay: `${index * 45}ms`,
      }}
    >
      {/* Top Meta, Source Domain & Quiet Copy Action */}
      <div className="flex items-center justify-between text-xs text-[#6e6a82] mb-1.5 font-medium">
        <div className="flex items-center gap-2 truncate max-w-[80%]">
          <span className="truncate font-mono text-[11px] text-violet-700/80 tracking-tight">
            {item.displayUrl}
          </span>
          {item.isTitleMatch ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-600/15 text-violet-800 border border-violet-500/25 text-[10px] uppercase tracking-wider font-semibold shrink-0 shadow-2xs">
              <Hash className="w-2.5 h-2.5 text-violet-600" />
              <span>Topic Name</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-700 border border-slate-400/20 text-[10px] tracking-wider font-medium shrink-0">
              <FileText className="w-2.5 h-2.5 text-slate-500" />
              <span>In Content</span>
            </span>
          )}
          {item.category && (
            <span className="hidden md:inline px-2 py-0.5 rounded-full bg-violet-500/5 text-violet-600/80 border border-violet-500/10 text-[10px] truncate shrink-0">
              {item.category}
            </span>
          )}
        </div>

        {/* Quiet Copy Link Action */}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Link copied" : "Copy link to clipboard"}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all duration-200 cursor-pointer apple-focus-ring ${
            copied
              ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
              : 'text-[#847f98] hover:text-violet-700 hover:bg-violet-500/10'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 stroke-[2.2]" />
              <span className="text-[10px] tracking-tight">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100 transition-opacity stroke-[1.8]" />
              <span className="text-[10px] hidden sm:inline opacity-70 group-hover:opacity-100 transition-opacity">Copy link</span>
            </>
          )}
        </button>
      </div>

      {/* Result Title with brightening & diagonal icon shift on hover */}
      <h2 className="text-[17px] sm:text-[18px] font-medium text-[#191724] group-hover:text-violet-700 transition-colors duration-200 tracking-tight mb-2">
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => onResultClick && onResultClick(e, item)}
          className="inline-flex items-center gap-1.5 rounded-sm apple-focus-ring"
        >
          <span>{item.title}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-violet-600 shrink-0" />
        </a>
      </h2>

      {/* Snippet / Description with BM25 Contextual Highlighting */}
      <p
        className="text-[13.5px] sm:text-[14px] text-[#4d4a5d] leading-relaxed font-normal"
        dangerouslySetInnerHTML={{ __html: item.snippet }}
      />

      {/* Extra metadata */}
      <div className="mt-3 flex items-center gap-3 text-[11px] text-[#86819a]">
        <span>{item.category}</span>
        <span>&bull;</span>
        <span>{item.date}</span>
      </div>
    </article>
  );
};
