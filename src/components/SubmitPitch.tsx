import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Mic,
  MicOff,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { DEMO_PITCHES } from '../data/demoPitches';
import { enhancePitchWithAi, extractDocumentText } from '../services/geminiClient';
import type {
  AppSettings,
  EvaluationCategory,
  EvaluationMode,
  PitchInput,
} from '../types/boardroom';

interface SubmitPitchProps {
  initialPitch?: PitchInput | null;
  settings: AppSettings;
  onPresentToBoardroom: (pitch: PitchInput, mode: EvaluationMode) => void;
  onOpenDirectoryForCustom: () => void;
}

const CATEGORIES: EvaluationCategory[] = [
  'Startup',
  'Business opportunity',
  'Product innovation',
  'Technology',
  'Social enterprise',
  'Research concept',
  'Investment opportunity',
  'Educational project',
  'Invention',
  'General idea',
];

function createEmptyPitch(): PitchInput {
  return {
    id: `pitch-${Date.now()}`,
    name: '',
    category: 'Startup',
    description: '',
    problem: '',
    solution: '',
    targetAudience: '',
    industry: '',
    region: '',
    budget: '',
    revenueModel: '',
    competitors: '',
    stage: '',
    vision: '',
    additionalInfo: '',
    createdAt: new Date().toISOString(),
  };
}

export const SubmitPitch: React.FC<SubmitPitchProps> = ({
  initialPitch,
  settings,
  onPresentToBoardroom,
  onOpenDirectoryForCustom,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pitch, setPitch] = useState<PitchInput>(() => initialPitch || createEmptyPitch());
  const [mode, setMode] = useState<EvaluationMode>(settings.defaultMode);
  const [error, setError] = useState<string | null>(null);
  const [enhancing, setEnhancing] = useState(false);
  const [clarityGaps, setClarityGaps] = useState<string[]>([]);
  const [fileLoading, setFileLoading] = useState(false);

  // Voice dictation state
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  });
  const [transcript, setTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const updateField = <K extends keyof PitchInput>(key: K, value: PitchInput[K]) => {
    setPitch((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  };

  const handleLoadDemo = (demo: PitchInput) => {
    setPitch({
      ...demo,
      id: `pitch-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    setClarityGaps([]);
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const allowed = ['.pdf', '.txt', '.md', '.csv', '.json'];
    if (!allowed.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      setError('Unsupported file type. Please upload PDF, TXT, MD, CSV, or JSON.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Uploaded file must be 2 MB or smaller.');
      return;
    }

    setFileLoading(true);
    try {
      const res = await extractDocumentText(file);
      setPitch((prev) => ({
        ...prev,
        documentName: res.fileName,
        documentText: res.extractedText,
      }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to extract uploaded document.');
    } finally {
      setFileLoading(false);
      e.target.value = '';
    }
  };

  const handleAiEnhance = async () => {
    if (!pitch.name.trim() || !pitch.description.trim()) {
      setError('Provide at least an idea name and initial description before refining.');
      return;
    }
    setError(null);
    setEnhancing(true);
    try {
      if (settings.demonstrationMode) {
        setClarityGaps([
          'Clarify unit pricing and expected customer acquisition channel.',
          'Quantify pilot timeline and validation metrics for the next 90 days.',
          'Specify key competitive differentiation against status-quo habits.',
        ]);
        setPitch((prev) => ({
          ...prev,
          description: `${prev.description.trim()} [Refined in Demonstration Mode for boardroom clarity.]`,
        }));
      } else {
        const res = await enhancePitchWithAi(pitch, settings.geminiModel);
        setPitch((prev) => ({
          ...prev,
          description: res.refinedDescription || prev.description,
          problem: prev.problem.trim() ? prev.problem : res.suggestedProblem || prev.problem,
          solution: prev.solution.trim() ? prev.solution : res.suggestedSolution || prev.solution,
        }));
        setClarityGaps(res.clarityGaps || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not refine description.');
    } finally {
      setEnhancing(false);
    }
  };

  const startVoiceRecording = () => {
    setVoiceError(null);
    const w = window as unknown as Record<string, unknown>;
    const SpeechRec = (w.SpeechRecognition || w.webkitSpeechRecognition) as
      | (new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: ((ev: { error: string }) => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;

    if (!SpeechRec) {
      setVoiceError('Browser speech recognition is unavailable. Please type or paste your pitch directly.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setTranscript(combined.trim());
      };
      recognition.onerror = (ev) => {
        setVoiceError(`Microphone recognition error: ${ev.error}`);
        setVoiceActive(false);
      };
      recognition.onend = () => {
        setVoiceActive(false);
      };
      recognition.start();
      recognitionRef.current = recognition;
      setVoiceActive(true);
    } catch {
      setVoiceError('Unable to access microphone. Check browser permissions or use text entry.');
      setVoiceActive(false);
    }
  };

  const stopVoiceRecording = () => {
    recognitionRef.current?.stop();
    setVoiceActive(false);
  };

  const applyTranscriptToDescription = () => {
    if (!transcript.trim()) return;
    setPitch((prev) => ({
      ...prev,
      description: prev.description.trim()
        ? `${prev.description.trim()}\n\n${transcript.trim()}`
        : transcript.trim(),
    }));
    setTranscript('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pitch.name.trim() || !pitch.description.trim()) {
      setError('Idea or business name and full description are mandatory.');
      setStep(1);
      return;
    }
    if (mode === 'custom' && settings.customBoardroomIds.length === 0) {
      setError('Custom Boardroom selected, but no seats chosen yet. Select seats in Agent Directory or choose Quick/Executive/Full.');
      return;
    }
    onPresentToBoardroom(
      {
        ...pitch,
        id: pitch.id || `pitch-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
      mode,
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Boardroom Dossier Intake
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Submit a Pitch to THE BOARD 100
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Only Idea Name and Description are mandatory. Additional context sharpens departmental critique.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-1 p-1 bg-[#101012] border border-[#D4AF37]/20 rounded-lg shrink-0">
          {[
            { num: 1 as const, label: '1. Core Concept' },
            { num: 2 as const, label: '2. Economics' },
            { num: 3 as const, label: '3. Boardroom Mode' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                step === s.num
                  ? 'bg-[#D4AF37] text-[#080809]'
                  : 'text-[#929296] hover:text-[#F5F1E8]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clearly Labelled Demonstration Pitches */}
      <section className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F1DCA7]">
              Demonstration Pitch Templates (Editable)
            </h2>
            <p className="text-xs text-[#929296]">
              Load a sample dossier to inspect or modify before submitting to the boardroom.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPitch(createEmptyPitch())}
            className="text-xs text-[#929296] hover:text-[#F1DCA7] underline self-start sm:self-auto"
          >
            Clear Form
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DEMO_PITCHES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => handleLoadDemo(d)}
              className={`text-left p-3 rounded-lg border transition-colors ${
                pitch.name === d.name
                  ? 'bg-[#D4AF37]/12 border-[#D4AF37]/50'
                  : 'bg-[#19191D]/60 border-[#D4AF37]/15 hover:border-[#D4AF37]/35'
              }`}
            >
              <div className="text-xs font-medium text-[#F5F1E8] truncate">{d.name}</div>
              <div className="text-[11px] text-[#C6A66B] mt-0.5 truncate">{d.category}</div>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-sm text-[#F5F1E8]">
          <AlertCircle className="w-4 h-4 text-[#C85A60] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 && (
          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Idea or Business Name <span className="text-[#C85A60]">*</span>
                </label>
                <input
                  type="text"
                  value={pitch.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g., MobiMaths Rural"
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] placeholder-[#929296]/60 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Evaluation Category
                </label>
                <select
                  value={pitch.category}
                  onChange={(e) => updateField('category', e.target.value as EvaluationCategory)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-xs font-medium text-[#F1DCA7]">
                  Full Description <span className="text-[#C85A60]">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAiEnhance}
                  disabled={enhancing}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#D4AF37]/35 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/10 disabled:opacity-50 transition-colors"
                >
                  <Wand2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{enhancing ? 'Refining...' : 'AI-Refine Description'}</span>
                </button>
              </div>
              <textarea
                rows={5}
                value={pitch.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe what your idea does, who it serves, and how it creates value..."
                required
                className="w-full px-4 py-3 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] placeholder-[#929296]/60 focus:outline-none focus:border-[#D4AF37] leading-relaxed"
              />

              {clarityGaps.length > 0 && (
                <div className="mt-3 p-3.5 rounded-lg bg-[#19191D] border border-[#D4AF37]/25 text-xs space-y-1.5">
                  <div className="font-medium text-[#F1DCA7] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Recommended Clarity Additions</span>
                  </div>
                  <ul className="list-disc list-inside text-[#929296] space-y-1">
                    {clarityGaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Optional Voice Pitch Dictation */}
            <div className="p-4 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#F5F1E8]">
                    Optional Voice Pitch Dictation
                  </div>
                  <div className="text-[11px] text-[#929296]">
                    {voiceSupported
                      ? 'Dictate your pitch using your microphone, edit the transcript, and append it above.'
                      : 'Speech recognition is not supported by this browser. Use the text fields directly.'}
                  </div>
                </div>
                {voiceSupported && (
                  <button
                    type="button"
                    onClick={voiceActive ? stopVoiceRecording : startVoiceRecording}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                      voiceActive
                        ? 'bg-[#C85A60]/20 border border-[#C85A60] text-[#F5F1E8]'
                        : 'border border-[#D4AF37]/30 text-[#F1DCA7] hover:bg-[#D4AF37]/10'
                    }`}
                  >
                    {voiceActive ? (
                      <>
                        <MicOff className="w-3.5 h-3.5 text-[#C85A60]" />
                        <span>Stop Recording</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Start Recording</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {voiceError && <p className="text-xs text-[#C85A60]">{voiceError}</p>}

              {(transcript || voiceActive) && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder="Live transcription preview appears here..."
                    className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/20 text-xs text-[#F5F1E8]"
                  />
                  <button
                    type="button"
                    onClick={applyTranscriptToDescription}
                    disabled={!transcript.trim()}
                    className="px-3 py-1.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/25 disabled:opacity-40"
                  >
                    Insert Transcript into Description
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Problem Being Solved
                </label>
                <textarea
                  rows={3}
                  value={pitch.problem}
                  onChange={(e) => updateField('problem', e.target.value)}
                  placeholder="What concrete pain point or inefficiency exists?"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] placeholder-[#929296]/60 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Proposed Solution
                </label>
                <textarea
                  rows={3}
                  value={pitch.solution}
                  onChange={(e) => updateField('solution', e.target.value)}
                  placeholder="How does your product or model solve it?"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] placeholder-[#929296]/60 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-lg border border-[#D4AF37]/40 text-sm font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10 transition-colors"
              >
                Continue to Market &amp; Economics
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={pitch.targetAudience}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                  placeholder="e.g., Rural high school learners"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Industry
                </label>
                <input
                  type="text"
                  value={pitch.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  placeholder="e.g., EdTech, Clean Energy"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Country or Target Region
                </label>
                <input
                  type="text"
                  value={pitch.region}
                  onChange={(e) => updateField('region', e.target.value)}
                  placeholder="e.g., South Africa, Global"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Estimated Startup Budget ({settings.currency})
                </label>
                <input
                  type="text"
                  value={pitch.budget}
                  onChange={(e) => updateField('budget', e.target.value)}
                  placeholder="e.g., R1,500,000 seed capital"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Current Development Stage
                </label>
                <input
                  type="text"
                  value={pitch.stage}
                  onChange={(e) => updateField('stage', e.target.value)}
                  placeholder="e.g., Concept, Prototype, Pilot, Revenue"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Revenue Model
                </label>
                <textarea
                  rows={3}
                  value={pitch.revenueModel}
                  onChange={(e) => updateField('revenueModel', e.target.value)}
                  placeholder="Pricing, subscriptions, commissions, B2B licensing..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Competitors &amp; Substitutes
                </label>
                <textarea
                  rows={3}
                  value={pitch.competitors}
                  onChange={(e) => updateField('competitors', e.target.value)}
                  placeholder="Direct competitors, legacy tools, or status-quo alternatives..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-lg text-sm text-[#929296] hover:text-[#F5F1E8]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-lg border border-[#D4AF37]/40 text-sm font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10 transition-colors"
              >
                Continue to Vision &amp; Boardroom Mode
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Long-Term Vision (3–10 Years)
                </label>
                <textarea
                  rows={3}
                  value={pitch.vision}
                  onChange={(e) => updateField('vision', e.target.value)}
                  placeholder="Where does this venture lead over the next decade?"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1DCA7] mb-2">
                  Additional Information
                </label>
                <textarea
                  rows={3}
                  value={pitch.additionalInfo}
                  onChange={(e) => updateField('additionalInfo', e.target.value)}
                  placeholder="Key partnerships, IP, regulatory context, or founder background..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* Supporting Document Upload */}
            <div className="p-4 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#F5F1E8]">
                    Supporting Pitch Document (Optional)
                  </div>
                  <div className="text-[11px] text-[#929296] mt-0.5">
                    Supported types: PDF, TXT, MD, CSV, JSON (max 2 MB). Treated strictly as untrusted pitch context.
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D4AF37]/30 text-xs font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{fileLoading ? 'Extracting...' : 'Upload Document'}</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,.csv,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {pitch.documentName && (
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#39B980] bg-[#080809] px-3 py-2 rounded-md border border-[#D4AF37]/15">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      Attached: {pitch.documentName} ({pitch.documentText?.length || 0} characters extracted)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPitch((prev) => ({ ...prev, documentName: undefined, documentText: undefined }))
                    }
                    className="text-[#929296] hover:text-[#F5F1E8]"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Evaluation Mode Selector */}
            <div>
              <label className="block text-xs font-medium text-[#F1DCA7] mb-3">
                Select Boardroom Evaluation Scope
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    id: 'quick' as EvaluationMode,
                    title: 'Quick Review',
                    seats: '10 AI Personas',
                    desc: '1 lead specialist from each of the 10 departments.',
                  },
                  {
                    id: 'executive' as EvaluationMode,
                    title: 'Executive Review',
                    seats: '50 AI Personas',
                    desc: '5 diverse minds per department for balanced rigour.',
                  },
                  {
                    id: 'full' as EvaluationMode,
                    title: 'Full Boardroom',
                    seats: 'All 100 AI Personas',
                    desc: 'Complete 100-seat collective intelligence deliberation.',
                  },
                  {
                    id: 'custom' as EvaluationMode,
                    title: 'Custom Boardroom',
                    seats: `${settings.customBoardroomIds.length || 0} Selected`,
                    desc: 'Your curated panel from Agent Directory.',
                  },
                ].map((opt) => {
                  const selected = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-[#D4AF37]/12 border-[#D4AF37] text-[#F5F1E8]'
                          : 'bg-[#080809] border-[#D4AF37]/20 text-[#929296] hover:border-[#D4AF37]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-[#F5F1E8]">{opt.title}</span>
                        {selected && <Check className="w-4 h-4 text-[#D4AF37]" />}
                      </div>
                      <div className="text-xs font-mono-tabular text-[#D4AF37] mb-1.5">{opt.seats}</div>
                      <p className="text-[11px] leading-relaxed text-[#929296]">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              {mode === 'custom' && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={onOpenDirectoryForCustom}
                    className="text-xs text-[#D4AF37] hover:underline"
                  >
                    Configure custom boardroom seats in Agent Directory
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#D4AF37]/15">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-lg text-sm text-[#929296] hover:text-[#F5F1E8] self-start"
              >
                Back
              </button>

              <button
                type="submit"
                className="gold-metallic-btn px-7 py-3 rounded-lg text-sm font-semibold tracking-[0.06em] uppercase cursor-pointer whitespace-nowrap"
              >
                Present to the Boardroom
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
