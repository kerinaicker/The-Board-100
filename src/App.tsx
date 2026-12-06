import React, { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { AgentDirectory } from './components/AgentDirectory';
import { DebateChamber } from './components/DebateChamber';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { ExecutiveReport } from './components/ExecutiveReport';
import { FutureSimulator } from './components/FutureSimulator';
import { IdeaEvolution } from './components/IdeaEvolution';
import { LiveBoardroom } from './components/LiveBoardroom';
import { OpeningExperience } from './components/OpeningExperience';
import { PitchBattle } from './components/PitchBattle';
import { PitchHistory } from './components/PitchHistory';
import { SettingsView } from './components/SettingsView';
import { SharkTank } from './components/SharkTank';
import { Sidebar } from './components/Sidebar';
import { SubmitPitch } from './components/SubmitPitch';
import { DEMO_PITCHES } from './data/demoPitches';
import { createInitialSession, runBoardroomOrchestration } from './services/orchestrator';
import {
  clearHistoryStorage,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from './services/storage';
import type {
  AppSettings,
  EvaluationMode,
  EvaluationSession,
  NavSection,
  PitchInput,
} from './types/boardroom';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Executive Overview',
  submit: 'Submit a Pitch',
  boardroom: 'The AI Boardroom',
  directory: 'Agent Directory',
  debate: 'Debate Chamber',
  'shark-tank': 'AI Shark Tank',
  evolution: 'Idea Evolution',
  simulator: 'Future Simulator',
  battle: 'Pitch Battle',
  reports: 'Executive Reports',
  history: 'Pitch History',
  settings: 'Settings',
  about: 'About THE BOARD 100',
};

export default function App() {
  const [showOpening, setShowOpening] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<EvaluationSession[]>(() => loadHistory());
  const [activeSession, setActiveSession] = useState<EvaluationSession | null>(() => {
    const saved = loadHistory();
    return saved.length > 0 ? saved[0] : null;
  });
  const [draftPitch, setDraftPitch] = useState<PitchInput | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const upsertHistorySession = (session: EvaluationSession) => {
    setHistory((prev) => {
      const idx = prev.findIndex((s) => s.id === session.id);
      if (idx === -1) return [session, ...prev];
      const next = [...prev];
      next[idx] = session;
      return next;
    });
  };

  const handlePresentToBoardroom = async (pitch: PitchInput, mode: EvaluationMode) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const initial = createInitialSession(pitch, mode, settings);
    setActiveSession(initial);
    setActiveSection('boardroom');

    const finalSession = await runBoardroomOrchestration({
      initialSession: initial,
      settings,
      signal: controller.signal,
      onUpdate: (updated) => {
        setActiveSession(updated);
      },
    });

    setActiveSession(finalSession);
    if (finalSession.votingMetrics.receivedVotes > 0) {
      upsertHistorySession(finalSession);
    }
  };

  const handleCancelEvaluation = () => {
    abortControllerRef.current?.abort();
  };

  const handleUpdateActiveSession = (updated: EvaluationSession) => {
    setActiveSession(updated);
    if (updated.votingMetrics.receivedVotes > 0) {
      upsertHistorySession(updated);
    }
  };

  const handleReopenSession = (session: EvaluationSession) => {
    setActiveSession(session);
    setActiveSection('boardroom');
  };

  const handleDuplicatePitch = (pitch: PitchInput) => {
    setDraftPitch({
      ...pitch,
      id: `pitch-${Date.now()}`,
      name: `${pitch.name} (Copy)`,
      createdAt: new Date().toISOString(),
    });
    setActiveSection('submit');
  };

  const handleDeleteSession = (sessionId: string) => {
    setHistory((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSession?.id === sessionId) {
      setActiveSession(null);
    }
  };

  const handleClearHistory = () => {
    clearHistoryStorage();
    setHistory([]);
    setActiveSession(null);
  };

  const handleLoadDemoPitch = () => {
    setDraftPitch({
      ...DEMO_PITCHES[0],
      id: `pitch-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    setActiveSection('submit');
  };

  if (showOpening) {
    return (
      <div className={settings.reducedMotion || !settings.enableAnimations ? 'reduced-motion' : ''}>
        <OpeningExperience
          onEnter={() => setShowOpening(false)}
          reducedMotion={settings.reducedMotion || !settings.enableAnimations}
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex bg-[#080809] text-[#F5F1E8] ${
        settings.reducedMotion || !settings.enableAnimations ? 'reduced-motion' : ''
      }`}
    >
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        hasActiveSession={Boolean(activeSession)}
        demoMode={settings.demonstrationMode}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Institutional Bar */}
        <header className="no-print sticky top-0 z-30 bg-[#080809]/92 backdrop-blur-md border-b border-[#D4AF37]/20 px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#D4AF37]/25 text-[#F1DCA7]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-[#F5F1E8] truncate whitespace-nowrap">
              {SECTION_TITLES[activeSection]}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs text-[#929296] whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveSection('overview')}
              className="hover:text-[#F1DCA7] transition-colors"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('boardroom')}
              className="hover:text-[#F1DCA7] transition-colors"
            >
              Boardroom
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('directory')}
              className="hover:text-[#F1DCA7] transition-colors"
            >
              100 Agents
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className="hover:text-[#F1DCA7] transition-colors"
            >
              Reports
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('submit')}
              className="gold-metallic-btn px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              New Pitch
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-5 sm:px-8 lg:px-10 py-8">
          {activeSection === 'overview' && (
            <ExecutiveOverview
              history={history}
              activeSession={activeSession}
              onNavigate={setActiveSection}
              onOpenSession={handleReopenSession}
              onLoadDemoPitch={handleLoadDemoPitch}
            />
          )}

          {activeSection === 'submit' && (
            <SubmitPitch
              initialPitch={draftPitch}
              settings={settings}
              onPresentToBoardroom={handlePresentToBoardroom}
              onOpenDirectoryForCustom={() => setActiveSection('directory')}
            />
          )}

          {activeSection === 'boardroom' && (
            <LiveBoardroom
              session={activeSession}
              settings={settings}
              onCancelEvaluation={handleCancelEvaluation}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'directory' && (
            <AgentDirectory
              settings={settings}
              activeSession={activeSession}
              onUpdateCustomBoardroom={(ids) =>
                setSettings((prev) => ({ ...prev, customBoardroomIds: ids }))
              }
            />
          )}

          {activeSection === 'debate' && (
            <DebateChamber
              session={activeSession}
              settings={settings}
              onUpdateSession={handleUpdateActiveSession}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'shark-tank' && (
            <SharkTank activePitch={activeSession?.pitch || null} settings={settings} />
          )}

          {activeSection === 'evolution' && (
            <IdeaEvolution
              session={activeSession}
              settings={settings}
              onSessionComplete={(newSess) => {
                setActiveSession(newSess);
                upsertHistorySession(newSess);
              }}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'simulator' && (
            <FutureSimulator activePitch={activeSession?.pitch || null} settings={settings} />
          )}

          {activeSection === 'battle' && <PitchBattle settings={settings} />}

          {activeSection === 'reports' && (
            <ExecutiveReport
              session={activeSession}
              settings={settings}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'history' && (
            <PitchHistory
              history={history}
              onReopen={handleReopenSession}
              onDuplicate={handleDuplicatePitch}
              onDelete={handleDeleteSession}
              onClearAll={handleClearHistory}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={setSettings}
              onClearHistory={handleClearHistory}
            />
          )}

          {activeSection === 'about' && <AboutPage />}
        </main>

        {/* Global Required Footer */}
        <footer className="no-print border-t border-[#D4AF37]/15 px-5 sm:px-8 py-4 text-center text-xs tracking-[0.06em] text-[#929296]">
          THE BOARD 100 | Conceived &amp; Created by <span className="text-[#F1DCA7]">Kerissa Naicker</span>
        </footer>
      </div>
    </div>
  );
}
