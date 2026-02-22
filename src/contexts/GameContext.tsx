"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { GameState, FundSettings, TimelineEvent, RegulatoryQuestion, ScenarioMode, RoundScore } from '@/lib/types';
import { INITIAL_GAME_STATE, MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';

interface GameContextType {
  gameState: GameState;
  startGame: () => void;
  setFundSettings: (settings: FundSettings) => void;
  addMonthlyReport: (report: GenerateMonthlyScenarioOutput) => void;
  advanceRound: () => void;
  addHistoryEvent: (event: Omit<TimelineEvent, 'round'>) => void;
  addRoundScore: (round: number, score: number, text: string) => void;
  openRegulatoryQuestion: (question: RegulatoryQuestion) => void;
  answerRegulatoryQuestion: (isSatisfactory: boolean, evaluation: string) => void;
  closeRegulatoryModal: () => void;
  resetGame: () => void;
  setScenarioMode: (mode: ScenarioMode) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);

  const addHistoryEvent = useCallback((event: Omit<TimelineEvent, 'round'>) => {
    const newEvent = { ...event, round: gameState.round };
    setGameState(prev => ({
      ...prev,
      history: [...prev.history, newEvent],
      totalScore: prev.totalScore + (newEvent.score || 0),
    }));
  }, [gameState.round]);

   const addRoundScore = useCallback((round: number, score: number, text: string) => {
    setGameState(prev => {
        // Prevent duplicate scores for the same round
        if (prev.roundScores.some(rs => rs.round === round)) return prev;

        const newScores = [...prev.roundScores, { round, score, text }];
        
        return {
            ...prev,
            roundScores: newScores,
        }
    });
  }, []);

  const setScenarioMode = (mode: ScenarioMode) => {
    setGameState(prev => ({ ...prev, scenarioMode: mode }));
  };

  const startGame = () => {
    setGameState(prev => ({ ...prev, round: 1 }));
    addHistoryEvent({
        title: "Spel Gestart",
        description: `Modus: ${gameState.scenarioMode}. De voorbereidingsronde is begonnen.`,
        type: 'event'
    });
  };

  const setFundSettings = (settings: FundSettings) => {
    setGameState(prev => ({ ...prev, fundSettings: settings, round: 2 }));
    addHistoryEvent({
        title: "Fondsinstellingen Vastgesteld",
        description: "De initiële financiële opzet, het risicobeleid en communicatiebeleid zijn bepaald.",
        type: 'decision'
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
          return { ...prev, round: 14 }; // Final screen
        }
        return { ...prev, round: prev.round + 1 };
    });
  };
  
  const openRegulatoryQuestion = (question: RegulatoryQuestion) => {
    setGameState(prev => ({ ...prev, activeRegulatoryQuestion: question, lastRegulatoryEvaluation: null }));
    addHistoryEvent({
      title: `Vraag van ${question.body}`,
      description: question.question,
      type: 'regulatory',
    });
  };

  const answerRegulatoryQuestion = (isSatisfactory: boolean, evaluation: string) => {
    setGameState(prev => {
      const newStrikes = isSatisfactory ? prev.regulatoryStrikes : prev.regulatoryStrikes + 1;
      const isGameOver = newStrikes >= MAX_STRIKES;
      const scoreChange = isSatisfactory ? 0 : -25;
      
      addHistoryEvent({
        title: `Antwoord beoordeeld door ${prev.activeRegulatoryQuestion?.body}`,
        description: `Beoordeling: ${isSatisfactory ? 'Voldoende' : 'Onvoldoende'}. ${evaluation}`,
        type: 'regulatory',
      });

      if (isGameOver) {
        return {
          ...prev,
          regulatoryStrikes: newStrikes,
          round: 15, // Game over screen
          activeRegulatoryQuestion: null,
          lastRegulatoryEvaluation: { isSatisfactory, evaluationResult: evaluation },
          totalScore: prev.totalScore + scoreChange,
        };
      }

      return {
        ...prev,
        regulatoryStrikes: newStrikes,
        activeRegulatoryQuestion: null, // question is handled
        lastRegulatoryEvaluation: { isSatisfactory, evaluationResult: evaluation },
        totalScore: prev.totalScore + scoreChange,
      };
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
      setScenarioMode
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
