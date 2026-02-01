
import { StudySession, Summary, TextLevelMap, CognitiveLevel, UserSettings } from '../types';

const KEYS = {
  SESSIONS: 'alllearns_sessions',
  SUMMARIES: 'alllearns_summaries',
  TEXT_LEVELS: 'alllearns_text_levels',
  SETTINGS: 'alllearns_settings'
};

export const Storage = {
  saveSessions: (sessions: StudySession[]) => {
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  },
  getSessions: (): StudySession[] => {
    const data = localStorage.getItem(KEYS.SESSIONS);
    return data ? JSON.parse(data) : [];
  },
  saveSummaries: (summaries: Summary[]) => {
    localStorage.setItem(KEYS.SUMMARIES, JSON.stringify(summaries));
  },
  getSummaries: (): Summary[] => {
    const data = localStorage.getItem(KEYS.SUMMARIES);
    return data ? JSON.parse(data) : [];
  },
  saveTextLevel: (text: string, level: CognitiveLevel) => {
    const map = Storage.getTextLevels();
    map[text.trim().toLowerCase()] = level;
    localStorage.setItem(KEYS.TEXT_LEVELS, JSON.stringify(map));
  },
  getTextLevel: (text: string): CognitiveLevel | null => {
    const map = Storage.getTextLevels();
    const val = map[text.trim().toLowerCase()];
    return val !== undefined ? val : null;
  },
  getTextLevels: (): TextLevelMap => {
    const data = localStorage.getItem(KEYS.TEXT_LEVELS);
    return data ? JSON.parse(data) : {};
  },
  saveSettings: (settings: UserSettings) => {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },
  getSettings: (): UserSettings => {
    const data = localStorage.getItem(KEYS.SETTINGS);
    return data ? JSON.parse(data) : { explainItBackEnabled: true };
  }
};
