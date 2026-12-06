import type { AppSettings, EvaluationSession } from '../types/boardroom';

const HISTORY_STORAGE_KEY = 'the_board_100_pitch_history_v1';
const SETTINGS_STORAGE_KEY = 'the_board_100_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  defaultMode: 'executive',
  geminiModel: 'gemini-4-hydrogen',
  concurrency: 3,
  maxEvolutionRounds: 3,
  defaultApprovalTarget: 75,
  includeAppendixInReport: true,
  includeAssumptionsInReport: true,
  currency: 'ZAR',
  enableAnimations: true,
  reducedMotion: false,
  demonstrationMode: false,
  customBoardroomIds: [],
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      concurrency: Math.min(5, Math.max(1, Number(parsed.concurrency) || DEFAULT_SETTINGS.concurrency)),
      maxEvolutionRounds: Math.min(5, Math.max(1, Number(parsed.maxEvolutionRounds) || DEFAULT_SETTINGS.maxEvolutionRounds)),
      defaultApprovalTarget: Math.min(95, Math.max(40, Number(parsed.defaultApprovalTarget) || DEFAULT_SETTINGS.defaultApprovalTarget)),
      customBoardroomIds: Array.isArray(parsed.customBoardroomIds) ? parsed.customBoardroomIds : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Could not save settings to localStorage:', err);
  }
}

export function loadHistory(): EvaluationSession[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EvaluationSession[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(sessions: EvaluationSession[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions.slice(0, 40)));
  } catch (err) {
    console.warn('Could not persist pitch history to localStorage:', err);
  }
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}
