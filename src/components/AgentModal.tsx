import React, { useState } from 'react';
import { MessageSquare, Send, ShieldAlert, UserCheck, X } from 'lucide-react';
import { questionAgentApi } from '../services/geminiClient';
import type { AgentEvaluation, AgentPersona, AppSettings, PitchInput } from '../types/boardroom';

interface AgentModalProps {
  agent: AgentPersona;
  evaluation?: AgentEvaluation;
  pitch?: PitchInput | null;
  settings: AppSettings;
  onClose: () => void;
}

export const AgentModal: React.FC<AgentModalProps> = ({
  agent,
  evaluation,
  pitch,
  settings,
  onClose,
}) => {
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'agent'; text: string }>>([]);
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !pitch || !evaluation) return;
    const q = question.trim();
    setQuestion('');
    setChatError(null);
    const nextHistory = [...chatHistory, { role: 'user' as const, text: q }];
    setChatHistory(nextHistory);
    setAsking(true);

    try {
      if (settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 250));
        setChatHistory([
          ...nextHistory,
          {
            role: 'agent',
            text: `[Demonstration Reply — ${agent.name}, ${agent.title}] Regarding "${q}": From my ${agent.specialisation} methodology, the decisive factor for "${pitch.name}" is resolving "${evaluation.keyConcerns[0] || 'unverified unit assumptions'}" before scaling.`,
          },
        ]);
      } else {
        const res = await questionAgentApi({
          pitch,
          agent,
          evaluation,
          history: chatHistory,
          question: q,
          model: settings.geminiModel,
        });
        setChatHistory([...nextHistory, { role: 'agent', text: res.reply }]);
      }
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach agent.');
    } finally {
      setAsking(false);
    }
  };

  const activeVote = evaluation?.revisedVote || evaluation?.vote;
  const activeScore = evaluation?.revisedScore ?? evaluation?.overallScore;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${agent.name} Profile and Assessment`}
    >
      <div className="bg-[#101012] border border-[#D4AF37]/35 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#19191D] border border-[#D4AF37]/60 flex items-center justify-center font-serif-luxury text-lg font-semibold text-[#F1DCA7] shrink-0">
              {agent.initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-mono-tabular text-[#C6A66B]">
                {agent.id} · {agent.department}
              </div>
              <h3 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8] truncate">
                {agent.name}
              </h3>
              <p className="text-xs text-[#929296]">{agent.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#929296] hover:text-[#F5F1E8] hover:bg-[#19191D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {(agent.isSimulatedCustomer || agent.isSimulatedLegal) && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#19191D] border border-[#D4AF37]/20 text-xs text-[#C6A66B]">
              {agent.isSimulatedCustomer ? (
                <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>
                {agent.isSimulatedCustomer
                  ? 'Simulated Customer Persona: Perspectives reflect AI role-play modelling, not primary empirical market research.'
                  : 'Simulated Legal & Ethics Reviewer: Risk flags are analytical prompts for qualified legal counsel, not formal legal advice.'}
              </span>
            </div>
          )}

          {/* Persona Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
              <div className="text-[#C6A66B] font-medium mb-1">Specialisation &amp; Personality</div>
              <p className="text-[#F5F1E8] leading-relaxed">{agent.specialisation}</p>
              <p className="text-[#929296] mt-1.5">Personality: {agent.personality}</p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
              <div className="text-[#C6A66B] font-medium mb-1">
                Methodology · Risk Tolerance: {agent.riskTolerance}
              </div>
              <p className="text-[#F5F1E8] leading-relaxed">{agent.methodology}</p>
              <p className="text-[#929296] mt-1.5">
                Criteria: {agent.evaluationCriteria.join(' · ')}
              </p>
            </div>
          </div>

          {evaluation ? (
            <div className="space-y-5">
              {/* Score & Vote Summary */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#19191D]/70 border border-[#D4AF37]/25">
                <div>
                  <div className="text-xs text-[#929296]">Boardroom Decision</div>
                  <div className="flex items-center gap-3 mt-1">
                    <span
                      className={`text-lg font-semibold ${
                        activeVote === 'APPROVE'
                          ? 'text-[#39B980]'
                          : activeVote === 'REVISE'
                            ? 'text-[#D9A441]'
                            : 'text-[#C85A60]'
                      }`}
                    >
                      {activeVote}
                    </span>
                    {evaluation.revisedVote && evaluation.revisedVote !== evaluation.vote && (
                      <span className="text-xs text-[#929296]">
                        (Originally {evaluation.vote} · {evaluation.overallScore}/100)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-xs text-[#929296]">Overall Score</div>
                    <div className="font-serif-luxury text-3xl font-semibold text-[#F1DCA7] tabular-nums">
                      {activeScore}/100
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#929296]">Confidence</div>
                    <div className="font-mono-tabular text-lg text-[#F5F1E8] tabular-nums">
                      {evaluation.confidence}%
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-medium text-[#C6A66B] mb-1.5">Vote Rationale</h4>
                <p className="text-sm text-[#F5F1E8] leading-relaxed">{evaluation.voteReason}</p>
              </div>

              {/* 10 Dimension Scores */}
              <div>
                <h4 className="text-xs font-medium text-[#C6A66B] mb-2.5">
                  Multi-Dimensional Scoring
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {Object.entries(evaluation.dimensionScores).map(([key, val]) => (
                    <div
                      key={key}
                      className="p-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15 text-xs"
                    >
                      <div className="text-[11px] text-[#929296] capitalize truncate">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </div>
                      <div className="font-mono-tabular text-sm font-semibold text-[#F1DCA7] mt-0.5">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Qualitative Findings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-3">
                  <div>
                    <div className="text-[#39B980] font-medium mb-1">Primary Strengths</div>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {evaluation.primaryStrengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#D9A441] font-medium mb-1">Recommended Improvements</div>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {evaluation.recommendedImprovements.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#C6A66B] font-medium mb-1">Questions for Founder</div>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {evaluation.questionsForFounder.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="text-[#C85A60] font-medium mb-1">Primary Weaknesses &amp; Concerns</div>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {[...evaluation.primaryWeaknesses, ...evaluation.keyConcerns].map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#929296] font-medium mb-1">Missing Information &amp; Assumptions</div>
                    <ul className="list-disc list-inside text-[#929296] space-y-1">
                      {[...evaluation.missingInformation, ...evaluation.assumptions].map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#929296] font-medium mb-1">Uncertainty Note</div>
                    <p className="text-[#929296]">{evaluation.uncertainty}</p>
                  </div>
                </div>
              </div>

              {/* Question This Agent Interactive Section */}
              {pitch && (
                <div className="pt-4 border-t border-[#D4AF37]/20 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#F1DCA7]">
                    <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                    <span>Question This Agent</span>
                  </div>
                  <p className="text-xs text-[#929296]">
                    Challenge {agent.name}&apos;s assumptions, probe a score, or clarify context from your pitch.
                  </p>

                  {chatHistory.length > 0 && (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                      {chatHistory.map((m, idx) => (
                        <div
                          key={idx}
                          className={`text-xs leading-relaxed p-2.5 rounded-lg ${
                            m.role === 'user'
                              ? 'bg-[#D4AF37]/12 text-[#F1DCA7] ml-8'
                              : 'bg-[#19191D] text-[#F5F1E8] mr-8'
                          }`}
                        >
                          <div className="text-[10px] uppercase tracking-wider text-[#929296] mb-1">
                            {m.role === 'user' ? 'Founder' : agent.name}
                          </div>
                          {m.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {chatError && <p className="text-xs text-[#C85A60]">{chatError}</p>}

                  <form onSubmit={handleAsk} className="flex gap-2">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder={`Ask ${agent.name} a follow-up question...`}
                      className="flex-1 px-3.5 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-xs text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="submit"
                      disabled={asking || !question.trim()}
                      className="gold-metallic-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{asking ? 'Asking...' : 'Ask'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#080809] border border-[#D4AF37]/15 text-xs text-[#929296]">
              <div className="text-[#F5F1E8] font-medium mb-1">Assessment Instructions</div>
              {agent.instructions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
