import React, { useState } from 'react';
import { AlertCircle, Flame, Gavel, Send } from 'lucide-react';
import { SHARK_INVESTORS } from '../data/agents';
import { DEMO_PITCHES } from '../data/demoPitches';
import { runSharkTankApi } from '../services/geminiClient';
import type { AppSettings, PitchInput, SharkDecision } from '../types/boardroom';

interface SharkTankProps {
  activePitch: PitchInput | null;
  settings: AppSettings;
}

interface SharkMessage {
  id: string;
  speaker: string;
  role: string;
  text: string;
  isFounder?: boolean;
}

export const SharkTank: React.FC<SharkTankProps> = ({ activePitch, settings }) => {
  const [pitch, setPitch] = useState<PitchInput>(() => activePitch || DEMO_PITCHES[0]);
  const [transcript, setTranscript] = useState<SharkMessage[]>([]);
  const [decisions, setDecisions] = useState<SharkDecision[] | null>(null);
  const [founderReply, setFounderReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenSession = async () => {
    setError(null);
    setDecisions(null);
    setLoading(true);
    try {
      if (settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 300));
        setTranscript([
          {
            id: 'st-1',
            speaker: 'Victoria Vance',
            role: 'Managing Partner, Obsidian Ventures',
            text: `[Demo Simulation] Walk me through your defensibility for "${pitch.name}". If an incumbent copies your core workflow in 6 months, what locks customers in?`,
          },
          {
            id: 'st-2',
            speaker: 'Henrik Lindqvist',
            role: 'Principal, Nordic Capital Partners',
            text: `[Demo Simulation] On your budget (${pitch.budget || 'not yet stated'}) and model (${pitch.revenueModel || 'unspecified'}), what is your gross margin after delivery and support costs?`,
          },
          {
            id: 'st-3',
            speaker: 'Desmond Carter',
            role: '3x Exited Founder & Syndicate Lead',
            text: `[Demo Simulation] Who are your very first 50 paying users in ${pitch.region || 'your launch market'}, and how cheaply can you reach them?`,
          },
        ]);
      } else {
        const res = await runSharkTankApi({
          pitch,
          investors: SHARK_INVESTORS,
          transcript: [],
          action: 'open',
          currency: settings.currency,
          model: settings.geminiModel,
        });
        setTranscript(
          (res.messages || []).map((m, idx) => ({
            id: `st-open-${idx}-${Date.now()}`,
            speaker: m.speaker,
            role: m.title,
            text: m.text,
          })),
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start AI Shark Tank session.');
    } finally {
      setLoading(false);
    }
  };

  const handleFounderResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!founderReply.trim()) return;
    const msgText = founderReply.trim();
    setFounderReply('');
    setError(null);

    const nextTranscript: SharkMessage[] = [
      ...transcript,
      {
        id: `st-founder-${Date.now()}`,
        speaker: 'Founder (You)',
        role: 'Pitching Entrepreneur',
        text: msgText,
        isFounder: true,
      },
    ];
    setTranscript(nextTranscript);
    setLoading(true);

    try {
      if (settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 280));
        setTranscript([
          ...nextTranscript,
          {
            id: `st-reply-1-${Date.now()}`,
            speaker: 'Dr. Amara Okafor',
            role: 'Founder, Ubuntu & Frontier Impact Fund',
            text: `[Demo Simulation] Appreciated that clarity. Before I consider simulated terms, how do you validate retention beyond the initial novelty window?`,
          },
          {
            id: `st-reply-2-${Date.now()}`,
            speaker: 'Soren Kael',
            role: 'General Partner, Frontier Moonshots',
            text: `[Demo Simulation] Your ambition is compelling — show me the milestone that unlocks 10x distribution leverage.`,
          },
        ]);
      } else {
        const res = await runSharkTankApi({
          pitch,
          investors: SHARK_INVESTORS,
          transcript: nextTranscript.map((m) => ({
            speaker: m.speaker,
            role: m.role,
            text: m.text,
          })),
          founderMessage: msgText,
          action: 'respond',
          currency: settings.currency,
          model: settings.geminiModel,
        });
        setTranscript([
          ...nextTranscript,
          ...(res.messages || []).map((m, idx) => ({
            id: `st-resp-${idx}-${Date.now()}`,
            speaker: m.speaker,
            role: m.title,
            text: m.text,
          })),
        ]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send founder response.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestVerdicts = async () => {
    setError(null);
    setLoading(true);
    try {
      if (settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 300));
        setDecisions([
          {
            investorId: 'SHARK-01',
            name: 'Victoria Vance',
            decision: 'Interested with conditions',
            rationale: 'Strong core problem, conditional on proving repeatable organic customer acquisition.',
            conditions: 'Demonstrate 25% month-2 cohort retention across 100 active users.',
            simulatedValuation: `${settings.currency} 4,000,000 (Simulated)`,
            simulatedInvestment: `${settings.currency} 400,000 (Simulated)`,
            simulatedEquityPercent: '10%',
          },
          {
            investorId: 'SHARK-02',
            name: 'Henrik Lindqvist',
            decision: 'Not interested',
            rationale: 'Gross margin and payback periods remain unverified at current stage.',
          },
          {
            investorId: 'SHARK-03',
            name: 'Dr. Amara Okafor',
            decision: 'Interested',
            rationale: 'High alignment between underserved market access and commercial scalability.',
            simulatedValuation: `${settings.currency} 3,500,000 (Simulated)`,
            simulatedInvestment: `${settings.currency} 350,000 (Simulated)`,
            simulatedEquityPercent: '10%',
          },
          {
            investorId: 'SHARK-04',
            name: 'Desmond Carter',
            decision: 'Interested with conditions',
            rationale: 'Compelling wedge if distribution partnerships close within 60 days.',
            conditions: 'Secure 2 signed distribution LOIs before closing.',
          },
          {
            investorId: 'SHARK-05',
            name: 'Soren Kael',
            decision: 'Not interested',
            rationale: 'Seeking higher technical moat before committing frontier capital.',
          },
        ]);
      } else {
        const res = await runSharkTankApi({
          pitch,
          investors: SHARK_INVESTORS,
          transcript: transcript.map((m) => ({
            speaker: m.speaker,
            role: m.role,
            text: m.text,
          })),
          action: 'verdict',
          currency: settings.currency,
          model: settings.geminiModel,
        });
        if (res.messages?.length) {
          setTranscript((prev) => [
            ...prev,
            ...res.messages.map((m, idx) => ({
              id: `st-final-${idx}-${Date.now()}`,
              speaker: m.speaker,
              role: m.title,
              text: m.text,
            })),
          ]);
        }
        setDecisions(res.decisions || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate Shark Tank decisions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Educational Investor Simulation · 5 Selected Partners
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            AI Shark Tank
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Defend your business model, unit economics, and scalability under direct questioning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activePitch && pitch.id !== activePitch.id && (
            <button
              type="button"
              onClick={() => {
                setPitch(activePitch);
                setTranscript([]);
                setDecisions(null);
              }}
              className="px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 text-xs text-[#F1DCA7]"
            >
              Load Active Pitch ({activePitch.name})
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenSession}
            disabled={loading}
            className="gold-metallic-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-50"
          >
            <Flame className="w-4 h-4" />
            <span>{transcript.length > 0 ? 'Restart Pitch Session' : 'Enter the Shark Tank'}</span>
          </button>
        </div>
      </div>

      {/* Educational Disclaimer */}
      <div className="p-3.5 rounded-xl bg-[#101012] border border-[#D4AF37]/25 text-xs text-[#C6A66B]">
        Educational Simulation Notice: All investor reactions, valuations, and equity offers inside
        AI Shark Tank are hypothetical educational simulations with no real money, securities
        solicitation, or investment commitment.
      </div>

      {/* 5 Investor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
        {SHARK_INVESTORS.map((inv) => (
          <div
            key={inv.id}
            className="p-4 rounded-xl bg-[#101012] border border-[#D4AF37]/20 flex flex-col justify-between space-y-2"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-full bg-[#19191D] border border-[#D4AF37]/60 flex items-center justify-center font-serif-luxury text-sm font-semibold text-[#F1DCA7] shrink-0">
                  {inv.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#F5F1E8] truncate">{inv.name}</div>
                  <div className="text-[11px] text-[#C6A66B] truncate">{inv.title}</div>
                </div>
              </div>
              <p className="text-xs text-[#929296] leading-relaxed">{inv.thesis}</p>
            </div>
            <div className="pt-2 border-t border-[#D4AF37]/12 text-[11px] text-[#F1DCA7]/80">
              {inv.ticketRange}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          <AlertCircle className="w-4 h-4 text-[#C85A60] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Pitch Selector & Q&A Arena */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
                Pitching: {pitch.name}
              </h2>
              <p className="text-xs text-[#929296]">
                {pitch.category} · {pitch.revenueModel || 'Revenue model not specified'}
              </p>
            </div>
            {transcript.length > 0 && (
              <button
                type="button"
                onClick={handleRequestVerdicts}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D4AF37]/45 text-xs font-semibold text-[#F1DCA7] hover:bg-[#D4AF37]/10 disabled:opacity-40"
              >
                <Gavel className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Request Final Investor Decisions</span>
              </button>
            )}
          </div>

          {transcript.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#929296] border border-dashed border-[#D4AF37]/20 rounded-lg">
              Click &ldquo;Enter the Shark Tank&rdquo; to face opening interrogation from all five investors.
            </div>
          ) : (
            <div className="space-y-3 max-h-[440px] overflow-y-auto pr-2">
              {transcript.map((m) => (
                <div
                  key={m.id}
                  className={`p-4 rounded-xl border ${
                    m.isFounder
                      ? 'bg-[#D4AF37]/10 border-[#D4AF37]/45 ml-6'
                      : 'bg-[#080809] border-[#D4AF37]/18 mr-6'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#F1DCA7] mb-1">
                    {m.speaker} <span className="font-normal text-[#929296]">· {m.role}</span>
                  </div>
                  <p className="text-sm text-[#F5F1E8] leading-relaxed">{m.text}</p>
                </div>
              ))}
            </div>
          )}

          {transcript.length > 0 && (
            <form onSubmit={handleFounderResponse} className="flex gap-2 pt-3 border-t border-[#D4AF37]/15">
              <input
                type="text"
                value={founderReply}
                onChange={(e) => setFounderReply(e.target.value)}
                placeholder="Answer the investors' questions with numbers, traction, or strategy..."
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={loading || !founderReply.trim()}
                className="gold-metallic-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{loading ? 'Sending...' : 'Reply'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Simulated Investor Decisions */}
        <div className="xl:col-span-4 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-4">
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
            Simulated Term Decisions
          </h2>
          {!decisions ? (
            <p className="text-xs text-[#929296] leading-relaxed">
              Answer one or more rounds of questions, then click &ldquo;Request Final Investor
              Decisions&rdquo; to see each investor&apos;s hypothetical verdict.
            </p>
          ) : (
            <div className="space-y-3">
              {decisions.map((d) => {
                const isYes = d.decision === 'Interested';
                const isCond = d.decision === 'Interested with conditions';
                return (
                  <div
                    key={d.investorId}
                    className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/20 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F5F1E8]">{d.name}</span>
                      <span
                        className={`font-medium ${
                          isYes ? 'text-[#39B980]' : isCond ? 'text-[#D9A441]' : 'text-[#C85A60]'
                        }`}
                      >
                        {d.decision}
                      </span>
                    </div>
                    <p className="text-[#929296] leading-relaxed">{d.rationale}</p>
                    {d.conditions && (
                      <p className="text-[#F1DCA7]">Condition: {d.conditions}</p>
                    )}
                    {d.simulatedInvestment && (
                      <div className="pt-1.5 border-t border-[#D4AF37]/15 font-mono-tabular text-[#39B980]">
                        Educational Sim Offer: {d.simulatedInvestment} for{' '}
                        {d.simulatedEquityPercent || 'equity'} ({d.simulatedValuation || 'val'})
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
