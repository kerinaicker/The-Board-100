import React, { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import {
  copyExecutiveSummary,
  downloadSessionJson,
  downloadVotingCsv,
} from '../services/reportExport';
import type { AppSettings, EvaluationSession, NavSection } from '../types/boardroom';
import { Board100Logo } from './Logo';

interface ExecutiveReportProps {
  session: EvaluationSession | null;
  settings: AppSettings;
  onNavigate: (section: NavSection) => void;
}

export const ExecutiveReport: React.FC<ExecutiveReportProps> = ({
  session,
  settings,
  onNavigate,
}) => {
  const [copied, setCopied] = useState(false);

  if (!session || session.votingMetrics.receivedVotes === 0) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-5">
        <FileText className="w-10 h-10 text-[#D4AF37] mx-auto" />
        <h1 className="font-serif-luxury text-4xl font-semibold text-[#F5F1E8]">
          Executive Reports
        </h1>
        <p className="text-sm text-[#929296] max-w-lg mx-auto">
          Complete a boardroom evaluation or reopen a stored evaluation from Pitch History to
          generate a comprehensive 21-section printable executive dossier.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="gold-metallic-btn px-6 py-3 rounded-lg text-sm font-semibold"
        >
          Launch New Pitch
        </button>
      </div>
    );
  }

  const m = session.votingMetrics;
  const a = session.aurelius;
  const evals = Object.values(session.evaluations);
  const customerEvals = evals.filter((e) => e.department === 'Customer Intelligence');
  const allRecommended = Array.from(
    new Set(evals.flatMap((e) => e.recommendedImprovements)),
  ).slice(0, 8);

  const handleCopy = async () => {
    const ok = await copyExecutiveSummary(session);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrintOrPdf = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Export Toolbar (Hidden when printing) */}
      <div className="no-print pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-1">
            Executive Boardroom Dossier
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            {session.pitch.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintOrPdf}
            className="gold-metallic-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF / Print</span>
          </button>
          <button
            type="button"
            onClick={() => downloadSessionJson(session)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/10"
          >
            <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={() => downloadVotingCsv(session)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/10"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Voting CSV</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/10"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#39B980]" /> : <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
        </div>
      </div>

      {/* Printable 21-Section Report Container */}
      <article className="print-report bg-[#101012] border border-[#D4AF37]/25 rounded-xl p-6 sm:p-10 space-y-8 text-sm leading-relaxed">
        {/* Report Masthead */}
        <header className="pb-6 border-b border-[#D4AF37]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Board100Logo size={54} />
            <div>
              <div className="text-xs tracking-[0.18em] uppercase text-[#C6A66B]">
                Kerissa Naicker&apos;s THE BOARD 100 — Collective Intelligence AI Boardroom
              </div>
              <h2 className="font-serif-luxury text-3xl font-semibold text-[#F5F1E8]">
                Executive Boardroom Report: {session.pitch.name}
              </h2>
              <div className="text-xs text-[#929296] mt-0.5">
                Category: {session.pitch.category} · Generated:{' '}
                {new Date(session.completedAt || session.startedAt).toLocaleString()} ·{' '}
                {session.executionKind === 'demonstration'
                  ? 'DEMONSTRATION SAMPLE DATA'
                  : `LIVE GEMINI EVALUATION (${settings.geminiModel})`}
              </div>
            </div>
          </div>
        </header>

        {/* 1. Executive Summary */}
        <section className="space-y-2 print-break-inside-avoid">
          <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
            01. Executive Summary
          </h3>
          <p className="text-[#F5F1E8]">
            {a?.executiveSummary ||
              `Across ${m.receivedVotes} of ${m.expectedVotes} seats, "${session.pitch.name}" achieved ${m.approvalPercentage}% approval and an average score of ${m.averageScore}/100 (${m.verdictBand}).`}
          </p>
        </section>

        {/* 2. Original Pitch */}
        <section className="space-y-2 print-break-inside-avoid">
          <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
            02. Original Pitch Dossier
          </h3>
          <p className="text-[#F5F1E8]">{session.pitch.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#929296] pt-2">
            <div><strong className="text-[#F1DCA7]">Problem:</strong> {session.pitch.problem || 'Not specified'}</div>
            <div><strong className="text-[#F1DCA7]">Solution:</strong> {session.pitch.solution || 'Not specified'}</div>
            <div><strong className="text-[#F1DCA7]">Target Audience:</strong> {session.pitch.targetAudience || 'Not specified'}</div>
            <div><strong className="text-[#F1DCA7]">Region &amp; Budget:</strong> {session.pitch.region || 'Global'} · {session.pitch.budget || 'Not specified'}</div>
          </div>
        </section>

        {/* 3 & 4. Evaluation Methodology & Participating Agents */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 print-break-inside-avoid">
          <div className="space-y-2">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7]">
              03. Evaluation Methodology
            </h3>
            <p className="text-xs text-[#929296]">{session.executionArchitectureNote}</p>
          </div>
          <div className="space-y-2">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7]">
              04. Participating Agents
            </h3>
            <p className="text-xs text-[#F5F1E8] font-mono-tabular">
              {m.receivedVotes} validated ballots out of {m.expectedVotes} seated personas ({session.mode.toUpperCase()} mode).
              {m.failedCount > 0 ? ` ${m.failedCount} failed seats excluded from totals.` : ''}
            </p>
          </div>
        </section>

        {/* 5 & 6. Overall Score & Voting Results */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
            05 &amp; 06. Overall Score and Programmatic Voting Results
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono-tabular text-xs">
            <div className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
              <div className="text-[#929296]">Verdict</div>
              <div className="text-[#D4AF37] font-semibold mt-1">{m.verdictBand}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
              <div className="text-[#929296]">Average Score</div>
              <div className="text-[#F1DCA7] text-lg font-semibold">{m.averageScore}/100</div>
            </div>
            <div className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
              <div className="text-[#929296]">Approval Rate</div>
              <div className="text-[#39B980] text-lg font-semibold">{m.approvalPercentage}%</div>
            </div>
            <div className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
              <div className="text-[#929296]">Approve / Revise / Reject</div>
              <div className="text-[#F5F1E8] text-sm font-semibold mt-1">
                {m.approveCount} / {m.reviseCount} / {m.rejectCount}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
              <div className="text-[#929296]">High Confidence</div>
              <div className="text-[#F5F1E8] text-lg font-semibold">
                {m.confidenceDistribution.high} seats
              </div>
            </div>
          </div>
        </section>

        {/* 7. Department Breakdown */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
            07. Department Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D4AF37]/25 text-[#C6A66B]">
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 px-3 text-right">Ballots</th>
                  <th className="py-2 px-3 text-right">Approve</th>
                  <th className="py-2 px-3 text-right">Revise</th>
                  <th className="py-2 px-3 text-right">Reject</th>
                  <th className="py-2 px-3 text-right">Approval %</th>
                  <th className="py-2 pl-3 text-right">Avg Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/12 font-mono-tabular">
                {m.departmentBreakdown.map((d) => (
                  <tr key={d.department}>
                    <td className="py-2 pr-3 font-sans text-[#F5F1E8]">{d.department}</td>
                    <td className="py-2 px-3 text-right text-[#929296]">
                      {d.completedCount}/{d.expectedCount}
                    </td>
                    <td className="py-2 px-3 text-right text-[#39B980]">{d.approveCount}</td>
                    <td className="py-2 px-3 text-right text-[#D9A441]">{d.reviseCount}</td>
                    <td className="py-2 px-3 text-right text-[#C85A60]">{d.rejectCount}</td>
                    <td className="py-2 px-3 text-right text-[#F1DCA7]">{d.approvalPercentage}%</td>
                    <td className="py-2 pl-3 text-right text-[#F5F1E8]">{d.averageScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 8. SWOT Analysis */}
        {a?.swot && (
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
              08. SWOT Analysis
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                <div className="font-semibold text-[#39B980] mb-1">Strengths</div>
                <ul className="list-disc list-inside space-y-1">
                  {a.swot.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                <div className="font-semibold text-[#D9A441] mb-1">Weaknesses</div>
                <ul className="list-disc list-inside space-y-1">
                  {a.swot.weaknesses.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                <div className="font-semibold text-[#D4AF37] mb-1">Opportunities</div>
                <ul className="list-disc list-inside space-y-1">
                  {a.swot.opportunities.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                <div className="font-semibold text-[#C85A60] mb-1">Threats</div>
                <ul className="list-disc list-inside space-y-1">
                  {a.swot.threats.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* 9–13. Functional Assessments */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs print-break-inside-avoid">
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              09. Market Opportunity Assessment
            </h3>
            <p className="text-[#F5F1E8]">{a?.marketOpportunityAssessment || 'Pending synthesis.'}</p>
          </div>
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              10. Financial Assumptions
            </h3>
            <p className="text-[#F5F1E8]">{a?.financialAssumptions || 'Pending synthesis.'}</p>
          </div>
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              11. Technical Feasibility
            </h3>
            <p className="text-[#F5F1E8]">{a?.technicalFeasibilityAssessment || 'Pending synthesis.'}</p>
          </div>
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              12. Competitive Positioning
            </h3>
            <p className="text-[#F5F1E8]">{a?.competitivePositioning || 'Pending synthesis.'}</p>
          </div>
          <div className="md:col-span-2">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              13. Legal and Ethical Considerations (Simulated Risk Flags — Not Legal Advice)
            </h3>
            <p className="text-[#F5F1E8]">{a?.legalAndEthicalConsiderations || 'Pending synthesis.'}</p>
          </div>
        </section>

        {/* 14. Risk Register */}
        {a?.riskRegister && (
          <section className="space-y-2 print-break-inside-avoid">
            <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
              14. Risk Register
            </h3>
            <div className="space-y-2 text-xs">
              {a.riskRegister.map((r, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                  <div className="font-semibold text-[#F5F1E8]">
                    [{r.severity}] {r.risk}
                  </div>
                  <div className="text-[#929296] mt-0.5">Mitigation: {r.mitigation}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 15 & 16. Customer Simulation & Debate Summary */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs print-break-inside-avoid">
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              15. Simulated Customer Feedback
            </h3>
            <p className="text-[#F5F1E8] mb-2">{a?.customerSimulationSummary}</p>
            {customerEvals.length > 0 && (
              <ul className="list-disc list-inside text-[#929296] space-y-1">
                {customerEvals.slice(0, 4).map((c) => (
                  <li key={c.agentId}>
                    {c.professionalRole}: {c.vote} ({c.overallScore}/100)
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              16. Debate Summary
            </h3>
            {session.debate?.summary ? (
              <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                {session.debate.summary.majorDisagreements.map((d, i) => <li key={i}>{d}</li>)}
                {session.debate.summary.areasOfConsensus.map((c, i) => <li key={`c-${i}`}>{c}</li>)}
              </ul>
            ) : (
              <p className="text-[#929296]">No Debate Chamber session convened for this dossier yet.</p>
            )}
          </div>
        </section>

        {/* 17, 18, 19. Improvements, Revised Concept, Roadmap */}
        <section className="space-y-4 text-xs print-break-inside-avoid">
          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              17. Recommended Improvements
            </h3>
            <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
              {allRecommended.map((imp, i) => <li key={i}>{imp}</li>)}
            </ul>
          </div>

          <div>
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-1">
              18. Revised Business Concept
            </h3>
            <p className="text-[#F5F1E8]">{a?.revisedBusinessConcept}</p>
          </div>

          {a?.implementationRoadmap && (
            <div>
              <h3 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7] mb-2">
                19. Implementation Roadmap
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {a.implementationRoadmap.map((p, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#080809] border border-[#D4AF37]/15">
                    <div className="font-semibold text-[#D4AF37]">{p.phase}</div>
                    <div className="text-[#929296] mb-1">{p.timeframe}</div>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-0.5">
                      {p.objectives.map((o, j) => <li key={j}>{o}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 20 & 21. Chairperson Recommendation & Limitations */}
        <section className="space-y-4 pt-4 border-t border-[#D4AF37]/20 print-break-inside-avoid">
          <div>
            <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7] mb-1">
              20. AURELIUS&apos;s Final Recommendation
            </h3>
            <p className="text-sm text-[#F5F1E8]">{a?.chairpersonRecommendation}</p>
          </div>

          {settings.includeAssumptionsInReport && (
            <div className="text-xs text-[#929296]">
              <h3 className="font-serif-luxury text-lg font-semibold text-[#C6A66B] mb-1">
                21. Assumptions and Limitations
              </h3>
              <p>
                {a?.assumptionsAndLimitations ||
                  'All AI persona evaluations, simulated customer reactions, and legal flags are probabilistic model simulations. They do not establish real-world market success or substitute for professional financial or legal advice.'}
              </p>
            </div>
          )}
        </section>

        {settings.includeAppendixInReport && evals.length > 0 && (
          <section className="pt-4 border-t border-[#D4AF37]/15 space-y-2">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#C6A66B]">
              Appendix: Individual Ballot Ledger ({evals.length} Seats)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {evals.map((e) => (
                <div key={e.agentId} className="p-2 rounded bg-[#080809] border border-[#D4AF37]/12">
                  <span className="font-mono-tabular text-[#C6A66B]">{e.agentId}</span> ·{' '}
                  <strong className="text-[#F5F1E8]">{e.agentName}</strong> ({e.professionalRole}) —{' '}
                  <span className="font-mono-tabular text-[#F1DCA7]">
                    {e.revisedVote || e.vote} ({e.revisedScore ?? e.overallScore}/100)
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Required Report Footer */}
        <footer className="pt-6 border-t border-[#D4AF37]/25 text-center text-xs text-[#C6A66B] tracking-wide">
          THE BOARD 100 | Conceived &amp; Created by Kerissa Naicker
        </footer>
      </article>
    </div>
  );
};
