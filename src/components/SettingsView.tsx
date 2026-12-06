import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Settings } from 'lucide-react';
import { checkServerHealth } from '../services/geminiClient';
import { DEFAULT_SETTINGS } from '../services/storage';
import type { AppSettings, CurrencyCode, EvaluationMode } from '../types/boardroom';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onClearHistory: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onClearHistory,
}) => {
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    checkServerHealth()
      .then((h) => setServerHasKey(h.hasApiKey))
      .catch(() => setServerHasKey(null));
  }, []);

  const update = <K extends keyof AppSettings>(key: K, val: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 1800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Platform Configuration
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Boardroom Settings
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Configure orchestration scope, Gemini model selection, currency, reports, and accessibility.
          </p>
        </div>

        {savedBanner && (
          <div className="inline-flex items-center gap-1.5 text-xs text-[#39B980]">
            <CheckCircle2 className="w-4 h-4" />
            <span>Preferences saved locally</span>
          </div>
        )}
      </div>

      {/* AI Execution & Demonstration Mode */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-lg font-serif-luxury font-semibold text-[#F1DCA7]">
          <Settings className="w-4 h-4 text-[#D4AF37]" />
          <span>AI Orchestration &amp; Execution Mode</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">
              Default Evaluation Scope
            </label>
            <select
              value={settings.defaultMode}
              onChange={(e) => update('defaultMode', e.target.value as EvaluationMode)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
            >
              <option value="quick">Quick Review (10 Personas)</option>
              <option value="executive">Executive Review (50 Personas)</option>
              <option value="full">Full Boardroom (All 100 Personas)</option>
              <option value="custom">Custom Boardroom</option>
            </select>
          </div>

          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">
              Gemini Model (Server-Side)
            </label>
            <select
              value={settings.geminiModel}
              onChange={(e) =>
                update('geminiModel', e.target.value as AppSettings['geminiModel'])
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Recommended Balanced)</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Economical Fast)</option>
            </select>
            <p className="text-[11px] text-[#929296] mt-1">
              {serverHasKey === false
                ? 'Server environment secret GEMINI_API_KEY is not detected. Configure it in Settings > Secrets or enable Demonstration Mode below.'
                : 'Gemini requests execute securely on the server using environment secrets.'}
            </p>
          </div>

          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">
              Department Batch Concurrency ({settings.concurrency})
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={settings.concurrency}
              onChange={(e) => update('concurrency', Number(e.target.value))}
              className="w-full accent-[#D4AF37]"
            />
            <p className="text-[11px] text-[#929296] mt-1">
              Lower concurrency reduces API rate-limit pressure during 100-seat evaluations.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#080809] border border-[#D4AF37]/20 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#F1DCA7]">Demonstration Mode</div>
              <p className="text-[11px] text-[#929296] mt-0.5">
                Use clearly labelled deterministic sample data without making live Gemini API calls.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.demonstrationMode}
              onChange={(e) => update('demonstrationMode', e.target.checked)}
              aria-label="Toggle Demonstration Mode"
              className="w-5 h-5 accent-[#D4AF37] cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* Evolution, Currency & Reporting */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5 text-xs">
        <h2 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7]">
          Financial, Evolution &amp; Report Preferences
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">Currency</label>
            <select
              value={settings.currency}
              onChange={(e) => update('currency', e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
            >
              <option value="ZAR">ZAR (R — South African Rand)</option>
              <option value="USD">USD ($ — US Dollar)</option>
              <option value="GBP">GBP (£ — British Pound)</option>
              <option value="EUR">EUR (€ — Euro)</option>
            </select>
          </div>

          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">
              Max Evolution Rounds
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={settings.maxEvolutionRounds}
              onChange={(e) => update('maxEvolutionRounds', Number(e.target.value) || 3)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-[#F5F1E8] font-medium mb-1.5">
              Default Approval Target (%)
            </label>
            <input
              type="number"
              min={50}
              max={95}
              value={settings.defaultApprovalTarget}
              onChange={(e) => update('defaultApprovalTarget', Number(e.target.value) || 75)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] font-mono-tabular"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15 cursor-pointer">
            <span className="text-[#F5F1E8]">Include Full Ballot Ledger in Reports</span>
            <input
              type="checkbox"
              checked={settings.includeAppendixInReport}
              onChange={(e) => update('includeAppendixInReport', e.target.checked)}
              className="w-4 h-4 accent-[#D4AF37]"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15 cursor-pointer">
            <span className="text-[#F5F1E8]">Include Assumptions &amp; Limitations Section</span>
            <input
              type="checkbox"
              checked={settings.includeAssumptionsInReport}
              onChange={(e) => update('includeAssumptionsInReport', e.target.checked)}
              className="w-4 h-4 accent-[#D4AF37]"
            />
          </label>
        </div>
      </section>

      {/* Motion & Data Management */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-4 text-xs">
        <h2 className="font-serif-luxury text-xl font-semibold text-[#F1DCA7]">
          Interface Motion &amp; Local Storage
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15 cursor-pointer">
            <span className="text-[#F5F1E8]">Enable Cinematic Animations</span>
            <input
              type="checkbox"
              checked={settings.enableAnimations}
              onChange={(e) => update('enableAnimations', e.target.checked)}
              className="w-4 h-4 accent-[#D4AF37]"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/15 cursor-pointer">
            <span className="text-[#F5F1E8]">Reduced-Motion Mode</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => update('reducedMotion', e.target.checked)}
              className="w-4 h-4 accent-[#D4AF37]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#D4AF37]/15">
          <button
            type="button"
            onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D4AF37]/30 text-[#F1DCA7] hover:bg-[#D4AF37]/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Settings to Default</span>
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="px-4 py-2 rounded-lg border border-[#C85A60]/40 text-[#C85A60] hover:bg-[#C85A60]/10"
          >
            Purge Local Pitch History
          </button>
        </div>
      </section>
    </div>
  );
};
