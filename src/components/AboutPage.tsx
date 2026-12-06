import React from 'react';
import { AlertTriangle, ArrowDown, ShieldCheck } from 'lucide-react';
import { Board100Logo } from './Logo';

export const AboutPage: React.FC = () => {
  const architectureSteps = [
    {
      step: '01. AI Agent Orchestration',
      desc: 'Submitted pitches pass through a central orchestrator that isolates untrusted input, sets currency and category context, and dispatches controlled concurrent batches.',
    },
    {
      step: '02. Persona Specialisation',
      desc: 'Exactly 100 distinct personas across 10 departments (Investment, Strategy, Finance, Marketing, Customer, Technology, Legal & Ethics, Risk, Leadership, and Future Intelligence) evaluate from independent methodologies.',
    },
    {
      step: '03. Structured Outputs & Validation',
      desc: 'Every persona returns strict schema-enforced JSON containing scores, votes, assumptions, and questions. A programmatic validator checks unique agent IDs and clamps ranges.',
    },
    {
      step: '04. Collective Evaluation & Live Debate',
      desc: 'Opposing voices convene in a 4-round Debate Chamber where founders can interject and panellists can formally update their votes while preserving original ballots.',
    },
    {
      step: '05. Human-in-the-Loop Approval',
      desc: 'In the Idea Evolution Engine, proposed strategic changes always require explicit human approval before re-submission.',
    },
    {
      step: '06. Iterative Reasoning & Simulation',
      desc: 'Multi-round comparisons, AI Shark Tank interrogations, and programmatic Future Simulator scenarios probe resilience without fabricating artificial improvements.',
    },
    {
      step: '07. Executive Synthesis (AURELIUS)',
      desc: 'AURELIUS — The Executive Chairperson — sits outside the 100 voting seats to synthesise findings, highlight minority dissent, and issue a 21-section dossier without ever overwriting the democratic vote.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Institutional Hero */}
      <section className="bg-[#101012] border border-[#D4AF37]/30 rounded-xl p-8 text-center space-y-4">
        <div className="flex justify-center">
          <Board100Logo size={92} />
        </div>
        <p className="text-xs tracking-[0.22em] uppercase text-[#C6A66B]">
          An Original Concept by Kerissa Naicker
        </p>
        <h1 className="font-serif-luxury text-4xl sm:text-5xl font-semibold text-[#F5F1E8]">
          Kerissa Naicker&apos;s THE BOARD <span className="gold-gradient-text">100</span>
        </h1>
        <p className="font-serif-luxury italic text-2xl text-[#F1DCA7]">
          One Idea. One Hundred Minds.
        </p>
        <p className="text-sm text-[#929296] max-w-2xl mx-auto">
          Extraordinary ideas deserve extraordinary intelligence.
        </p>
      </section>

      {/* Narrative */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-[#F5F1E8] leading-relaxed">
        <h2 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
          Created by Kerissa Naicker
        </h2>
        <p>
          <strong>THE BOARD 100</strong> is an innovative multi-agent artificial intelligence
          platform designed to explore how collective AI reasoning can support idea validation,
          strategic decision-making, business innovation, and critical thinking.
        </p>
        <p>
          The platform brings together 100 specialised AI personas through structured orchestration,
          independent role-based assessments, collaborative debate, democratic voting, iterative
          improvement, and executive synthesis.
        </p>
        <p className="text-[#C6A66B]">
          THE BOARD 100 demonstrates how AI can move beyond simple conversational assistance towards
          coordinated, multi-perspective decision-support systems.
        </p>
      </section>

      {/* Visual Architecture Diagram */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
            Collective Intelligence Architecture
          </h2>
          <p className="text-xs text-[#929296] mt-1">
            End-to-end decision-support pipeline powered by Gemini and programmatic verification.
          </p>
        </div>

        <div className="space-y-3">
          {architectureSteps.map((item, idx) => (
            <div key={item.step} className="space-y-2">
              <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/20">
                <div className="text-sm font-semibold text-[#F1DCA7] mb-1">{item.step}</div>
                <p className="text-xs text-[#929296] leading-relaxed">{item.desc}</p>
              </div>
              {idx < architectureSteps.length - 1 && (
                <div className="flex justify-center">
                  <ArrowDown className="w-4 h-4 text-[#D4AF37]/60" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Integrity & Limitations */}
      <section className="bg-[#101012] border border-[#D4AF37]/25 rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-[#D9A441]">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
            Methodological Integrity &amp; Limitations
          </h2>
        </div>

        <div className="space-y-3 text-xs text-[#929296] leading-relaxed">
          <p>
            <strong className="text-[#F5F1E8]">Simulated Personas:</strong> All 100 boardroom
            personas—including Customer Intelligence personas and Legal &amp; Ethics reviewers—are
            AI simulations generated via structured prompting of the configured Gemini model, not 100
            separate independent human beings or separate foundation models.
          </p>
          <p>
            <strong className="text-[#F5F1E8]">Correlated Judgments:</strong> Because personas
            derive from a shared underlying language model, their opinions may exhibit correlation
            and shared blind spots despite differentiated roles and risk tolerances.
          </p>
          <p>
            <strong className="text-[#F5F1E8]">No Real-World Guarantee:</strong> Collective
            boardroom scores, approval percentages, Shark Tank offers, and Future Simulator curves
            are analytical decision-support aids. They do not establish real-world commercial
            success probabilities or substitute for primary customer discovery, audited financials, or
            qualified legal advice.
          </p>
        </div>

        <div className="pt-4 border-t border-[#D4AF37]/15 flex items-center gap-2 text-xs text-[#C6A66B]">
          <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
          <span>THE BOARD 100 | Conceived &amp; Created by Kerissa Naicker</span>
        </div>
      </section>
    </div>
  );
};
