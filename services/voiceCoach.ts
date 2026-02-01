
export type CoachIntent = 
  | 'OPEN_DASHBOARD'
  | 'NEW_SESSION'
  | 'EXPLAIN_VISUALLY'
  | 'LOWER_LEVEL'
  | 'HIGHER_LEVEL'
  | 'STOP_AUDIO'
  | 'GENERATE_QUIZ'
  | 'GENERATE_CARDS'
  | 'GENERAL_QUERY'
  | 'UNKNOWN';

export const VoiceCoachService = {
  analyzeIntent: (transcript: string): CoachIntent => {
    const text = transcript.toLowerCase();

    // Navigation
    if (text.includes('progress') || text.includes('dashboard') || text.includes('stats')) return 'OPEN_DASHBOARD';
    if (text.includes('new session') || text.includes('start over') || text.includes('upload')) return 'NEW_SESSION';

    // Adaptation Control
    if (text.includes('don\'t understand') || text.includes('too hard') || text.includes('simpler') || text.includes('easier')) return 'LOWER_LEVEL';
    if (text.includes('more detail') || text.includes('go deeper') || text.includes('harder')) return 'HIGHER_LEVEL';
    
    // Tools
    if ((text.includes('visual') || text.includes('diagram') || text.includes('picture') || text.includes('draw')) && text.includes('explain')) return 'EXPLAIN_VISUALLY';
    if (text.includes('quiz') || text.includes('test me')) return 'GENERATE_QUIZ';
    if (text.includes('flashcard') || text.includes('cards')) return 'GENERATE_CARDS';

    // System
    if (text.includes('stop talking') || text.includes('quiet') || text.includes('silence')) return 'STOP_AUDIO';

    // Fallback to General Chat if it's a question
    if (text.includes('what') || text.includes('how') || text.includes('why') || text.includes('explain')) return 'GENERAL_QUERY';

    return 'UNKNOWN';
  }
};
