import type { GenerateMonthlyScenarioOutput } from "@/ai/flows/generate-monthly-scenario";

export type FinancieleOpzet = {
  regeling: 'SPR' | 'FPR';
  premie: number;
  pensioenDoelstelling: 'voorzichtig' | 'neutraal' | 'ambitieus';
  langlevenRisico: 'collectief' | 'individueel';
  schommelingen: 'gespreid' | 'individueel';
  beschermingsRendementPercentage: number;
};

export type RisicoBeleid = {
  jongeren: 'zeer defensief' | 'defensief' | 'neutraal' | 'offensief' | 'zeer offensief';
  middelbare: 'zeer defensief' | 'defensief' | 'neutraal' | 'offensief' | 'zeer offensief';
  ouderen: 'zeer defensief' | 'defensief' | 'neutraal' | 'offensief' | 'zeer offensief';
};

export type CommunicatieBeleid = {
  kanaal: 'digitaal' | 'post' | 'gemengd';
  begeleiding: 'weinig' | 'basis' | 'veel';
  personalisatie: 'weinig' | 'basis' | 'veel';
};

export type FundSettings = {
  financieleOpzet: FinancieleOpzet;
  risicoBeleid: RisicoBeleid;
  communicatieBeleid: CommunicatieBeleid;
};

export type Decision = {
  communicatieActie: string;
};

export type TimelineEvent = {
  round: number;
  title:string;
  description: string;
  type: 'report' | 'decision' | 'event' | 'regulatory' | 'score';
  score?: number;
  regulator?: 'DNB' | 'AFM';
};

export type RegulatoryQuestion = {
  body: 'DNB' | 'AFM';
  question: string;
};

export type ScenarioMode = 'AI' | 'Predefined';

export type RoundScore = {
  round: number;
  score: number;
  text: string;
  regulator?: 'DNB' | 'AFM';
};

export type GameState = {
  round: number; // 0: start, 1: setup, 2-13: months, 14: end, 15: game over
  viewingRound: number | null; // Null means active round, otherwise the round index being reviewed
  fundName: string;
  fundSettings: FundSettings | null;
  history: TimelineEvent[];
  monthlyReports: (GenerateMonthlyScenarioOutput & { decision: Decision | null })[];
  regulatoryStrikes: number;
  activeRegulatoryQuestion: RegulatoryQuestion | null;
  lastRegulatoryEvaluation: { isSatisfactory: boolean; evaluationResult: string } | null;
  totalScore: number;
  scenarioMode: ScenarioMode;
  roundScores: RoundScore[];
};
