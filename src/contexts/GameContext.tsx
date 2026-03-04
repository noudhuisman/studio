"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect, useRef, useMemo } from 'react';
import { GameState, FundSettings, TimelineEvent, RegulatoryQuestion, ScenarioMode, RoundScore } from '@/lib/types';
import { INITIAL_GAME_STATE, MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { User, signOut } from 'firebase/auth';
import { useFirestore, useUser, useAuth } from '@/firebase';
import { doc, onSnapshot, updateDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { notifyTeamOfNewRoundAction } from '@/app/actions';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

interface GameContextType {
  gameState: GameState;
  startGame: () => void;
  setFundSettings: (settings: FundSettings) => void;
  addMonthlyReport: (report: GenerateMonthlyScenarioOutput) => void;
  advanceRound: () => void;
  addHistoryEvent: (event: Omit<TimelineEvent, 'round'>) => void;
  addRoundScore: (round: number, score: number, text: string, regulator?: 'DNB' | 'AFM') => void;
  openRegulatoryQuestion: (question: RegulatoryQuestion) => void;
  answerRegulatoryQuestion: (isSatisfactory: boolean, evaluation: string) => void;
  closeRegulatoryModal: () => void;
  resetGame: () => void;
  logout: () => Promise<void>;
  setScenarioMode: (mode: ScenarioMode) => void;
  setViewingRound: (round: number | null) => void;
  setUser: (user: User | null) => void;
  setTeam: (teamId: string, teamName: string, scenarioMode?: ScenarioMode) => void;
  setGameSession: (sessionId: string) => void;
  setChairperson: (userId: string) => void;
  updatePendingDecision: (decision: any) => void;
  toggleApproval: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const { user: firebaseUser } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const lastNotifiedRound = useRef<number>(0);

  useEffect(() => {
    if (firebaseUser) {
        setGameState(prev => ({ ...prev, user: firebaseUser }));
    } else {
        setGameState(prev => ({ ...prev, user: null }));
    }
  }, [firebaseUser]);

  useEffect(() => {
    const savedTeamId = localStorage.getItem('pm_teamId');
    const savedTeamName = localStorage.getItem('pm_teamName');
    const savedScenarioMode = localStorage.getItem('pm_scenarioMode') as ScenarioMode;
    const savedSessionId = localStorage.getItem('pm_gameSessionId');

    if (savedTeamId && savedSessionId) {
      setGameState(prev => ({
        ...prev,
        teamId: savedTeamId,
        teamName: savedTeamName,
        scenarioMode: savedScenarioMode || prev.scenarioMode,
        gameSessionId: savedSessionId
      }));
    }
  }, []);

  useEffect(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;

    localStorage.setItem('pm_teamId', gameState.teamId);
    if (gameState.teamName) localStorage.setItem('pm_teamName', gameState.teamName);
    if (gameState.scenarioMode) localStorage.setItem('pm_scenarioMode', gameState.scenarioMode);
    localStorage.setItem('pm_gameSessionId', gameState.gameSessionId);

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const unsubscribe = onSnapshot(
      sessionRef, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setGameState(prev => ({
            ...prev,
            round: data.currentRoundNumber ?? prev.round,
            pendingDecision: data.pendingDecision ?? null,
            approvals: data.approvals || {},
            fundSettings: data.fundSettings || prev.fundSettings,
            status: data.status || prev.status
          }));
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
                chairpersonId: data.chairpersonId || null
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

  useEffect(() => {
    if (gameState.round > 1 && gameState.round <= MAX_ROUNDS && gameState.round !== lastNotifiedRound.current) {
        const emails = Object.values(gameState.memberProfiles || {}).map(p => p.email);
        if (emails.length > 0) {
            notifyTeamOfNewRoundAction(emails, gameState.round);
            lastNotifiedRound.current = gameState.round;
        }
    }
  }, [gameState.round, gameState.memberProfiles]);

  const setUser = useCallback((user: User | null) => {
    setGameState(prev => ({ ...prev, user }));
  }, []);

  const setTeam = useCallback((teamId: string, teamName: string, scenarioMode?: ScenarioMode) => {
    setGameState(prev => ({ 
      ...prev, 
      teamId, 
      teamName, 
      scenarioMode: scenarioMode || prev.scenarioMode 
    }));
  }, []);

  const setGameSession = useCallback((sessionId: string) => {
    setGameState(prev => ({ ...prev, gameSessionId: sessionId }));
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

  const setViewingRound = useCallback((round: number | null) => {
    setGameState(prev => ({ ...prev, viewingRound: round }));
  }, []);

  const updatePendingDecision = useCallback((decision: any) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    
    const currentStr = JSON.stringify(gameState.pendingDecision);
    const newStr = JSON.stringify(decision);
    if (currentStr === newStr) return;

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, {
        pendingDecision: decision,
        approvals: {} 
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { pendingDecision: decision, approvals: {} }
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.pendingDecision]);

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

  const addHistoryEvent = useCallback((event: Omit<TimelineEvent, 'round'>) => {
    setGameState(prev => {
        const newEvent = { ...event, round: prev.round };
        return {
            ...prev,
            history: [...prev.history, newEvent],
            totalScore: prev.totalScore + (newEvent.score || 0),
        };
    });
  }, []);

   const addRoundScore = useCallback((round: number, score: number, text: string, regulator?: 'DNB' | 'AFM') => {
    setGameState(prev => {
        if (prev.roundScores.some(rs => rs.round === round && rs.regulator === regulator)) return prev;
        const newScores = [...prev.roundScores, { round, score, text, regulator }];
        return { ...prev, roundScores: newScores };
    });
  }, []);

  const setScenarioMode = useCallback((mode: ScenarioMode) => {
    setGameState(prev => ({ ...prev, scenarioMode: mode }));
  }, []);

  const startGame = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { 
      currentRoundNumber: 1, 
      approvals: {}, 
      pendingDecision: null,
      status: 'InProgress'
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { currentRoundNumber: 1, status: 'InProgress' }
      }));
    });
    
    const startEvent = {
        title: "Spel Gestart",
        description: `Modus: ${gameState.scenarioMode}. De voorbereidingsronde is begonnen.`,
        type: 'event' as const,
        round: 0
    };
    setGameState(prev => ({ ...prev, history: [...prev.history, startEvent] }));
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.scenarioMode]);

  const setFundSettings = useCallback((settings: FundSettings) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const setupEvent = {
        title: "Fondsinstellingen Vastgesteld",
        description: "De initiële financiële opzet, het risicobeleid en communicatiebeleid zijn bepaald.",
        type: 'decision' as const,
        round: 1
    };

    updateDoc(sessionRef, { 
        currentRoundNumber: 2, 
        approvals: {}, 
        pendingDecision: null,
        fundSettings: settings 
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: sessionRef.path,
        operation: 'update',
        requestResourceData: { currentRoundNumber: 2, fundSettings: settings }
      }));
    });

    setGameState(prev => ({
        ...prev,
        fundSettings: settings,
        history: [...prev.history, setupEvent]
    }));
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const addMonthlyReport = useCallback((report: GenerateMonthlyScenarioOutput) => {
    setGameState(prev => {
      const newReports = [...prev.monthlyReports, { ...report, decision: null }];
      return { ...prev, monthlyReports: newReports };
    });
  }, []);

  const advanceRound = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const isLastAction = gameState.round === MAX_ROUNDS; 
    const nextRound = isLastAction ? 15 : gameState.round + 1;
    
    const updateData: any = { 
        currentRoundNumber: nextRound, 
        approvals: {}, 
        pendingDecision: null 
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
        operation: 'update',
        requestResourceData: updateData
      }));
    });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.round, gameState.totalScore, gameState.teamName]);
  
  const openRegulatoryQuestion = useCallback((question: RegulatoryQuestion) => {
    setGameState(prev => {
        const qEvent = {
            title: `Vraag van ${question.body}`,
            description: question.question,
            type: 'regulatory' as const,
            round: prev.round,
            regulator: question.body
        };
        return {
            ...prev,
            activeRegulatoryQuestion: question,
            lastRegulatoryEvaluation: null,
            history: [...prev.history, qEvent]
        };
    });
  }, []);

  const answerRegulatoryQuestion = useCallback((isSatisfactory: boolean, evaluation: string) => {
    setGameState(prev => {
      const regulator = prev.activeRegulatoryQuestion?.body;
      const newStrikes = isSatisfactory ? prev.regulatoryStrikes : prev.regulatoryStrikes + 1;
      const isGameOver = newStrikes >= MAX_STRIKES;
      const scoreChange = isSatisfactory ? 0 : -25;
      const finalScore = prev.totalScore + scoreChange;
      
      const evalEvent: TimelineEvent = {
        title: `Antwoord beoordeeld door ${regulator}`,
        description: `Beoordeling: ${isSatisfactory ? 'Voldoende' : 'Onvoldoende'}. ${evaluation}`,
        type: 'regulatory',
        round: prev.round,
        score: scoreChange,
        regulator: regulator
      };

      const newState = {
        ...prev,
        regulatoryStrikes: newStrikes,
        activeRegulatoryQuestion: null,
        lastRegulatoryEvaluation: { isSatisfactory, evaluationResult: evaluation },
        totalScore: finalScore,
        history: [...prev.history, evalEvent]
      };

      if (isGameOver && db && prev.teamId && prev.gameSessionId) {
        const sessionRef = doc(db, 'teams', prev.teamId, 'gameSessions', prev.gameSessionId);
        updateDoc(sessionRef, {
          status: 'GameOver',
          finalScore: finalScore,
          teamName: prev.teamName,
          completedAt: serverTimestamp(),
          currentRoundNumber: 16
        }).catch(async (e) => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: sessionRef.path,
            operation: 'update',
            requestResourceData: { status: 'GameOver' }
          }));
        });
        return { ...newState, round: 16 };
      }
      return newState;
    });
  }, [db]);
  
  const closeRegulatoryModal = useCallback(() => {
    setGameState(prev => ({...prev, activeRegulatoryQuestion: null, lastRegulatoryEvaluation: null}));
  }, []);

  const resetGame = useCallback(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) {
        localStorage.removeItem('pm_teamId');
        localStorage.removeItem('pm_teamName');
        localStorage.removeItem('pm_scenarioMode');
        localStorage.removeItem('pm_gameSessionId');
        setGameState({ ...INITIAL_GAME_STATE, user: gameState.user, teamId: null, teamName: null, gameSessionId: null });
        return;
    }
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { currentRoundNumber: 0, approvals: {}, pendingDecision: null, status: 'Lobby' })
      .catch(async (e) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: sessionRef.path,
          operation: 'update'
        }));
      });
    
    localStorage.removeItem('pm_teamId');
    localStorage.removeItem('pm_teamName');
    localStorage.removeItem('pm_scenarioMode');
    localStorage.removeItem('pm_gameSessionId');

    setGameState({ ...INITIAL_GAME_STATE, user: gameState.user, teamId: null, teamName: null, gameSessionId: null });
  }, [db, gameState.teamId, gameState.gameSessionId, gameState.user]);

  const logout = useCallback(async () => {
    try {
        await signOut(auth);
        localStorage.removeItem('pm_teamId');
        localStorage.removeItem('pm_teamName');
        localStorage.removeItem('pm_scenarioMode');
        localStorage.removeItem('pm_gameSessionId');
        setGameState({ ...INITIAL_GAME_STATE, user: null, teamId: null, teamName: null, gameSessionId: null });
    } catch (e) {
        console.error("Fout bij uitloggen:", e);
    }
  }, [auth]);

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
    setUser,
    setTeam,
    setGameSession,
    setChairperson,
    updatePendingDecision,
    toggleApproval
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
    setUser,
    setTeam,
    setGameSession,
    setChairperson,
    updatePendingDecision,
    toggleApproval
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