import React, { useMemo, useState } from 'react';
import { AlertCircle, Compass, TrendingUp } from 'lucide-react';
import { DEMO_PITCHES } from '../data/demoPitches';
import { runFutureSimulationApi } from '../services/geminiClient';
import {
  computeScenarioSeries,
  formatCurrency,
  type FinancialAssumptions,
} from '../services/scenarioMath';
import type { AppSettings, FutureSimulationResult, PitchInput } from '../types/boardroom';

interface FutureSimulatorProps {
  activePitch: PitchInput | null;
  settings: AppSettings;
}

const HORIZONS = ['6 months', '1 year', '3 years', '5 years', '10 years'] as const;

export const FutureSimulator: React.FC<FutureSimulatorProps> = ({ activePitch, settings }) => {
  const [pitch, setPitch] = useState<PitchInput>(() => activePitch || DEMO_PITCHES[0]);
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>('3 years');
  const [assumptions, setAssumptions] = useState<FinancialAssumptions>({
    initialCustomers: 50,
    monthlyGrowthRatePct: 12,
    monthlyArpu: 120,
    monthlyFixedCost: 15000,
    variableCostPerCustomer: 25,
    initialCapital: 250000,
  });

  const [result, setResult] = useState<FutureSimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mathModel = useMemo(
    () => computeScenarioSeries(horizon, assumptions),
    [horizon, assumptions],
  );

  const updateNum = (key: keyof FinancialAssumptions, raw: string) => {
    const val = Number(raw);
    setAssumptions((prev) => ({ ...prev, [key]: Number.isFinite(val) ? val : 0 }));
  };

  const handleRunSimulation = async () => {
    setError(null);
    if (!mathModel.sufficientInputs) {
      setError(
        'Insufficient baseline numeric inputs: provide positive Initial Customers and Monthly Revenue per Customer so calculations are grounded.',
      );
      return;
    }

    setLoading(true);
    try {
      if (settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 320));
        const s = mathModel.summaryByCase;
        setResult({
          horizon,
          optimistic: {
            narrative: `[Hypothetical Demonstration] Rapid partner adoption accelerates growth for "${pitch.name}" over ${horizon}.`,
            potentialRevenue: `${formatCurrency(s.optimistic.totalRevenue, settings.currency)} (cumulative est.)`,
            estimatedExpenses: `${formatCurrency(s.optimistic.totalExpenses, settings.currency)}`,
            netOutcome: `${formatCurrency(s.optimistic.netProfit, settings.currency)}`,
            marketExpansion: 'Strong expansion into adjacent regional verticals.',
            customerGrowth: `Est. ${s.optimistic.endingCustomers.toLocaleString()} active paying users`,
            operationalChallenges: ['Hiring support faster than onboarding surge', 'Quality assurance at scale'],
            fundingRequirements: 'Growth working-capital line optional to accelerate rollout.',
            competitiveThreats: ['Fast-follower entrants attempting price undercutting'],
            majorMilestones: ['Break-even unit economics', 'Regional partner network live'],
          },
          baseCase: {
            narrative: `[Hypothetical Demonstration] Steady execution at ${assumptions.monthlyGrowthRatePct}% initial monthly growth across ${horizon}.`,
            potentialRevenue: `${formatCurrency(s.baseCase.totalRevenue, settings.currency)} (cumulative est.)`,
            estimatedExpenses: `${formatCurrency(s.baseCase.totalExpenses, settings.currency)}`,
            netOutcome: `${formatCurrency(s.baseCase.netProfit, settings.currency)}`,
            marketExpansion: 'Focused consolidation within primary launch region.',
            customerGrowth: `Est. ${s.baseCase.endingCustomers.toLocaleString()} active paying users`,
            operationalChallenges: ['Maintaining retention while optimising acquisition cost'],
            fundingRequirements: `Initial capital (${formatCurrency(assumptions.initialCapital, settings.currency)}) bridges early runway.`,
            competitiveThreats: ['Status-quo inertia among conservative buyers'],
            majorMilestones: ['Consistent cohort retention', 'Self-sustaining monthly cashflow'],
          },
          pessimistic: {
            narrative: `[Hypothetical Demonstration] Slower enterprise/consumer adoption and higher churn compress growth over ${horizon}.`,
            potentialRevenue: `${formatCurrency(s.pessimistic.totalRevenue, settings.currency)} (cumulative est.)`,
            estimatedExpenses: `${formatCurrency(s.pessimistic.totalExpenses, settings.currency)}`,
            netOutcome: `${formatCurrency(s.pessimistic.netProfit, settings.currency)}`,
            marketExpansion: 'Constrained to initial beachhead pilot.',
            customerGrowth: `Est. ${s.pessimistic.endingCustomers.toLocaleString()} active paying users`,
            operationalChallenges: ['Fixed-cost drag during slow conversion cycles'],
            fundingRequirements: 'Requires cost triage or bridge capital to extend runway.',
            competitiveThreats: ['Incumbent bundling reducing standalone willingness to pay'],
            majorMilestones: ['Core cost restructure', 'Pivot to higher-urgency niche'],
          },
          dataGaps: [
            'Actual verified customer churn rate and seasonal demand variance.',
            'Real-world sales cycle duration in target region.',
          ],
          disclaimer:
            'Hypothetical scenarios derived from user-supplied assumptions for strategic planning only — not guaranteed financial forecasts.',
          programmaticSeries: mathModel.series,
        });
      } else {
        const res = await runFutureSimulationApi({
          pitch,
          horizon,
          assumptions: { ...assumptions },
          programmaticSummary: mathModel.summaryByCase,
          currency: settings.currency,
          model: settings.geminiModel,
        });
        setResult({
          horizon,
          optimistic: res.optimistic as unknown as FutureSimulationResult['optimistic'],
          baseCase: res.baseCase as unknown as FutureSimulationResult['baseCase'],
          pessimistic: res.pessimistic as unknown as FutureSimulationResult['pessimistic'],
          dataGaps: res.dataGaps || [],
          disclaimer:
            res.disclaimer ||
            'Hypothetical planning scenarios only — not guaranteed predictions.',
          programmaticSeries: mathModel.series,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Future simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  // SVG chart scale
  const maxChartVal = Math.max(
    100,
    ...mathModel.series.flatMap((pt) => [
      pt.optimisticRevenue,
      pt.baseRevenue,
      pt.pessimisticRevenue,
      pt.baseExpenses,
    ]),
  );

  const buildPolyline = (getter: (pt: (typeof mathModel.series)[number]) => number) => {
    const w = 520;
    const h = 180;
    const padX = 24;
    const padY = 18;
    return mathModel.series
      .map((pt, i) => {
        const x = padX + (i / Math.max(1, mathModel.series.length - 1)) * (w - padX * 2);
        const y = h - padY - (getter(pt) / maxChartVal) * (h - padY * 2);
        return `${x},${y}`;
      })
      .join(' ');
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Multi-Horizon Strategic Scenario Planning · {pitch.name}
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Future Simulator
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Explore Optimistic, Base-Case, and Pessimistic outcomes powered by editable programmatic assumptions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activePitch && pitch.id !== activePitch.id && (
            <button
              type="button"
              onClick={() => setPitch(activePitch)}
              className="px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 text-xs text-[#F1DCA7]"
            >
              Use Active Pitch ({activePitch.name})
            </button>
          )}
          <button
            type="button"
            onClick={handleRunSimulation}
            disabled={loading}
            className="gold-metallic-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-50"
          >
            <Compass className="w-4 h-4" />
            <span>{loading ? 'Simulating...' : `Run ${horizon} Simulation`}</span>
          </button>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="p-3.5 rounded-xl bg-[#101012] border border-[#D4AF37]/25 text-xs text-[#C6A66B]">
        Hypothetical Scenario Notice: Projections below are calculated mathematically from your
        adjustable assumptions and illustrated with AI scenario analysis. They are not guaranteed
        real-world forecasts.
      </div>

      {/* Horizon Tabs + Editable Assumptions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#C6A66B] mb-2">
              Time Horizon
            </label>
            <div className="flex flex-wrap gap-1.5">
              {HORIZONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizon(h)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    horizon === h
                      ? 'bg-[#D4AF37] text-[#080809]'
                      : 'bg-[#080809] border border-[#D4AF37]/20 text-[#929296] hover:text-[#F5F1E8]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#929296] mb-1">Initial Paying Customers</label>
              <input
                type="number"
                min={0}
                value={assumptions.initialCustomers}
                onChange={(e) => updateNum('initialCustomers', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[#929296] mb-1">Base Monthly Growth (%)</label>
              <input
                type="number"
                min={-10}
                max={60}
                value={assumptions.monthlyGrowthRatePct}
                onChange={(e) => updateNum('monthlyGrowthRatePct', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[#929296] mb-1">
                Monthly Revenue / Customer ({settings.currency})
              </label>
              <input
                type="number"
                min={0}
                value={assumptions.monthlyArpu}
                onChange={(e) => updateNum('monthlyArpu', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[#929296] mb-1">
                Monthly Fixed Expenses ({settings.currency})
              </label>
              <input
                type="number"
                min={0}
                value={assumptions.monthlyFixedCost}
                onChange={(e) => updateNum('monthlyFixedCost', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[#929296] mb-1">
                Variable Cost / Customer ({settings.currency})
              </label>
              <input
                type="number"
                min={0}
                value={assumptions.variableCostPerCustomer}
                onChange={(e) => updateNum('variableCostPerCustomer', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[#929296] mb-1">
                Initial Capital ({settings.currency})
              </label>
              <input
                type="number"
                min={0}
                value={assumptions.initialCapital}
                onChange={(e) => updateNum('initialCapital', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
              />
            </div>
          </div>
        </div>

        {/* Gold-Accented Scenario Chart */}
        <div className="xl:col-span-7 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
                Programmatic Monthly Revenue Trajectory ({horizon})
              </h2>
              <p className="text-xs text-[#929296]">
                Calculated deterministically from your editable unit economics above.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="text-[#39B980]">— Optimistic</span>
              <span className="text-[#D4AF37]">— Base-Case</span>
              <span className="text-[#C85A60]">— Pessimistic</span>
            </div>
          </div>

          <svg viewBox="0 0 520 195" className="w-full h-auto" role="img" aria-label="Scenario comparison chart">
            <line x1="24" y1="162" x2="496" y2="162" stroke="#D4AF37" strokeOpacity="0.2" />
            <line x1="24" y1="90" x2="496" y2="90" stroke="#D4AF37" strokeOpacity="0.1" strokeDasharray="3 4" />
            <line x1="24" y1="18" x2="496" y2="18" stroke="#D4AF37" strokeOpacity="0.1" strokeDasharray="3 4" />

            <polyline
              fill="none"
              stroke="#39B980"
              strokeWidth="2.2"
              points={buildPolyline((p) => p.optimisticRevenue)}
            />
            <polyline
              fill="none"
              stroke="#D4AF37"
              strokeWidth="2.5"
              points={buildPolyline((p) => p.baseRevenue)}
            />
            <polyline
              fill="none"
              stroke="#C85A60"
              strokeWidth="2"
              strokeDasharray="4 3"
              points={buildPolyline((p) => p.pessimisticRevenue)}
            />

            {mathModel.series.map((pt, i) => {
              const x = 24 + (i / Math.max(1, mathModel.series.length - 1)) * 472;
              return (
                <text
                  key={pt.period}
                  x={x}
                  y="182"
                  textAnchor="middle"
                  fill="#929296"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pt.period}
                </text>
              );
            })}
          </svg>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#D4AF37]/15 text-xs font-mono-tabular">
            <div>
              <div className="text-[#929296]">Optimistic Net</div>
              <div className="text-[#39B980] font-semibold">
                {formatCurrency(mathModel.summaryByCase.optimistic.netProfit, settings.currency)}
              </div>
            </div>
            <div>
              <div className="text-[#929296]">Base-Case Net</div>
              <div className="text-[#F1DCA7] font-semibold">
                {formatCurrency(mathModel.summaryByCase.baseCase.netProfit, settings.currency)}
              </div>
            </div>
            <div>
              <div className="text-[#929296]">Pessimistic Net</div>
              <div className="text-[#C85A60] font-semibold">
                {formatCurrency(mathModel.summaryByCase.pessimistic.netProfit, settings.currency)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          <AlertCircle className="w-4 h-4 text-[#C85A60]" />
          <span>{error}</span>
        </div>
      )}

      {/* AI Narrative Scenarios */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            { title: 'Optimistic Scenario', accent: 'text-[#39B980]', data: result.optimistic },
            { title: 'Base-Case Scenario', accent: 'text-[#D4AF37]', data: result.baseCase },
            { title: 'Pessimistic Scenario', accent: 'text-[#C85A60]', data: result.pessimistic },
          ].map((col) => (
            <div
              key={col.title}
              className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className={`font-serif-luxury text-2xl font-semibold ${col.accent}`}>
                  {col.title}
                </h3>
                <TrendingUp className={`w-4 h-4 ${col.accent}`} />
              </div>
              <p className="text-sm text-[#F5F1E8] leading-relaxed">{col.data.narrative}</p>
              <div className="space-y-1 pt-2 border-t border-[#D4AF37]/15 font-mono-tabular">
                <div className="flex justify-between">
                  <span className="text-[#929296]">Est. Revenue:</span>
                  <span className="text-[#F5F1E8]">{col.data.potentialRevenue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#929296]">Est. Expenses:</span>
                  <span className="text-[#F5F1E8]">{col.data.estimatedExpenses}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#929296]">Net Outcome:</span>
                  <span className={col.accent}>{col.data.netOutcome}</span>
                </div>
              </div>
              <div className="space-y-1.5 pt-2 text-[#929296]">
                <div>
                  <span className="text-[#F1DCA7]">Growth:</span> {col.data.customerGrowth}
                </div>
                <div>
                  <span className="text-[#F1DCA7]">Expansion:</span> {col.data.marketExpansion}
                </div>
                <div>
                  <span className="text-[#F1DCA7]">Funding:</span> {col.data.fundingRequirements}
                </div>
                <div>
                  <span className="text-[#F1DCA7]">Milestones:</span>{' '}
                  {col.data.majorMilestones.join(' · ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
