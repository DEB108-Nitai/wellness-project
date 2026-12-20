import { api } from './client';

export type ProgramCode = 'STI' | 'TTI' | 'PTI';
export type CohortTiming = 'morning' | 'evening' | 'weekend';

export const PROGRAMS: Record<ProgramCode, { name: string; short: string }> = {
  TTI: { name: 'Transcendental Therapeutic Intervention', short: 'Transcendental (TTI)' },
  STI: { name: 'Sonic Therapeutic Intervention', short: 'Sonic (STI)' },
  PTI: { name: 'Philosophical Therapeutic Intervention', short: 'Philosophical (PTI)' },
};

/** Must match ChallengeService::STRUGGLES on the server. */
export const STRUGGLES = [
  'Overthinking & Procrastination',
  'Screen Addiction / Doomscrolling',
  'Stress & Anxiety',
  'Restless Sleep / Late Nights',
  'Lack of Spiritual Grounding',
  'Emotional Reactivity',
] as const;

export interface RegistrationInput {
  /** One or more programs; each becomes its own registration. */
  programs: ProgramCode[];
  name: string;
  email: string;
  phone: string;
  age: number;
  /** One line (owner, 2026-12-20); replaced City + Country. */
  address: string;
  cohortTiming: CohortTiming;
  struggles: string[];
  primaryGoal?: string;
  consent: boolean;
  /** Honeypot (must stay empty) and how long the form was open (ms), for bot protection. */
  website: string;
  formElapsedMs: number;
}

export interface Registration {
  ref: string;
  program: ProgramCode;
  programName: string;
  status: 'registered' | 'confirmed' | 'waitlisted' | 'completed' | 'cancelled';
  cohortTiming: CohortTiming;
  createdAt: string;
}

export const challengeApi = {
  /** The answer is the same for a new and an already-registered email; details go to the inbox. */
  register: (input: RegistrationInput) => api.post<{ message: string }>('/challenge/registrations', input),
  mine: () => api.get<Registration[]>('/challenge/my-registrations'),
};
