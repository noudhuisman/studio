import { GameState } from './types';

export const INITIAL_GAME_STATE: GameState = {
  round: 0,
  fundName: 'Pensioenfonds voor de koekebakkers',
  fundSettings: null,
  history: [],
  monthlyReports: [],
  regulatoryStrikes: 0,
  activeRegulatoryQuestion: null,
  lastRegulatoryEvaluation: null,
  finalScore: 0,
  scenarioMode: 'Predefined',
};

export const MAX_ROUNDS = 13;
export const MAX_STRIKES = 3;
