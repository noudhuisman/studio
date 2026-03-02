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
  roundScores: [],
};

export const MAX_ROUNDS = 13;
export const MAX_STRIKES = 3;
