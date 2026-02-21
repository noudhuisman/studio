import type { GenerateMonthlyScenarioOutput } from "@/ai/flows/generate-monthly-scenario";

export type FinancieleOpzet = {
  regeling: 'SPR' | 'FPR';
  premie: number;
  pensioenDoelstelling: 'ambitieus' | 'neutraal' | 'voorzichtig';
  langlevenRisico: 'collectief' | 'individueel';
  schommelingen: 'gespreid' | 'individueel';
};

export type RisicoBeleid = {
  jongeren: 'zeer offensief' | 'offensief' | 'neutraal';
  middelbare: 'offensief' | 'neutraal' | 'defensief';
  ouderen: 'neutraal' | 'defensief' | 'zeer defensief';
};

export type CommunicatieBeleid = {
  kanaal: 'digitaal' | 'post' | 'gemengd';
  begeleiding: 'veel' | 'weinig';
  personalisatie: 'veel' | 'weinig';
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
  title: string;
  description: string;
  type: 'report' | 'decision' | 'event' | 'regulatory';
};

export type RegulatoryQuestion = {
  body: 'DNB' | 'AFM';
  question: string;
};

export type ScenarioMode = 'AI' | 'Predefined';

export type GameState = {
  round: number; // 0: start, 1: setup, 2-13: months, 14: end, 15: game over
  fundName: string;
  fundSettings: FundSettings | null;
  history: TimelineEvent[];
  monthlyReports: (GenerateMonthlyScenarioOutput & { decision: Decision | null })[];
  regulatoryStrikes: number;
  activeRegulatoryQuestion: RegulatoryQuestion | null;
  lastRegulatoryEvaluation: { isSatisfactory: boolean; evaluationResult: string } | null;
  finalScore: number;
  scenarioMode: ScenarioMode;
};
