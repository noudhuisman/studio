
import type { GenerateMonthlyScenarioOutput } from "@/ai/flows/generate-monthly-scenario";
import { User } from "firebase/auth";

export type FinancieleOpzet = {
  regeling: 'SPR' | 'FPR';
  premie: number;
  pensioenAmbitie: 'voorzichtig' | 'neutraal' | 'ambitieus';
  ambitieTekst: string;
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
  title: string;
  description: string;
  type: 'report' | 'decision' | 'event' | 'regulatory' | 'score';
  score?: number;
  consensusPenalty?: number;
  totalScoreChange?: number;
  regulator?: 'DNB' | 'AFM';
  approvers?: string[];
  nonApprovers?: string[];
  // Review fields for interventions
  question?: string;
  answer?: string;
  isSatisfactory?: boolean;
  evaluationResult?: string;
};

export type RegulatoryQuestion = {
  body: 'DNB' | 'AFM';
  question: string;
};

export type ScenarioMode = 'AI' | 'Predefined';
export type TimerMode = 'minutes' | 'daily' | 'none';

export type RoundScore = {
  round: number;
  score: number;
  text: string;
  regulator?: 'DNB' | 'AFM';
};

export type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: any;
  roundNumber: number;
};

export type StoredMonthlyReport = GenerateMonthlyScenarioOutput & {
  round: number;
  decision?: Decision | null;
};

export type TransitionStep = 'evaluation' | 'intro' | 'none';

export type GameState = {
  round: number; 
  viewingRound: number | null; 
  viewingInterventionIndex: number | null;
  fundName: string;
  fundSettings: FundSettings | null;
  history: TimelineEvent[];
  monthlyReports: StoredMonthlyReport[];
  regulatoryStrikes: number;
  activeRegulatoryQuestion: RegulatoryQuestion | null;
  lastRegulatoryEvaluation: { isSatisfactory: boolean; evaluationResult: string } | null;
  totalScore: number;
  scenarioMode: ScenarioMode;
  timerMode: TimerMode;
  roundScores: RoundScore[];
  // Team properties
  user: User | null;
  teamId: string | null;
  teamName: string | null;
  gameSessionId: string | null;
  chairpersonId: string | null;
  defaultTimerMins: number;
  // Session Sync Properties
  pendingDecision: any;
  pendingMonthlyDecision: any;
  approvals: Record<string, boolean>;
  memberProfiles: Record<string, { displayName: string; email: string }>;
  transitionStep: TransitionStep;
  lastRoundCompletedAt: any;
  // Local (non-synced) UI state
  localHideRegulatory: boolean;
  localHideCrisis: boolean;
  timeLeft: number;
  isSyncing: boolean;
};
