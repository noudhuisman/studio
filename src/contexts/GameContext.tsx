
"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import { GameState, FundSettings, TimelineEvent, RegulatoryQuestion, ScenarioMode, TimerMode, RoundScore, StoredMonthlyReport, TransitionStep } from '@/lib/types';
import { INITIAL_GAME_STATE, MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { User, signOut } from 'firebase/auth';
import { useFirestore, useUser, useAuth } from '@/firebase';
import { doc, onSnapshot, updateDoc, serverTimestamp, arrayUnion, deleteField } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const sanitizeData = (data: any): any => {
  if (Array.isArray(data)) {
    return data.map(v => (v && typeof v === 'object') ? sanitizeData(v) : v).filter(v => v !== undefined);
  } else if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data)
        .filter(([_, v]) => v !== undefined)
        .map(([k, v]) => [k, v && typeof v === 'object' ? sanitizeData(v) : v])
    );
  }
  return data;
};

const getSecondsUntilMidnight = () => {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    return Math.floor((midnight.getTime() - now.getTime()) / 1000);
};

interface GameContextType {
  gameState: GameState;
  startGame: () => void;
  setFundSettings: (settings: FundSettings) => void;
  addMonthlyReport: (report: GenerateMonthlyScenarioOutput, round: number) => void;
  advanceRound: () => void;
  addHistoryEvent: (event: Partial<TimelineEvent> & { title: string; description: string; type: TimelineEvent['type'] }) => void;
  addRoundScore: (round: number, score: number, text: string, regulator?: 'DNB' | 'AFM') => void;
  openRegulatoryQuestion: (question: RegulatoryQuestion) => void;
  answerRegulatoryQuestion: (isSatisfactory: boolean, evaluation: string, questionText?: string, playerAnswer?: string) => void;
  closeRegulatoryModal: () => void;
  resetGame: () => void;
  logout: () => Promise<void>;
  setScenarioMode: (mode: ScenarioMode) => void;
  setViewingRound: (round: number | null) => void;
  setViewingIntervention: (index: number | null) => void;
  setUser: (user: User | null) => void;
  setTeam: (teamId: string, teamName: string, scenarioMode?: ScenarioMode) => void;
  setGameSession: (sessionId: string) => void;
  setChairperson: (userId: string) => void;
  updateTeamName: (newName: string) => void;
  updatePendingDecision: (decision: any) => void;
  updatePendingMonthlyDecision: (decision: any) => void;
  toggleApproval: () => void;
  setLocalHideRegulatory: (hidden: boolean) => void;
  setLocalHideCrisis: (hidden: boolean) => void;
  setTransitionStep: (step: TransitionStep) => void;
  failRoundByTimeout: () => void;
  leaveTeam: () => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [gameState, setGameState] = useState<GameState>({ ...INITIAL_GAME_STATE });
  const { user: firebaseUser } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const savedTeamId = localStorage.getItem('pm_teamId');
    const savedTeamName = localStorage.getItem('pm_teamName');
    const savedScenarioMode = localStorage.getItem('pm_scenarioMode') as ScenarioMode;
    const savedSessionId = localStorage.getItem('pm_sessionId');

    if (savedTeamId && savedTeamName) {
      setGameState(prev => ({
        ...prev,
        teamId: savedTeamId,
        teamName: savedTeamName,
        scenarioMode: savedScenarioMode || 'Predefined',
        gameSessionId: savedSessionId
      }));
    }
  }, []);

  useEffect(() => {
    setGameState(prev => ({ ...prev, user: firebaseUser }));
  }, [firebaseUser]);

  useEffect(() => {
    const shouldTimerRun = 
        gameState.timerMode !== 'none' &&
        gameState.round >= 2 && 
        gameState.round <= 14 && 
        !gameState.viewingRound && 
        gameState.viewingInterventionIndex === null &&
        gameState.transitionStep === 'none' &&
        gameState.gameSessionId !== null &&
        (!gameState.localHideCrisis || gameState.round !== 7);

    if (shouldTimerRun) {
      if (!timerRef.current) {
        if (gameState.timerMode === 'daily') {
            setGameState(prev => ({ ...prev, timeLeft: getSecondsUntilMidnight() }));
        }

        timerRef.current = setInterval(() => {
          setGameState(prev => {
            if (prev.timeLeft <= 0) return prev;
            if (prev.timerMode === 'daily') {
                return { ...prev, timeLeft: getSecondsUntilMidnight() };
            }
            return { ...prev, timeLeft: prev.timeLeft - 1 };
          });
        }, 1000);
      }
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (gameState.transitionStep !== 'none' || gameState.round < 2) {
          if (gameState.timerMode === 'daily') {
              setGameState(prev => ({ ...prev, timeLeft: getSecondsUntilMidnight() }));
          } else if (gameState.timerMode === 'minutes') {
              setGameState(prev => ({ ...prev, timeLeft: prev.defaultTimerMins * 60 }));
          }
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameState.round, gameState.viewingRound, gameState.viewingInterventionIndex, gameState.transitionStep, gameState.gameSessionId, gameState.defaultTimerMins, gameState.timerMode, gameState.localHideCrisis]);

  useEffect(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) {
        setGameState(prev => ({ ...prev, isSyncing: false }));
        return;
    }

    setGameState(prev => ({ ...prev, isSyncing: true }));

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const unsubscribe = onSnapshot(
      sessionRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setGameState(prev => {
            const oldQuestionText = prev.activeRegulatoryQuestion?.question;
            const newQuestionText = data.activeRegulatoryQuestion?.question;
            const questionTextChanged = oldQuestionText !== newQuestionText;

            const oldEvalStr = JSON.stringify(prev.lastRegulatoryEvaluation);
            const newEvalStr = JSON.stringify(data.lastRegulatoryEvaluation);
            const evalChanged = oldEvalStr !== newEvalStr;
            
            let nextHideReg = prev.localHideRegulatory;
            
            if (questionTextChanged && data.activeRegulatoryQuestion) {
                nextHideReg = true;
            } 
            else if (evalChanged || (questionTextChanged && !data.activeRegulatoryQuestion)) {
                nextHideReg = false;
            }

            // Reset hide crisis when moving into or out of round 7
            let nextHideCrisis = prev.localHideCrisis;
            if (data.currentRoundNumber === 7 && prev.round !== 7) {
                nextHideCrisis = false;
            }

            return {
              ...prev,
              round: data.currentRoundNumber ?? prev.round,
              pendingDecision: data.pendingDecision ?? null,
              pendingMonthlyDecision: data.pendingMonthlyDecision ?? null,
              approvals: data.approvals || {},
              fundSettings: data.fundSettings || prev.fundSettings,
              status: data.status || prev.status,
              history: data.history || [],
              monthlyReports: data.monthlyReports || [],
              roundScores: data.roundScores || [],
              totalScore: data.totalScore ?? prev.totalScore,
              regulatoryStrikes: data.regulatoryStrikes ?? prev.regulatoryStrikes,
              activeRegulatoryQuestion: data.activeRegulatoryQuestion || null,
              lastRegulatoryEvaluation: data.lastRegulatoryEvaluation || null,
              transitionStep: data.transitionStep || 'none',
              lastRoundCompletedAt: data.lastRoundCompletedAt || null,
              localHideRegulatory: nextHideReg,
              localHideCrisis: nextHideCrisis,
              isSyncing: false
            };
          });
        }
      },
      async (serverError) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: sessionRef.path,
          operation: 'get'
        }));
      }
    );

    const teamRef = doc(db, 'teams', gameState.teamId);
    const unsubscribeTeam = onSnapshot(
      teamRef, 
      (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.data();
            setGameState(prev => ({
                ...prev,
                memberProfiles: data.memberProfiles || {},
                scenarioMode: data.scenarioMode || prev.scenarioMode,
                timerMode: data.timerMode || 'minutes',
                chairpersonId: data.chairpersonId || null,
                teamName: data.name || prev.teamName,
                defaultTimerMins: data.defaultTimerMins || 5
            }));
        }
      },
      async (serverError) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: teamRef.path,
          operation: 'get'
        }));
      }
    );

    return () => {
        unsubscribe();
        unsubscribeTeam();
    };
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const setUser = useCallback((user: User | null) => {
    setGameState(prev => ({ ...prev, user }));
  }, []);

  const setTeam = useCallback((teamId: string, teamName: string, scenarioMode?: ScenarioMode) => {
    if (!teamId) {
        localStorage.removeItem('pm_teamId');
        localStorage.removeItem('pm_teamName');
        localStorage.removeItem('pm_scenarioMode');
        setGameState(prev => ({ ...prev, teamId: null, teamName: null, gameSessionId: null }));
        return;
    }
    localStorage.setItem('pm_teamId', teamId);
    localStorage.setItem('pm_teamName', teamName);
    if (scenarioMode) localStorage.setItem('pm_scenarioMode', scenarioMode);
    
    setGameState(prev => ({ 
      ...prev, 
      teamId, 
      teamName, 
      scenarioMode: scenarioMode || prev.scenarioMode,
      isSyncing: true
    }));
  }, []);

  const setGameSession = useCallback((sessionId: string) => {
    if (!sessionId) {
        localStorage.removeItem('pm_sessionId');
        setGameState(prev => ({ ...prev, gameSessionId: null }));
        return;
    }
    localStorage.setItem('pm_sessionId', sessionId);
    setGameState(prev => ({ ...prev, gameSessionId: sessionId, isSyncing: true }));
  }, []);

  const setChairperson = useCallback((userId: string) => {
    if (!db || !gameState.teamId) return;
    const teamRef = doc(db, 'teams', gameState.teamId);
    updateDoc(teamRef, { chairpersonId: userId })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: teamRef.path,
          operation: 'update',
          requestResourceData: { chairpersonId: userId }
        }));
      });
  }, [db, gameState.teamId]);

  const updateTeamName = useCallback((newName: string) => {
    if (!db || !gameState.teamId || !newName.trim()) return;
    const teamRef = doc(db, 'teams', gameState.teamId);
    updateDoc(teamRef, { name: newName.trim() })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: teamRef.path,
          operation: 'update',
          requestResourceData: { name: newName }
        }));
      });
  }, [db, gameState.teamId]);

  const setViewingRound = useCallback((round: number | null) => {
    setGameState(prev => ({ ...prev, viewingRound: round, viewingInterventionIndex: null }));
  }, []);

  const setViewingIntervention = useCallback((index: number | null) => {
    setGameState(prev => ({ ...prev, viewingInterventionIndex: index, viewingRound: null }));
  }, []);

  const updatePendingDecision = useCallback((decision: any) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    
    const currentStr = JSON.stringify(gameState.pendingDecision);
    const sanitized = sanitizeData(decision);
    const newStr = JSON.stringify(sanitized);
    
    if (currentStr === newStr) return;

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, {
        pendingDecision: sanitized,
        approvals: {} 
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { pendingDecision: sanitized, approvals: {} }
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.pendingDecision]);

  const updatePendingMonthlyDecision = useCallback((decision: any) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    
    const currentStr = JSON.stringify(gameState.pendingMonthlyDecision);
    const sanitized = sanitizeData(decision);
    const newStr = JSON.stringify(sanitized);
    
    if (currentStr === newStr) return;

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, {
        pendingMonthlyDecision: sanitized,
        approvals: {} 
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { pendingMonthlyDecision: sanitized, approvals: {} }
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.pendingMonthlyDecision]);

  const toggleApproval = useCallback(() => {
    if (!db || !gameState.user || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const currentStatus = gameState.approvals[gameState.user.uid] || false;
    
    updateDoc(sessionRef, {
        [`approvals.${gameState.user.uid}`]: !currentStatus
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { [`approvals.${gameState.user!.uid}`]: !currentStatus }
      }));
    });
  }, [db, gameState.user, gameState.teamId, gameState.gameSessionId, gameState.approvals]);

  const addHistoryEvent = useCallback((event: Partial<TimelineEvent> & { title: string; description: string; type: TimelineEvent['type'] }) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const approvers = Object.entries(gameState.memberProfiles)
        .filter(([uid, _]) => gameState.approvals[uid] || uid === gameState.chairpersonId)
        .map(([uid, _]) => gameState.memberProfiles[uid]?.displayName || "Onbekend");
    
    const nonApproversCount = Object.keys(gameState.memberProfiles).length - approvers.length;
    const nonApprovers = Object.entries(gameState.memberProfiles)
        .filter(([uid, _]) => !gameState.approvals[uid] && uid !== gameState.chairpersonId)
        .map(([_, profile]) => profile.displayName);

    const consensusPenalty = -nonApproversCount;
    const totalScoreChange = (event.score || 0) + consensusPenalty;

    const historyEvent: TimelineEvent = {
        round: event.round || gameState.round, 
        ...event,
        score: event.score || 0,
        consensusPenalty,
        totalScoreChange,
        approvers: event.approvers || approvers,
        nonApprovers: event.nonApprovers || nonApprovers
    } as TimelineEvent;

    updateDoc(sessionRef, {
        history: arrayUnion(historyEvent),
        totalScore: gameState.totalScore + totalScoreChange
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { history: historyEvent }
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.round, gameState.totalScore, gameState.approvals, gameState.memberProfiles, gameState.chairpersonId]);

  const addRoundScore = useCallback((round: number, score: number, text: string, regulator?: 'DNB' | 'AFM') => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    if (gameState.roundScores.some(rs => rs.round === round && rs.regulator === regulator)) return;

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const newScore: RoundScore = { round, score, text, regulator };

    updateDoc(sessionRef, {
        roundScores: arrayUnion(newScore)
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.roundScores]);

  const setScenarioMode = useCallback((mode: ScenarioMode) => {
    if (!db || !gameState.teamId) return;
    updateDoc(doc(db, 'teams', gameState.teamId), { scenarioMode: mode });
  }, [db, gameState.teamId]);

  const startGame = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { 
        currentRoundNumber: 1, 
        status: 'InProgress',
        teamName: gameState.teamName,
        totalScore: 100,
        regulatoryStrikes: 0,
        history: [],
        roundScores: [],
        monthlyReports: [],
        transitionStep: 'intro',
        startedAt: serverTimestamp(),
        pendingDecision: null,
        pendingMonthlyDecision: null,
        approvals: {},
        lastRoundCompletedAt: null
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.teamName]);

  const setFundSettings = useCallback((settings: FundSettings) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const approvers = Object.entries(gameState.memberProfiles)
        .filter(([uid, _]) => gameState.approvals[uid] || uid === gameState.chairpersonId)
        .map(([uid, _]) => gameState.memberProfiles[uid]?.displayName || "Onbekend");
    
    const nonApproversCount = Object.keys(gameState.memberProfiles).length - approvers.length;
    const nonApprovers = Object.entries(gameState.memberProfiles)
        .filter(([uid, _]) => !gameState.approvals[uid] && uid !== gameState.chairpersonId)
        .map(([_, profile]) => profile.displayName);

    const consensusPenalty = -nonApproversCount;

    const setupEvent: TimelineEvent = {
        round: 1,
        title: "Inrichting Pensioenfonds",
        description: `Het bestuur heeft de fundamenten gelegd. Regeling: ${settings.financieleOpzet.regeling}, Ambitie: ${settings.financieleOpzet.pensioenAmbitie}, Renteafdekking: ${settings.financieleOpzet.beschermingsRendementPercentage}%. Ambitie: "${settings.financieleOpzet.ambitieTekst}"`,
        type: 'decision',
        score: 0,
        consensusPenalty,
        totalScoreChange: consensusPenalty,
        approvers,
        nonApprovers
    };

    updateDoc(sessionRef, { 
        currentRoundNumber: 2, 
        fundSettings: settings,
        pendingDecision: null,
        pendingMonthlyDecision: null,
        approvals: {},
        transitionStep: 'intro',
        history: arrayUnion(setupEvent),
        totalScore: gameState.totalScore + consensusPenalty,
        lastRoundCompletedAt: serverTimestamp()
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.totalScore, gameState.memberProfiles, gameState.approvals, gameState.chairpersonId]);

  const addMonthlyReport = useCallback((report: GenerateMonthlyScenarioOutput, round: number) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const storedReport: StoredMonthlyReport = {
      ...report,
      round
    };

    updateDoc(sessionRef, {
        monthlyReports: arrayUnion(storedReport)
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const advanceRound = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const isLastAction = gameState.round === MAX_ROUNDS; 
    const nextRound = isLastAction ? 15 : gameState.round + 1;
    
    let startStep: TransitionStep = 'intro';
    if (nextRound > 2 && nextRound <= 14) startStep = 'evaluation';
    if (nextRound > 14) startStep = 'none';

    const updateData: any = { 
        currentRoundNumber: nextRound, 
        approvals: {}, 
        pendingDecision: null,
        pendingMonthlyDecision: null,
        transitionStep: startStep,
        lastRoundCompletedAt: serverTimestamp()
    };

    if (isLastAction) {
      updateData.status = 'Completed';
      updateData.finalScore = gameState.totalScore;
      updateData.teamName = gameState.teamName;
      updateData.completedAt = serverTimestamp();
    }

    updateDoc(sessionRef, updateData).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.round, gameState.totalScore, gameState.teamName]);
  
  const openRegulatoryQuestion = useCallback((question: RegulatoryQuestion) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    updateDoc(sessionRef, {
        activeRegulatoryQuestion: question,
        lastRegulatoryEvaluation: null
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const answerRegulatoryQuestion = useCallback((isSatisfactory: boolean, evaluation: string, questionText?: string, playerAnswer?: string) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const newStrikes = isSatisfactory ? gameState.regulatoryStrikes : gameState.regulatoryStrikes + 1;
    const isGameOver = newStrikes >= MAX_STRIKES;
    
    const updateData: any = {
        regulatoryStrikes: newStrikes,
        activeRegulatoryQuestion: null,
        lastRegulatoryEvaluation: { isSatisfactory, evaluationResult: evaluation }
    };

    if (isGameOver) {
        updateData.status = 'GameOver';
        updateData.finalScore = gameState.totalScore; 
        updateData.teamName = gameState.teamName;
        updateData.completedAt = serverTimestamp();
        updateData.currentRoundNumber = 16;
    }

    updateDoc(sessionRef, updateData).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.regulatoryStrikes, gameState.totalScore, gameState.teamName]);
  
  const closeRegulatoryModal = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    updateDoc(sessionRef, {
        activeRegulatoryQuestion: null,
        lastRegulatoryEvaluation: null
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const failRoundByTimeout = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const nextRound = gameState.round === 14 ? 15 : gameState.round + 1;
    const newStrikes = gameState.regulatoryStrikes + 1;
    const isGameOver = newStrikes >= MAX_STRIKES;
    const baseScore = -10;
    
    const approvers = Object.entries(gameState.memberProfiles)
        .filter(([uid, _]) => gameState.approvals[uid] || uid === gameState.chairpersonId)
        .map(([uid, _]) => gameState.memberProfiles[uid]?.displayName || "Onbekend");
    
    const nonApproversCount = Object.keys(gameState.memberProfiles).length - approvers.length;
    const consensusPenalty = -nonApproversCount;
    const totalScoreChange = baseScore + consensusPenalty;

    const timeoutEvent: TimelineEvent = {
        round: gameState.round,
        title: `Interventie AFM: Besluiteloosheid`,
        description: `De AFM heeft een officiële aanwijzing gegeven omdat het bestuur niet binnen de gestelde tijd tot een besluit kon komen. Dit wordt gezien als een ernstig gebrek aan beheersing.`,
        type: 'regulatory',
        regulator: 'AFM',
        score: baseScore,
        consensusPenalty,
        totalScoreChange,
        question: "Geen besluit genomen binnen de tijd.",
        answer: "Geen antwoord gegeven.",
        isSatisfactory: false,
        evaluationResult: "De AFM grijpt in: het bestuur is niet in staat gebleken om tijdig tot een gezamenlijk besluit te komen."
    };

    let startStep: TransitionStep = 'intro';
    if (nextRound > 2 && nextRound <= 14) startStep = 'evaluation';
    if (nextRound > 14) startStep = 'none';

    const updateData: any = {
        currentRoundNumber: nextRound,
        regulatoryStrikes: newStrikes,
        totalScore: gameState.totalScore + totalScoreChange,
        history: arrayUnion(timeoutEvent),
        lastRegulatoryEvaluation: { 
            isSatisfactory: false, 
            evaluationResult: "De AFM grijpt in: het bestuur is niet in staat gebleken om tijdig tot een gezamenlijk besluit te komen. Dit schaadt het vertrouwen van de deelnemers." 
        },
        pendingDecision: null,
        pendingMonthlyDecision: null,
        approvals: {},
        transitionStep: startStep,
        lastRoundCompletedAt: serverTimestamp()
    };

    if (isGameOver) {
        updateData.status = 'GameOver';
        updateData.finalScore = gameState.totalScore + totalScoreChange;
        updateData.teamName = gameState.teamName;
        updateData.completedAt = serverTimestamp();
        updateData.currentRoundNumber = 16;
    }

    updateDoc(sessionRef, updateData).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update'
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.round, gameState.regulatoryStrikes, gameState.totalScore, gameState.teamName, gameState.memberProfiles, gameState.approvals, gameState.chairpersonId]);

  const resetGame = useCallback(() => {
    localStorage.removeItem('pm_sessionId');
    setGameState(prev => ({ 
        ...prev, 
        gameSessionId: null,
        round: 0,
        status: 'Lobby',
        history: [],
        monthlyReports: [],
        totalScore: 100,
        regulatoryStrikes: 0,
        activeRegulatoryQuestion: null,
        lastRegulatoryEvaluation: null,
        viewingRound: null,
        viewingInterventionIndex: null,
        pendingDecision: null,
        pendingMonthlyDecision: null,
        approvals: {},
        transitionStep: 'none',
        lastRoundCompletedAt: null,
        timeLeft: prev.timerMode === 'daily' ? getSecondsUntilMidnight() : prev.defaultTimerMins * 60
    }));
  }, []);

  const setTransitionStep = useCallback((step: TransitionStep) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { transitionStep: step })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: sessionRef.path,
          operation: 'update'
        }));
      });
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const leaveTeam = useCallback(async () => {
    if (!db || !gameState.user || !gameState.teamId) return;
    try {
      const teamRef = doc(db, 'teams', gameState.teamId);
      const userRef = doc(db, 'users', gameState.user.uid);
      
      await updateDoc(teamRef, {
        [`members.${gameState.user.uid}`]: deleteField(),
        [`memberProfiles.${gameState.user.uid}`]: deleteField()
      });
      
      await updateDoc(userRef, { teamId: null });
      
      setTeam("", "");
      setGameSession("");
    } catch (e) {
      console.error("Fout bij verlaten team:", e);
    }
  }, [db, gameState.user, gameState.teamId, setTeam, setGameSession]);

  const logout = useCallback(async () => {
    try {
        await signOut(auth);
        localStorage.clear();
        setGameState({ ...INITIAL_GAME_STATE, user: null, isSyncing: false });
    } catch (e) {
        console.error("Fout bij uitloggen:", e);
    }
  }, [auth]);

  const setLocalHideRegulatory = useCallback((hidden: boolean) => {
    setGameState(prev => ({ ...prev, localHideRegulatory: hidden }));
  }, []);

  const setLocalHideCrisis = useCallback((hidden: boolean) => {
    setGameState(prev => ({ ...prev, localHideCrisis: hidden }));
  }, []);

  const value = useMemo(() => ({
    gameState,
    startGame,
    setFundSettings,
    addMonthlyReport,
    advanceRound,
    addHistoryEvent,
    addRoundScore,
    openRegulatoryQuestion,
    answerRegulatoryQuestion,
    closeRegulatoryModal,
    resetGame,
    logout,
    setScenarioMode,
    setViewingRound,
    setViewingIntervention,
    setUser,
    setTeam,
    setGameSession,
    setChairperson,
    updateTeamName,
    updatePendingDecision,
    updatePendingMonthlyDecision,
    toggleApproval,
    setLocalHideRegulatory,
    setLocalHideCrisis,
    setTransitionStep,
    failRoundByTimeout,
    leaveTeam
  }), [
    gameState,
    startGame,
    setFundSettings,
    addMonthlyReport,
    advanceRound,
    addHistoryEvent,
    addRoundScore,
    openRegulatoryQuestion,
    answerRegulatoryQuestion,
    closeRegulatoryModal,
    resetGame,
    logout,
    setScenarioMode,
    setViewingRound,
    setViewingIntervention,
    setUser,
    setTeam,
    setGameSession,
    setChairperson,
    updateTeamName,
    updatePendingDecision,
    updatePendingMonthlyDecision,
    toggleApproval,
    setLocalHideRegulatory,
    setLocalHideCrisis,
    setTransitionStep,
    failRoundByTimeout,
    leaveTeam
  ]);

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
