
import { GameState } from './types';

export const INITIAL_GAME_STATE: GameState = {
  round: 0,
  viewingRound: null,
  fundName: 'Pensioenfonds voor de koekebakkers',
  fundSettings: null,
  history: [],
  monthlyReports: [],
  regulatoryStrikes: 0,
  activeRegulatoryQuestion: null,
  lastRegulatoryEvaluation: null,
  totalScore: 100,
  scenarioMode: 'Predefined',
  timerMode: 'minutes',
  roundScores: [],
  user: null,
  teamId: null,
  teamName: null,
  gameSessionId: null,
  chairpersonId: null,
  defaultTimerMins: 5,
  pendingDecision: null,
  pendingMonthlyDecision: null,
  approvals: {},
  memberProfiles: {},
  transitionStep: 'none',
  localHideRegulatory: false,
  localHideCrisis: false,
  timeLeft: 300,
  isSyncing: true,
  viewingInterventionIndex: null,
  lastRoundCompletedAt: null
};

export const MAX_ROUNDS = 14; // Setup (1) + 12 Months (2-13) + Year Closing (14)
export const MAX_STRIKES = 3;
export const DEFAULT_ROUND_DURATION_MINS = 5;
