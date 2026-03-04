
"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect, useRef } from 'react';
import { GameState, FundSettings, TimelineEvent, RegulatoryQuestion, ScenarioMode, RoundScore } from '@/lib/types';
import { INITIAL_GAME_STATE, MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { User, signOut } from 'firebase/auth';
import { useFirestore, useUser, useAuth } from '@/firebase';
import { doc, onSnapshot, updateDoc, setDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { notifyTeamOfNewRoundAction } from '@/app/actions';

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
  // Session Sync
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

  // Sync user from Firebase Provider
  useEffect(() => {
    if (firebaseUser) {
        setGameState(prev => ({ ...prev, user: firebaseUser }));
    } else {
        setGameState(prev => ({ ...prev, user: null }));
    }
  }, [firebaseUser]);

  // Initial hydration from localStorage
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

  // Sync with Firestore GameSession
  useEffect(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;

    // Persist current session info to survive reloads
    localStorage.setItem('pm_teamId', gameState.teamId);
    if (gameState.teamName) localStorage.setItem('pm_teamName', gameState.teamName);
    if (gameState.scenarioMode) localStorage.setItem('pm_scenarioMode', gameState.scenarioMode);
    localStorage.setItem('pm_gameSessionId', gameState.gameSessionId);

    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const unsubscribe = onSnapshot(sessionRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setGameState(prev => ({
          ...prev,
          round: data.currentRoundNumber || prev.round,
          pendingDecision: data.pendingDecision || null,
          approvals: data.approvals || {},
        }));
      }
    });

    // Also sync team members/profiles
    const teamRef = doc(db, 'teams', gameState.teamId);
    const unsubscribeTeam = onSnapshot(teamRef, (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.data();
            setGameState(prev => ({
                ...prev,
                memberProfiles: data.memberProfiles || {},
                scenarioMode: data.scenarioMode || prev.scenarioMode
            }));
        }
    });

    return () => {
        unsubscribe();
        unsubscribeTeam();
    };
  }, [db, gameState.teamId, gameState.gameSessionId]);

  // Notify on new round
  useEffect(() => {
    if (gameState.round > 1 && gameState.round <= MAX_ROUNDS && gameState.round !== lastNotifiedRound.current) {
        const emails = Object.values(gameState.memberProfiles || {}).map(p => p.email);
        if (emails.length > 0) {
            notifyTeamOfNewRoundAction(emails, gameState.round);
            lastNotifiedRound.current = gameState.round;
        }
    }
  }, [gameState.round, gameState.memberProfiles]);

  const setUser = (user: User | null) => {
    setGameState(prev => ({ ...prev, user }));
  };

  const setTeam = (teamId: string, teamName: string, scenarioMode?: ScenarioMode) => {
    setGameState(prev => ({ 
      ...prev, 
      teamId, 
      teamName, 
      scenarioMode: scenarioMode || prev.scenarioMode 
    }));
  };

  const setGameSession = (sessionId: string) => {
    setGameState(prev => ({ ...prev, gameSessionId: sessionId }));
  };

  const setViewingRound = useCallback((round: number | null) => {
    setGameState(prev => ({ ...prev, viewingRound: round }));
  }, []);

  const updatePendingDecision = (decision: any) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, {
        pendingDecision: decision,
        approvals: {} // Reset approvals on change
    });
  };

  const toggleApproval = () => {
    if (!db || !gameState.user || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    const currentStatus = gameState.approvals[gameState.user.uid] || false;
    
    updateDoc(sessionRef, {
        [`approvals.${gameState.user.uid}`]: !currentStatus
    });
  };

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

  const setScenarioMode = (mode: ScenarioMode) => {
    setGameState(prev => ({ ...prev, scenarioMode: mode }));
  };

  const startGame = () => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { 
      currentRoundNumber: 1, 
      approvals: {}, 
      pendingDecision: null,
      status: 'InProgress'
    });
    
    const startEvent = {
        title: "Spel Gestart",
        description: `Modus: ${gameState.scenarioMode}. De voorbereidingsronde is begonnen.`,
        type: 'event' as const,
        round: 0
    };
    setGameState(prev => ({ ...prev, history: [...prev.history, startEvent] }));
  };

  const setFundSettings = (settings: FundSettings) => {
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
    });

    setGameState(prev => ({
        ...prev,
        fundSettings: settings,
        history: [...prev.history, setupEvent]
    }));
  };

  const addMonthlyReport = (report: GenerateMonthlyScenarioOutput) => {
    setGameState(prev => {
      const newReports = [...prev.monthlyReports, { ...report, decision: null }];
      return { ...prev, monthlyReports: newReports };
    });
  };

  const advanceRound = () => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return;
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    
    const isLastAction = gameState.round === MAX_ROUNDS; // Ronde 14 afgerond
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

    updateDoc(sessionRef, updateData);
  };
  
  const openRegulatoryQuestion = (question: RegulatoryQuestion) => {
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
  };

  const answerRegulatoryQuestion = (isSatisfactory: boolean, evaluation: string) => {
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
        });
        return { ...newState, round: 16 };
      }
      return newState;
    });
  };
  
  const closeRegulatoryModal = () => {
    setGameState(prev => ({...prev, activeRegulatoryQuestion: null, lastRegulatoryEvaluation: null}));
  };

  const resetGame = () => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) {
        // Just clear local state if no session active
        localStorage.removeItem('pm_teamId');
        localStorage.removeItem('pm_teamName');
        localStorage.removeItem('pm_scenarioMode');
        localStorage.removeItem('pm_gameSessionId');
        setGameState({ ...INITIAL_GAME_STATE, user: gameState.user, teamId: null, teamName: null, gameSessionId: null });
        return;
    }
    const sessionRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId);
    updateDoc(sessionRef, { currentRoundNumber: 0, approvals: {}, pendingDecision: null, status: 'Lobby' });
    
    // Clear localStorage
    localStorage.removeItem('pm_teamId');
    localStorage.removeItem('pm_teamName');
    localStorage.removeItem('pm_scenarioMode');
    localStorage.removeItem('pm_gameSessionId');

    setGameState({ ...INITIAL_GAME_STATE, user: gameState.user, teamId: null, teamName: null, gameSessionId: null });
  };

  const logout = async () => {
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
  };

  return (
    <GameContext.Provider value={{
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
      updatePendingDecision,
      toggleApproval
    }}>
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
