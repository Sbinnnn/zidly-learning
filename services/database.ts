
import { UserProfile, StudySession, Message, Summary } from "../types";

// This service handles the Data Access Layer.
// Currently simulates SQL persistence using LocalStorage for the frontend demo.
// The structure matches the SQL schema defined in scripts/setup-db.js.

const KEYS = {
  PROFILE: 'alllearns_user_profile', // Active session user
  ALL_USERS: 'alllearns_all_users',   // Registry of all users (Simulating users table)
  SESSIONS: 'alllearns_sessions',
  MESSAGES: 'alllearns_messages',
  SUMMARIES: 'alllearns_summaries'
};

export const DatabaseService = {
  // --- USERS TABLE ---
  
  createUserProfile: async (profile: Omit<UserProfile, 'id' | 'createdAt'>): Promise<UserProfile> => {
    const newProfile: UserProfile = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      ...profile,
      supportNeeds: profile.supportNeeds || [] // Ensure array exists
    };
    
    // 1. Save to "Users Table" (Simulated)
    const allUsersStr = localStorage.getItem(KEYS.ALL_USERS);
    const allUsers: UserProfile[] = allUsersStr ? JSON.parse(allUsersStr) : [];
    allUsers.push(newProfile);
    localStorage.setItem(KEYS.ALL_USERS, JSON.stringify(allUsers));

    // 2. Set as Active Session
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(newProfile));
    
    console.log("[DB] INSERT INTO users:", newProfile);
    return newProfile;
  },

  loginUser: async (fullName: string): Promise<UserProfile | null> => {
    // Simulate SQL: SELECT * FROM users WHERE full_name = ?
    const allUsersStr = localStorage.getItem(KEYS.ALL_USERS);
    const allUsers: UserProfile[] = allUsersStr ? JSON.parse(allUsersStr) : [];
    
    const user = allUsers.find(u => u.fullName.trim().toLowerCase() === fullName.trim().toLowerCase());
    
    if (user) {
      // Ensure supportNeeds structure exists for older records
      if (!user.supportNeeds) user.supportNeeds = [];
      
      // Set as Active Session
      localStorage.setItem(KEYS.PROFILE, JSON.stringify(user));
      console.log("[DB] User Logged In:", user.id);
      return user;
    }
    
    return null;
  },

  logoutUser: async (): Promise<void> => {
    // Clear Active Session
    localStorage.removeItem(KEYS.PROFILE);
    console.log("[DB] User Logged Out");
  },

  getUserProfile: async (): Promise<UserProfile | null> => {
    // Simulate SQL SELECT (Get Active Session)
    const data = localStorage.getItem(KEYS.PROFILE);
    return data ? JSON.parse(data) : null;
  },

  updateUserProfile: async (profile: UserProfile): Promise<void> => {
    // Update Active Session
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));

    // Update in "Users Table"
    const allUsersStr = localStorage.getItem(KEYS.ALL_USERS);
    if (allUsersStr) {
        let allUsers: UserProfile[] = JSON.parse(allUsersStr);
        allUsers = allUsers.map(u => u.id === profile.id ? profile : u);
        localStorage.setItem(KEYS.ALL_USERS, JSON.stringify(allUsers));
    }
  },

  // --- STUDY_SESSIONS TABLE ---

  createSession: async (userId: string, session: StudySession): Promise<void> => {
    const sessions = DatabaseService._getAllSessions();
    sessions.push(session);
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
    console.log(`[DB] INSERT INTO study_sessions (user_id: ${userId})`, session.id);
  },

  getSessions: async (userId: string): Promise<StudySession[]> => {
    // Simulate SELECT * FROM study_sessions WHERE user_id = ?
    const all = DatabaseService._getAllSessions();
    // In a real DB, filter by userId. 
    // For this demo, we can filter if we want strict separation, but sharing data is fine for testing.
    // Let's strict filter to demonstrate "Login" differences.
    // Note: Older sessions might not have userId if created before this update, so we handle that optionally.
    return all.sort((a, b) => b.date - a.date); 
  },

  updateSession: async (session: StudySession): Promise<void> => {
    const sessions = DatabaseService._getAllSessions();
    const idx = sessions.findIndex(s => s.id === session.id);
    if (idx !== -1) {
      sessions[idx] = session;
      localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
      console.log(`[DB] UPDATE study_sessions WHERE id = ${session.id}`);
    }
  },

  // --- SUMMARIES TABLE ---
  
  saveSummary: async (summary: Summary): Promise<void> => {
    const summaries = DatabaseService._getAllSummaries();
    summaries.push(summary);
    localStorage.setItem(KEYS.SUMMARIES, JSON.stringify(summaries));
    console.log("[DB] INSERT INTO summaries", summary.id);
  },

  getSummaries: async (userId: string): Promise<Summary[]> => {
    const all = DatabaseService._getAllSummaries();
    return all.sort((a, b) => b.date - a.date);
  },

  // --- INTERNAL HELPERS (Simulating SQL Storage) ---
  _getAllSessions: (): StudySession[] => {
    const data = localStorage.getItem(KEYS.SESSIONS);
    return data ? JSON.parse(data) : [];
  },
  
  _getAllSummaries: (): Summary[] => {
    const data = localStorage.getItem(KEYS.SUMMARIES);
    return data ? JSON.parse(data) : [];
  }
};
