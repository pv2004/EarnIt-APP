
export interface AppItem {
  id: string;
  name: string;
  icon: string; // Emoji or Lucide icon name
  color: string;
  locked: boolean;
  unlockExpiresAt: number | null; // Timestamp
}

export enum TaskCategory {
  PHYSICAL = 'PHYSICAL',
  MENTAL = 'MENTAL',
  READING = 'READING',
  OUTDOORS = 'OUTDOORS',
}

export interface Task {
  id: string;
  category: TaskCategory;
  description: string;
  durationSeconds: number;
  verificationMethod: 'AI_IMAGE' | 'AI_TEXT';
  prompt?: string; // Prompt for AI generation/verification
  xpReward: number;
}

export interface DailyStat {
  date: string; // YYYY-MM-DD
  tasksCompleted: number;
  minutesUnlocked: number;
}

export interface UserStats {
  scrollMinutesEarned: number;
  tasksCompleted: number;
  streakDays: number;
  xp: number;
  lastActiveDate: string;
  history: DailyStat[];
}

export interface RiddleResponse {
  question: string;
  answer: string;
  hint: string;
}

export interface VerificationResult {
  success: boolean;
  message: string;
}

export const INITIAL_TASKS: Task[] = [
  { id: '1', category: TaskCategory.MENTAL, description: 'Daily Riddle', durationSeconds: 60, verificationMethod: 'AI_TEXT', xpReward: 50 },
  { id: '2', category: TaskCategory.PHYSICAL, description: '10 Squats', durationSeconds: 60, verificationMethod: 'AI_IMAGE', prompt: 'Person doing squats or showing gym gear', xpReward: 100 },
  { id: '3', category: TaskCategory.PHYSICAL, description: 'Drink Water', durationSeconds: 30, verificationMethod: 'AI_IMAGE', prompt: 'A glass of water or water bottle', xpReward: 30 },
  { id: '4', category: TaskCategory.READING, description: 'Read 2 Pages', durationSeconds: 120, verificationMethod: 'AI_IMAGE', prompt: 'Open book or kindle', xpReward: 150 },
  { id: '5', category: TaskCategory.OUTDOORS, description: 'Touch Grass', durationSeconds: 60, verificationMethod: 'AI_IMAGE', prompt: 'Hand touching grass or nature view', xpReward: 200 },
];
