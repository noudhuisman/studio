
"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { GameState, FundSettings, TimelineEvent, RegulatoryQuestion, ScenarioMode, RoundScore } from '@/lib/types';
import { INITIAL_GAME_STATE, MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { User } from 'firebase/auth';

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
  setScenarioMode: (mode: ScenarioMode) => void;
  setViewingRound: (round: number | null) => void;
  setUser: (user: User | null) => void;
  setTeam: (teamId: string, teamName: string, scenarioMode?: ScenarioMode) => void;
  setGameSession: (sessionId: string) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);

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
    setGameState(prev => {
        const startEvent = {
            title: "Spel Gestart",
            description: `Modus: ${prev.scenarioMode}. De voorbereidingsronde is begonnen.`,
            type: 'event' as const,
            round: 0
        };
        return {
            ...prev,
            round: 1,
            history: [...prev.history, startEvent]
        };
    });
  };

  const setFundSettings = (settings: FundSettings) => {
    setGameState(prev => {
        const setupEvent = {
            title: "Fondsinstellingen Vastgesteld",
            description: "De initiële financiële opzet, het risicobeleid en communicatiebeleid zijn bepaald.",
            type: 'decision' as const,
            round: 1
        };
        return {
            ...prev,
            fundSettings: settings,
            round: 2,
            history: [...prev.history, setupEvent]
        };
    });
  };

  const addMonthlyReport = (report: GenerateMonthlyScenarioOutput) => {
    setGameState(prev => {
      const newReports = [...prev.monthlyReports, { ...report, decision: null }];
      return { ...prev, monthlyReports: newReports };
    });
  };

  const advanceRound = () => {
    setGameState(prev => {
        if (prev.round >= MAX_ROUNDS) {
          return { ...prev, round: 14 }; 
        }
        return { ...prev, round: prev.round + 1, viewingRound: null };
    });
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
        totalScore: prev.totalScore + scoreChange,
        history: [...prev.history, evalEvent]
      };

      if (isGameOver) {
        return { ...newState, round: 15 };
      }
      return newState;
    });
  };
  
  const closeRegulatoryModal = () => {
    setGameState(prev => ({...prev, activeRegulatoryQuestion: null, lastRegulatoryEvaluation: null}));
  };

  const resetGame = () => {
    setGameState(INITIAL_GAME_STATE);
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
      setScenarioMode,
      setViewingRound,
      setUser,
      setTeam,
      setGameSession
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
