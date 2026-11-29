import React from 'react';
import { PieChart } from './PieChart';
import { useAdminController } from '../hooks/useAdminController';
import {
  BarChart3,
  Activity,
  Search,
  Database,
  Cpu,
  RefreshCw,
  Trash2,
  Layers,
  Clock,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  FileText,
  ArrowLeft,
  Sliders,
  ExternalLink,
  Flame,
  SearchX,
  History,
  PieChart as PieChartIcon
} from 'lucide-react';

export const AdminDashboard = ({ onBack, onRunSearch }) => {
  const {
    activeTab,
    chartStyle,
    loading,
    refreshing,
    reindexing,
    feedbackMessage,
    overview,
    popularQueries,
    zeroResultQueries,
    recentQueries,
    categories,
    topArticles,
    searchCategoryFilters,
    setActiveTab,
    setChartStyle,
    fetchAllData,
    handleReindex,
    handleClearLogs
  } = useAdminController();

  // Find max search count for relative popularity bars
  const maxSearchCount = popularQueries.length > 0 ? popularQueries[0].searchCount : 1;

  // Chart datasets
  const categoryArticlesChartData = categories.map((c, i) => ({
    label: c.category,
    value: c.docCount,
    color: [
      '#7c3aed', // Computer science (Violet)
      '#2563eb', // Science & math (Blue)
      '#059669', // Economics & Arts (Emerald)
      '#d97706', // History & geography (Amber)
      '#db2777'  // Biology & health (Pink)
    ][i % 5]
  }));

  const categoryWordsChartData = categories.map((c, i) => ({
    label: c.category,
    value: c.totalWords,
    color: [
      '#7c3aed',
      '#2563eb',
      '#059669',
      '#d97706',
      '#db2777'
    ][i % 5]
  }));

  const directHitsCount = Math.max(
    0,
    overview.totalSearches - overview.zeroResultsCount - overview.typoCorrectionsCount
  );

  const searchOutcomesChartData = [
    {
      label: 'Direct Hits',
      value: directHitsCount,
      color: '#059669',
      subtext: 'High-confidence results'
    },
    {
      label: 'Typo Corrected',
      value: overview.typoCorrectionsCount,
      color: '#7c3aed',
      subtext: 'Levenshtein corrections'
    },
    {
      label: 'Zero Hits (Gaps)',
      value: overview.zeroResultsCount,
      color: '#d97706',
      subtext: 'Unsatisfied queries'
    }
  ].filter((item) => item.value > 0);

  const searchCategoryFilterChartData = (searchCategoryFilters || []).map((item, i) => ({
    label: item.category,
    value: item.queryCount,
    color: ['#4f46e5', '#7c3aed', '#2563eb', '#059669', '#d97706', '#db2777'][i % 6]
  }));

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-20 animate-fade-in font-sans text-[#181622]">
      {/* Top Banner Navigation & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-violet-500/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-medium text-[#656077] hover:text-violet-700 bg-white/80 hover:bg-white border border-violet-500/15 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Search Engine</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#181622] flex items-center gap-2">
                Search Engine Manager
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-violet-600/10 text-violet-700 border border-violet-500/20">
                Admin Console
              </span>
            </div>
            <p className="text-xs text-[#706b82] mt-0.5">
              Corpus intelligence, Okapi BM25 engine metrics & user query behavior
            </p>
          </div>
        </div>

        {/* Status Indicators & Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/70 border border-violet-500/15 shadow-xs text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                overview.databaseStatus === 'CONNECTED' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className="text-[#59546b] font-medium">MySQL:</span>
            <span className="font-semibold text-[#181622]">{overview.databaseStatus}</span>
          </div>

          <button
            onClick={() => fetchAllData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4c485c] hover:text-[#181622] bg-white/80 hover:bg-white border border-violet-500/15 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-violet-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleReindex}
            disabled={reindexing}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
          >
            <Cpu className={`w-3.5 h-3.5 ${reindexing ? 'animate-spin' : ''}`} />
            <span>{reindexing ? 'Rebuilding Index...' : 'Re-Index Corpus'}</span>
          </button>
        </div>
      </div>

      {/* Floating feedback alert */}
      {feedbackMessage && (
        <div
          className={`mt-4 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 shadow-xs transition-all ${
            feedbackMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedbackMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{feedbackMessage.text}</span>
        </div>
      )}

      {/* Primary KPI Metric Cards Grid (Hover any stat for a quick explanation) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 mt-6">
        {/* Card 1: Total Searches */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Searches</span>
            <Search className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.totalSearches.toLocaleString()}</div>
            <div className="text-[11px] text-[#807b94] mt-0.5">Queries executed</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Total search queries submitted by users.
          </div>
        </div>

        {/* Card 2: Avg Response Time */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Latency</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.avgLatencyMs} <span className="text-xs font-normal text-[#807b94]">ms</span></div>
            <div className="text-[11px] text-emerald-700 font-medium mt-0.5">Fast BM25</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Average time taken to rank and return results.
          </div>
        </div>

        {/* Card 3: Indexed Documents */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Corpus</span>
            <Database className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.totalDocuments}</div>
            <div className="text-[11px] text-[#807b94] mt-0.5">{(overview.totalCorpusWords / 1000000).toFixed(2)}M words</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Total Wikipedia articles and words indexed.
          </div>
        </div>

        {/* Card 4: Inverted Index Vocabulary */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Vocabulary</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.totalVocabulary.toLocaleString()}</div>
            <div className="text-[11px] text-[#807b94] mt-0.5">Unique stemmed terms</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Unique stemmed words stored in the index.
          </div>
        </div>

        {/* Card 5: Zero Result Queries */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Zero Hits</span>
            <SearchX className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.zeroResultsCount}</div>
            <div className="text-[11px] text-amber-700 font-medium mt-0.5">Content gap queries</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Searches that returned no matching articles.
          </div>
        </div>

        {/* Card 6: Typo Corrections */}
        <div className="group relative p-4 rounded-2xl bg-white/80 hover:bg-white border border-violet-500/15 hover:border-violet-500/35 shadow-xs flex flex-col justify-between transition-all cursor-help">
          <div className="flex items-center justify-between text-[#706b82]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Typos Solved</span>
            <Sparkles className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-bold text-[#181622]">{overview.typoCorrectionsCount}</div>
            <div className="text-[11px] text-purple-700 font-medium mt-0.5">Levenshtein auto-corrected</div>
          </div>
          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-48 px-3 py-2 rounded-xl bg-[#181622] text-white text-[11px] leading-snug shadow-lg text-center">
            Misspelled queries auto-fixed by the engine.
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1.5 p-1 mt-7 rounded-2xl bg-white/60 border border-violet-500/15 w-fit shadow-xs">
        <button
          onClick={() => setActiveTab('traffic')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'traffic'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#625d73] hover:text-[#181622] hover:bg-white/60'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Queries & Traffic</span>
        </button>
        <button
          onClick={() => setActiveTab('charts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'charts'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#625d73] hover:text-[#181622] hover:bg-white/60'
          }`}
        >
          <PieChartIcon className="w-3.5 h-3.5" />
          <span>Pie Charts & Visuals</span>
        </button>
        <button
          onClick={() => setActiveTab('corpus')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'corpus'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#625d73] hover:text-[#181622] hover:bg-white/60'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Corpus & Categories</span>
        </button>
        <button
          onClick={() => setActiveTab('engine')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'engine'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#625d73] hover:text-[#181622] hover:bg-white/60'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>BM25 Engine Architecture</span>
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: QUERIES & SEARCH TRAFFIC ANALYTICS */}
      {/* ============================================================ */}
      {activeTab === 'traffic' && (
        <div className="mt-5 space-y-6">
          {/* Visual Query Pie Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <PieChart
              data={searchOutcomesChartData}
              title="Search Query Outcomes"
              subtitle="Direct hits vs typos corrected & unsatisfied queries"
              size={180}
              donut={chartStyle === 'donut'}
              centerTitle="Searches"
              centerValue={overview.totalSearches}
            />
            <PieChart
              data={searchCategoryFilterChartData}
              title="Traffic by Category Filter"
              subtitle="Volume of user queries across domain filters"
              size={180}
              donut={chartStyle === 'donut'}
              centerTitle="Filtered"
              centerValue={searchCategoryFilters.reduce((a, c) => a + c.queryCount, 0)}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Popular Queries Table (2 Cols) */}
            <div className="lg:col-span-2 p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-violet-500/10">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-500" />
                  <h2 className="text-sm font-bold text-[#181622]">Top Popular Search Queries</h2>
                </div>
                <span className="text-[11px] text-[#78738b]">Ranked by total frequency</span>
              </div>

              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[#78738b] border-b border-violet-500/10 font-semibold">
                      <th className="py-2.5 px-2">Query</th>
                      <th className="py-2.5 px-2 text-center">Frequency</th>
                      <th className="py-2.5 px-2">Popularity</th>
                      <th className="py-2.5 px-2 text-center">Avg Hits</th>
                      <th className="py-2.5 px-2 text-center">Latency</th>
                      <th className="py-2.5 px-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-500/5">
                    {popularQueries.map((item, idx) => (
                      <tr key={idx} className="hover:bg-violet-500/[0.03] transition-colors">
                        <td className="py-2.5 px-2 font-semibold text-[#181622] flex items-center gap-2">
                          <span className="w-5 text-[11px] text-[#908b9e]">{idx + 1}.</span>
                          <span>{item.query}</span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold text-violet-700">
                          {item.searchCount}
                        </td>
                        <td className="py-2.5 px-2 w-32">
                          <div className="w-full bg-violet-100/70 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-violet-600 h-1.5 rounded-full"
                              style={{ width: `${Math.min(100, (item.searchCount / maxSearchCount) * 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-[#59546b]">
                          {item.avgHits}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px] text-[#59546b]">
                          {item.avgLatency}ms
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            onClick={() => onRunSearch && onRunSearch(item.query)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 px-2 py-0.5 rounded-lg transition-all cursor-pointer"
                          >
                            <span>Search</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {popularQueries.length === 0 && (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-xs text-[#807b94]">
                          No queries recorded yet. Perform searches to populate analytics!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Zero-Result Queries (Content Gaps) (1 Col) */}
            <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-violet-500/10">
                <div className="flex items-center gap-2">
                  <SearchX className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-[#181622]">Unsatisfied Queries</h2>
                </div>
                <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md font-medium">0 Hits</span>
              </div>
              <p className="text-[11px] text-[#706b82] mt-2 mb-3">
                Queries returning 0 results. These highlight missing articles and topics your users are searching for.
              </p>

              <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[360px] pr-1">
                {zeroResultQueries.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/15 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#181622]">{item.query}</div>
                      <div className="text-[10px] text-[#807b94] mt-0.5">Last tried: {item.lastAttempted || 'Recently'}</div>
                    </div>
                    <span className="text-xs font-bold text-amber-700 bg-white/80 px-2 py-1 rounded-lg border border-amber-500/20">
                      {item.frequency}x
                    </span>
                  </div>
                ))}
                {zeroResultQueries.length === 0 && (
                  <div className="py-8 text-center text-xs text-[#807b94]">
                    No zero-result queries recorded.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Live Query Stream */}
          <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-500/10">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-violet-600" />
                <h2 className="text-sm font-bold text-[#181622]">Recent Search Audit Trail</h2>
                <span className="text-[10px] bg-violet-600/10 text-violet-700 px-2 py-0.5 rounded-full font-semibold">
                  Last 40 events
                </span>
              </div>

              <button
                onClick={handleClearLogs}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-all cursor-pointer self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[#78738b] border-b border-violet-500/10 font-semibold">
                    <th className="py-2.5 px-2">ID</th>
                    <th className="py-2.5 px-2">Time</th>
                    <th className="py-2.5 px-2">Query</th>
                    <th className="py-2.5 px-2">Category Filter</th>
                    <th className="py-2.5 px-2 text-center">Hits</th>
                    <th className="py-2.5 px-2 text-center">Latency</th>
                    <th className="py-2.5 px-2">Typo Correction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-500/5 font-mono text-[11px]">
                  {recentQueries.map((row) => (
                    <tr key={row.id} className="hover:bg-violet-500/[0.02]">
                      <td className="py-2 px-2 text-[#908b9e]">#{row.id}</td>
                      <td className="py-2 px-2 text-[#706b82] font-sans">
                        {row.createdAt ? row.createdAt.substring(5, 16) : 'Just now'}
                      </td>
                      <td className="py-2 px-2 font-sans font-semibold text-[#181622]">
                        {row.query}
                      </td>
                      <td className="py-2 px-2 font-sans">
                        <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[10px] border border-violet-200/50">
                          {row.categoryFilter || 'all'}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-sans font-semibold">
                        <span className={row.hitsCount === 0 ? 'text-amber-600' : 'text-emerald-700'}>
                          {row.hitsCount}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center text-[#59546b]">
                        {row.tookMs}ms
                      </td>
                      <td className="py-2 px-2 font-sans">
                        {row.didYouMean ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-md">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>{row.didYouMean}</span>
                          </span>
                        ) : (
                          <span className="text-[#a4a0b3]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {recentQueries.length === 0 && (
                    <tr>
                      <td colSpan="7" className="py-6 text-center text-xs text-[#807b94] font-sans">
                        No recent searches logged.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: VISUAL PIE CHARTS & DISTRIBUTIONS */}
      {/* ============================================================ */}
      {activeTab === 'charts' && (
        <div className="mt-5 space-y-6">
          {/* Header Controls for Pie Charts */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
            <div>
              <h2 className="text-sm font-bold text-[#181622] flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-violet-600" />
                <span>Search Engine Visual Analytics & Pie Charts</span>
              </h2>
              <p className="text-[11px] text-[#706b82] mt-0.5">
                Hover over slices or legend items to inspect proportions, counts, and percentages.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-violet-500/5 border border-violet-500/15 rounded-xl shadow-2xs self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartStyle('donut')}
                className={`px-3 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                  chartStyle === 'donut'
                    ? 'bg-violet-600 text-white font-semibold shadow-2xs'
                    : 'text-[#625d73] hover:text-[#181622]'
                }`}
              >
                Donut View
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('pie')}
                className={`px-3 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                  chartStyle === 'pie'
                    ? 'bg-violet-600 text-white font-semibold shadow-2xs'
                    : 'text-[#625d73] hover:text-[#181622]'
                }`}
              >
                Solid Pie View
              </button>
            </div>
          </div>

          {/* 2x2 Grid of 4 Interactive Pie Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Chart 1: Articles by Category */}
            <PieChart
              data={categoryArticlesChartData}
              title="Corpus Composition by Category"
              subtitle="Distribution of 960 total Wikipedia articles across domains"
              size={190}
              donut={chartStyle === 'donut'}
              centerTitle="Articles"
              centerValue={overview.totalDocuments}
              valueSuffix=" docs"
            />

            {/* Chart 2: Word Volume by Category */}
            <PieChart
              data={categoryWordsChartData}
              title="Content Depth (Word Volume)"
              subtitle="Share of 1,634,781 total indexed words"
              size={190}
              donut={chartStyle === 'donut'}
              centerTitle="Words"
              centerValue={`${(overview.totalCorpusWords / 1000000).toFixed(2)}M`}
              formatValue={(v) => `${(v / 1000).toFixed(0)}k`}
              valueSuffix=" words"
            />

            {/* Chart 3: Search Query Outcomes */}
            <PieChart
              data={searchOutcomesChartData}
              title="Search Query Outcomes & Precision"
              subtitle="Direct hits vs typos corrected & unsatisfied queries"
              size={190}
              donut={chartStyle === 'donut'}
              centerTitle="Queries"
              centerValue={overview.totalSearches}
              valueSuffix=" hits"
            />

            {/* Chart 4: Traffic by Category Filter */}
            <PieChart
              data={searchCategoryFilterChartData}
              title="Domain Search Demand"
              subtitle="Volume of user searches with category filters applied"
              size={190}
              donut={chartStyle === 'donut'}
              centerTitle="Searches"
              centerValue={searchCategoryFilters.reduce((a, c) => a + c.queryCount, 0)}
              valueSuffix=" queries"
            />
          </div>

          {/* Manager Takeaway Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/15">
              <div className="text-xs font-bold text-violet-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-600" />
                <span>Corpus Domain Balance</span>
              </div>
              <p className="text-[11px] text-[#5c576e] mt-1 leading-relaxed">
                Computer Science leads at 26%, while Science, Economics, History, and Biology represent 15%–21% each, maintaining strong multi-domain coverage.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
              <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Typo Correction Efficiency</span>
              </div>
              <p className="text-[11px] text-[#5c576e] mt-1 leading-relaxed">
                Levenshtein fuzzy matching corrects ~10% of misspelled user queries on the fly, preventing false zero-result states.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
              <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Actionable Content Gaps</span>
              </div>
              <p className="text-[11px] text-[#5c576e] mt-1 leading-relaxed">
                Zero-hit searches (e.g. web3, perseverance rover) flag topic gaps to add to the Wikipedia scraping ingestion pipeline.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: CORPUS & CATEGORY INTELLIGENCE */}
      {/* ============================================================ */}
      {activeTab === 'corpus' && (
        <div className="mt-5 space-y-6">
          {/* Dual Category Pie Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <PieChart
              data={categoryArticlesChartData}
              title="Corpus Composition by Category"
              subtitle="Share of 960 total Wikipedia articles"
              size={180}
              donut={chartStyle === 'donut'}
              centerTitle="Articles"
              centerValue={overview.totalDocuments}
              valueSuffix=" docs"
            />
            <PieChart
              data={categoryWordsChartData}
              title="Content Depth (Word Volume)"
              subtitle="Share of 1,634,781 total indexed words"
              size={180}
              donut={chartStyle === 'donut'}
              centerTitle="Words"
              centerValue={`${(overview.totalCorpusWords / 1000000).toFixed(2)}M`}
              formatValue={(v) => `${(v / 1000).toFixed(0)}k`}
              valueSuffix=" words"
            />
          </div>

          {/* Category Distribution Grid */}
          <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-violet-500/10">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-violet-600" />
                <h2 className="text-sm font-bold text-[#181622]">Corpus Distribution Across Categories</h2>
              </div>
              <span className="text-[11px] text-[#706b82] font-medium">960 Articles total</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              {categories.map((cat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white/90 border border-violet-500/10 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#181622] truncate" title={cat.category}>
                        {cat.category}
                      </h3>
                      <span className="text-xs font-bold text-violet-700 shrink-0">
                        {cat.docCount} articles
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] text-[#706b82] mb-1">
                        <span>Corpus Share</span>
                        <span className="font-semibold text-[#181622]">{cat.percentage}%</span>
                      </div>
                      <div className="w-full bg-violet-100/70 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-violet-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${cat.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-violet-500/10 text-[10px] text-[#706b82]">
                    <div>
                      <div className="text-[#908b9e]">Total Words</div>
                      <div className="font-semibold text-[#181622]">{cat.totalWords.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-[#908b9e]">Avg Length</div>
                      <div className="font-semibold text-[#181622]">{cat.avgWords} words</div>
                    </div>
                    <div>
                      <div className="text-[#908b9e]">Max Length</div>
                      <div className="font-semibold text-[#181622]">{cat.maxWords} words</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top 10 Longest / Richest Articles */}
          <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-violet-500/10">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-600" />
                <h2 className="text-sm font-bold text-[#181622]">Corpus Depth: Top 10 Comprehensive Articles</h2>
              </div>
              <span className="text-[11px] text-[#706b82]">Ranked by total word count</span>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[#78738b] border-b border-violet-500/10 font-semibold">
                    <th className="py-2.5 px-2">Rank</th>
                    <th className="py-2.5 px-2">Article Title</th>
                    <th className="py-2.5 px-2">Category</th>
                    <th className="py-2.5 px-2 text-right">Word Count</th>
                    <th className="py-2.5 px-2 text-right">External Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-500/5">
                  {topArticles.map((art, idx) => (
                    <tr key={art.id} className="hover:bg-violet-500/[0.02]">
                      <td className="py-2.5 px-2 text-[#908b9e] font-mono text-[11px]">#{idx + 1}</td>
                      <td className="py-2.5 px-2 font-semibold text-[#181622]">{art.title}</td>
                      <td className="py-2.5 px-2">
                        <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[10px] border border-violet-200/50">
                          {art.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-violet-700 font-mono text-[11px]">
                        {art.wordCount.toLocaleString()} words
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700 hover:text-violet-900 hover:underline"
                        >
                          <span>Wikipedia</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: BM25 ENGINE ARCHITECTURE & CONFIGURATION */}
      {/* ============================================================ */}
      {activeTab === 'engine' && (
        <div className="mt-5 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* BM25 Scoring Parameters */}
            <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-violet-500/10">
                <Sliders className="w-4 h-4 text-violet-600" />
                <h2 className="text-sm font-bold text-[#181622]">Okapi BM25F Multi-Field Weights</h2>
              </div>

              <p className="text-xs text-[#706b82] mt-3 mb-4 leading-relaxed">
                The ranking algorithm applies field-weighted Term Frequency saturation with document length normalization.
              </p>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                  <div>
                    <span className="text-xs font-semibold text-[#181622]">Title Field Weight</span>
                    <div className="text-[10px] text-[#807b94]">High priority relevance boost</div>
                  </div>
                  <span className="text-sm font-bold font-mono text-violet-700">3.5 ×</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                  <div>
                    <span className="text-xs font-semibold text-[#181622]">Category Field Weight</span>
                    <div className="text-[10px] text-[#807b94]">Domain topical alignment</div>
                  </div>
                  <span className="text-sm font-bold font-mono text-violet-700">1.5 ×</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-violet-500/5 border border-violet-500/10">
                  <div>
                    <span className="text-xs font-semibold text-[#181622]">Body Text Field Weight</span>
                    <div className="text-[10px] text-[#807b94]">Full content passage score</div>
                  </div>
                  <span className="text-sm font-bold font-mono text-violet-700">1.0 ×</span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-white border border-violet-500/10">
                    <div className="text-[10px] text-[#807b94] font-medium uppercase">K1 Saturation</div>
                    <div className="text-base font-bold font-mono text-[#181622] mt-0.5">1.2</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-violet-500/10">
                    <div className="text-[10px] text-[#807b94] font-medium uppercase">B Length Penalty</div>
                    <div className="text-base font-bold font-mono text-[#181622] mt-0.5">0.75</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tokenization & Pipeline Details */}
            <div className="p-5 rounded-2xl bg-white/80 border border-violet-500/15 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-violet-500/10">
                  <Cpu className="w-4 h-4 text-violet-600" />
                  <h2 className="text-sm font-bold text-[#181622]">Linguistic Preprocessing & Stemming</h2>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-[#181622] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Porter Stemming Algorithm</span>
                    </div>
                    <p className="text-[11px] text-[#706b82] mt-1 leading-relaxed">
                      Reduces inflected and derived words to their word root (e.g., <em>"operating"</em>, <em>"operations"</em>, <em>"operational"</em> → <strong>"oper"</strong>).
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#181622] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Preserved Technical Tokens</span>
                    </div>
                    <p className="text-[11px] text-[#706b82] mt-1 mb-2 leading-relaxed">
                      Tokens with symbols protected against punctuation removal:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {['c++', 'c#', '.net', 'tcp/ip', 'wi-fi', 'node.js'].map((token) => (
                        <span
                          key={token}
                          className="px-2 py-0.5 font-mono text-[11px] rounded bg-violet-50 text-violet-800 border border-violet-200"
                        >
                          {token}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#181622] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Levenshtein Typo Tolerance</span>
                    </div>
                    <p className="text-[11px] text-[#706b82] mt-1 leading-relaxed">
                      Computes dynamic edit distances against the 94,927-term vocabulary to detect query misspellings and surface "Did You Mean?" hints.
                    </p>
                  </div>
                </div>
              </div>

              {/* Maintenance action */}
              <div className="mt-6 pt-4 border-t border-violet-500/10 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#181622]">Live Index Maintenance</div>
                  <div className="text-[10px] text-[#807b94]">Synchronize memory index with MySQL</div>
                </div>
                <button
                  onClick={handleReindex}
                  disabled={reindexing}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${reindexing ? 'animate-spin' : ''}`} />
                  <span>{reindexing ? 'Rebuilding...' : 'Re-Index'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
