import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  GitCompare,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import { downloadSessionJson } from '../services/reportExport';
import type { EvaluationCategory, EvaluationSession, PitchInput } from '../types/boardroom';

interface PitchHistoryProps {
  history: EvaluationSession[];
  onReopen: (session: EvaluationSession) => void;
  onDuplicate: (pitch: PitchInput) => void;
  onDelete: (sessionId: string) => void;
  onClearAll: () => void;
}

export const PitchHistory: React.FC<PitchHistoryProps> = ({
  history,
  onReopen,
  onDuplicate,
  onDelete,
  onClearAll,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EvaluationCategory | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'score'>('date');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const categories = useMemo(
    () => Array.from(new Set(history.map((h) => h.pitch.category))),
    [history],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...history]
      .filter((s) => {
        if (categoryFilter !== 'ALL' && s.pitch.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          s.pitch.name.toLowerCase().includes(q) ||
          s.pitch.description.toLowerCase().includes(q) ||
          s.pitch.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'score') {
          return b.votingMetrics.averageScore - a.votingMetrics.averageScore;
        }
        return new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime();
      });
  }, [history, search, categoryFilter, sortBy]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedSessions = compareIds
    .map((id) => history.find((s) => s.id === id))
    .filter((s): s is EvaluationSession => Boolean(s));

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Institutional Dossier Archive
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Pitch History
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            All historical boardroom evaluations are persisted locally in this browser&apos;s storage
            (nothing is uploaded to public repositories).
          </p>
        </div>

        {history.length > 0 && (
          <div className="shrink-0">
            {confirmClear ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#C85A60]">Clear all {history.length} records?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 rounded bg-[#C85A60] text-white font-semibold"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded border border-[#D4AF37]/25 text-[#929296]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-4 py-2 rounded-lg border border-[#C85A60]/40 text-xs text-[#C85A60] hover:bg-[#C85A60]/10"
              >
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#929296] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved pitches by name or description..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#101012] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as EvaluationCategory | 'ALL')}
          className="px-3.5 py-2.5 rounded-lg bg-[#101012] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'date' | 'score')}
          className="px-3.5 py-2.5 rounded-lg bg-[#101012] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
        >
          <option value="date">Sort by Most Recent</option>
          <option value="score">Sort by Highest Score</option>
        </select>
      </div>

      {/* Side-by-Side Comparison Panel when 2 selected */}
      {comparedSessions.length === 2 && (
        <div className="bg-[#101012] border border-[#D4AF37]/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F1DCA7]">
              <GitCompare className="w-4 h-4 text-[#D4AF37]" />
              <span>Comparing Two Historical Evaluations</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-[#929296] hover:text-[#F5F1E8]"
            >
              Close Comparison
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {comparedSessions.map((s) => (
              <div key={s.id} className="p-4 rounded-lg bg-[#080809] border border-[#D4AF37]/20 space-y-1.5">
                <div className="font-serif-luxury text-xl font-semibold text-[#F5F1E8]">
                  {s.pitch.name}
                </div>
                <div className="font-mono-tabular text-[#D4AF37]">
                  Score: {s.votingMetrics.averageScore}/100 · Approval: {s.votingMetrics.approvalPercentage}%
                </div>
                <div className="text-[#929296]">Verdict: {s.votingMetrics.verdictBand}</div>
                <p className="text-[#F5F1E8]/90 line-clamp-3">{s.pitch.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-[#101012] border border-[#D4AF37]/20 rounded-xl space-y-2">
          <History className="w-8 h-8 text-[#C6A66B]/60 mx-auto" />
          <div className="text-base font-medium text-[#F5F1E8]">No Pitch Records Found</div>
          <p className="text-xs text-[#929296]">
            Completed boardroom sessions appear here automatically for reopening, comparison, or export.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const isComparing = compareIds.includes(s.id);
            return (
              <div
                key={s.id}
                className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8] truncate">
                      {s.pitch.name}
                    </h3>
                    <span className="text-xs text-[#C6A66B]">
                      · {s.pitch.category} · {s.mode.toUpperCase()}
                      {s.executionKind === 'demonstration' ? ' · Sample' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[#929296] line-clamp-2 max-w-2xl">
                    {s.pitch.description}
                  </p>
                  <div className="text-[11px] font-mono-tabular text-[#929296] pt-1">
                    {new Date(s.startedAt).toLocaleString()} · {s.votingMetrics.receivedVotes}/
                    {s.votingMetrics.expectedVotes} votes · {s.votingMetrics.verdictBand}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="mr-3 text-right font-mono-tabular">
                    <div className="text-lg font-semibold text-[#F1DCA7]">
                      {s.votingMetrics.averageScore}/100
                    </div>
                    <div className="text-[11px] text-[#39B980]">
                      {s.votingMetrics.approvalPercentage}% approval
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReopen(s)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/25"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Reopen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicate(s.pitch)}
                    title="Duplicate & edit pitch"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37]/25 text-xs text-[#F5F1E8] hover:border-[#D4AF37]/50"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCompare(s.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs ${
                      isComparing
                        ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37] font-semibold'
                        : 'border-[#D4AF37]/25 text-[#929296] hover:text-[#F5F1E8]'
                    }`}
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>{isComparing ? 'Selected' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadSessionJson(s)}
                    title="Export JSON"
                    className="p-1.5 rounded-lg border border-[#D4AF37]/25 text-[#C6A66B] hover:text-[#F1DCA7]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  {confirmDeleteId === s.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(s.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1 rounded bg-[#C85A60] text-[11px] text-white font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded text-[11px] text-[#929296]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(s.id)}
                      title="Delete record"
                      className="p-1.5 rounded-lg border border-[#C85A60]/30 text-[#C85A60] hover:bg-[#C85A60]/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
