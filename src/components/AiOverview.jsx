import React, { useState } from 'react';
import {
  Sparkles,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Send,
  Loader2,
  BookOpen,
  HelpCircle,
  KeyRound,
  Compass
} from 'lucide-react';

export const AiOverview = ({
  query,
  aiData,
  isLoading,
  isAiModeOnly = false,
  onSelectQuery
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null); // 'like' | 'dislike' | null

  // Follow-up conversation state
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [conversationThread, setConversationThread] = useState([]);

  // Copy summary to clipboard
  const handleCopy = () => {
    if (!aiData || !aiData.summary) return;
    const textToCopy = `${aiData.summary}\n\nKey Points:\n` +
      (aiData.keyPoints || []).map((pt) => `• ${pt}`).join('\n');
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Submit interactive follow-up question
  const handleAskFollowUp = async (questionToAsk) => {
    const q = (questionToAsk || followUpQuestion).trim();
    if (!q || isAskingFollowUp) return;

    setFollowUpQuestion('');
    setIsAskingFollowUp(true);

    try {
      const res = await fetch('/api/ai/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query,
          context: aiData ? aiData.summary : '',
          question: q
        })
      });
      const data = await res.json();
      setConversationThread((prev) => [
        ...prev,
        {
          question: q,
          answer: data.answer || 'Thank you for your question.',
          provider: data.provider || 'Nexus AI'
        }
      ]);
    } catch (err) {
      console.error('Follow-up error:', err);
      setConversationThread((prev) => [
        ...prev,
        {
          question: q,
          answer: 'Unable to process follow-up at the moment. Please check your connection.',
          provider: 'Nexus AI'
        }
      ]);
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  // Skeleton loading state
  if (isLoading) {
    return (
      <div className="w-full mb-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-violet-500/[0.04] via-fuchsia-500/[0.02] to-white border border-violet-500/20 shadow-xs animate-pulse">
        <div className="flex items-center justify-between pb-4 border-b border-violet-500/10">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div>
              <div className="w-24 h-4 rounded-md bg-violet-200/60" />
              <div className="w-32 h-2.5 rounded-md bg-violet-100/60 mt-1" />
            </div>
          </div>
          <div className="w-20 h-5 rounded-full bg-violet-100/60" />
        </div>

        <div className="space-y-2.5 mt-4">
          <div className="w-full h-3.5 rounded bg-violet-100/50" />
          <div className="w-11/12 h-3.5 rounded bg-violet-100/50" />
          <div className="w-4/5 h-3.5 rounded bg-violet-100/50" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-violet-500/10">
          <div className="h-14 rounded-xl bg-violet-100/40" />
          <div className="h-14 rounded-xl bg-violet-100/40" />
          <div className="h-14 rounded-xl bg-violet-100/40" />
        </div>
      </div>
    );
  }

  if (!aiData || !aiData.summary) {
    return null;
  }

  const sources = aiData.sources || [];
  const keyPoints = aiData.keyPoints || [];
  const followUps = aiData.followUps || [];

  return (
    <div
      className={`w-full mb-6 rounded-2xl transition-all duration-300 relative overflow-hidden select-text ${
        isAiModeOnly
          ? 'p-6 sm:p-8 bg-gradient-to-br from-violet-500/[0.06] via-white to-fuchsia-500/[0.04] border-2 border-violet-500/30 shadow-md ring-4 ring-violet-500/5'
          : 'p-5 sm:p-6 bg-gradient-to-br from-violet-500/[0.04] via-white to-violet-500/[0.02] border border-violet-500/20 shadow-xs'
      }`}
    >
      {/* Decorative top accent gradient line */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-600" />

      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-violet-500/10 select-none">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-fuchsia-500 flex items-center justify-center text-white shadow-xs shrink-0">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-[#161424]">
                AI Overview
              </h2>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-violet-600/10 text-violet-700 border border-violet-500/20">
                Nexus AI
              </span>
            </div>
            <p className="text-[11px] text-[#716c84]">
              {aiData.provider || 'Grounded Wikipedia Intelligence'} &bull; {aiData.tookMs || 50}ms
            </p>
          </div>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-1.5 text-xs text-[#706b84]">
          <button
            type="button"
            onClick={handleCopy}
            title="Copy Overview"
            className="p-1.5 rounded-lg hover:bg-violet-500/10 hover:text-violet-700 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setFeedback(feedback === 'like' ? null : 'like')}
            title="Good answer"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              feedback === 'like' ? 'bg-violet-100 text-violet-700' : 'hover:bg-violet-500/10 hover:text-violet-700'
            }`}
          >
            <ThumbsUp className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setFeedback(feedback === 'dislike' ? null : 'dislike')}
            title="Needs improvement"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              feedback === 'dislike' ? 'bg-rose-100 text-rose-700' : 'hover:bg-violet-500/10 hover:text-rose-600'
            }`}
          >
            <ThumbsDown className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse Overview' : 'Expand Overview'}
            className="p-1.5 rounded-lg hover:bg-violet-500/10 hover:text-violet-700 transition-colors cursor-pointer ml-1"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Overview Content */}
      {isExpanded && (
        <div className="mt-4 space-y-4 animate-fade-in">
          {/* Main Executive Summary */}
          <div className="text-[14px] sm:text-[15px] leading-relaxed text-[#232032] font-normal">
            {aiData.summary}
          </div>

          {/* Key Points Bullet List */}
          {keyPoints.length > 0 && (
            <div className="p-3.5 rounded-xl bg-violet-500/[0.03] border border-violet-500/10 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-900 block">
                Key Insights &amp; Principles:
              </span>
              <ul className="space-y-1.5">
                {keyPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-[13px] text-[#332f45] leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-600 mt-2 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Google-Style Grounded Sources Carousel */}
          {sources.length > 0 && (
            <div className="pt-2">
              <div className="flex items-center justify-between text-[11px] text-[#78738e] mb-2 font-medium">
                <span>Verified Sources Cited</span>
                <span>Wikipedia Corpus</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {sources.slice(0, 3).map((src) => (
                  <a
                    key={src.id || src.index}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group p-2.5 rounded-xl bg-white border border-violet-500/15 hover:border-violet-500/35 transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded">
                          [{src.index}] {src.category}
                        </span>
                        <ExternalLink className="w-3 h-3 text-[#9994a9] group-hover:text-violet-600 transition-colors" />
                      </div>
                      <h4 className="text-xs font-bold text-[#181622] group-hover:text-violet-700 transition-colors line-clamp-1">
                        {src.title}
                      </h4>
                      <p className="text-[11px] text-[#6b667e] line-clamp-2 mt-0.5 leading-snug">
                        {src.snippet || 'Wikipedia encyclopedia documentation'}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Live LLM API Key Tip Banner (shown if no live key has been pasted yet) */}
          {aiData.apiKeyNotice && (
            <div className="p-2.5 rounded-xl bg-violet-50/70 border border-violet-200/60 flex items-center justify-between gap-3 text-xs text-violet-900">
              <div className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                <span className="text-[11px] leading-snug">
                  <strong>AI Mode is Active:</strong> Paste your <code className="bg-violet-100 px-1.5 py-0.5 rounded text-[10px] font-mono text-violet-800">GEMINI_API_KEY</code> in <code className="bg-violet-100 px-1.5 py-0.5 rounded text-[10px] font-mono text-violet-800">.env</code> to activate live Gemini generative responses.
                </span>
              </div>
            </div>
          )}

          {/* Suggested Follow-up Questions Chips */}
          {followUps.length > 0 && (
            <div className="pt-2">
              <span className="text-[11px] font-medium text-[#76718a] block mb-2">
                Explore further with Nexus AI:
              </span>
              <div className="flex flex-wrap gap-2">
                {followUps.map((question, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleAskFollowUp(question)}
                    disabled={isAskingFollowUp}
                    className="inline-flex items-center gap-1.5 text-xs bg-white hover:bg-violet-600 hover:text-white text-[#433f52] px-3 py-1.5 rounded-full border border-violet-500/15 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <HelpCircle className="w-3 h-3 text-violet-500 hover:text-white" />
                    <span>{question}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversational Follow-Up Thread */}
          {conversationThread.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-violet-500/10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-900 block">
                Conversation History:
              </span>
              {conversationThread.map((turn, idx) => (
                <div key={idx} className="space-y-1.5 text-xs">
                  <div className="font-semibold text-violet-900 flex items-center gap-1.5">
                    <span className="text-[#847f98]">Q:</span>
                    <span>{turn.question}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 border border-violet-500/15 text-[#2c293c] leading-relaxed">
                    {turn.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Interactive Follow-Up Input Box */}
          <div className="pt-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskFollowUp();
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={followUpQuestion}
                onChange={(e) => setFollowUpQuestion(e.target.value)}
                placeholder={`Ask Nexus AI a follow-up about "${query}"...`}
                disabled={isAskingFollowUp}
                className="w-full py-2.5 pl-3.5 pr-10 text-xs sm:text-sm rounded-xl bg-white border border-violet-500/20 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 outline-none text-[#1b1928] placeholder-[#8d889e] transition-all shadow-2xs"
              />
              <button
                type="submit"
                disabled={!followUpQuestion.trim() || isAskingFollowUp}
                className="absolute right-2 p-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-40 disabled:hover:bg-violet-600 transition-all cursor-pointer active:scale-90"
              >
                {isAskingFollowUp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

