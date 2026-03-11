
"use client";

import React, { useEffect, useRef } from 'react';
import { useGame } from '@/contexts/GameContext';
import StartScreen from '@/components/screens/StartScreen';
import SetupScreen from '@/components/screens/SetupScreen';
import MonthlyScreen from './screens/MonthlyScreen';
import FinalScreen from './screens/FinalScreen';
import GameOverScreen from './screens/GameOverScreen';
import RegulatoryScreen from './screens/RegulatoryScreen';
import CrisisScreen from './screens/CrisisScreen';
import YearClosingScreen from './screens/YearClosingScreen';
import AuthScreen from './screens/AuthScreen';
import TeamScreen from './screens/TeamScreen';

export default function Game() {
  const { gameState, setLocalHideRegulatory } = useGame();
  const lastQuestionTextRef = useRef<string | null>(null);

  useEffect(() => {
    const questionText = gameState.activeRegulatoryQuestion?.question;
    
    if (questionText && questionText !== lastQuestionTextRef.current) {
      lastQuestionTextRef.current = questionText;
      
      const timer = setTimeout(() => {
        setLocalHideRegulatory(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
    
    if (!gameState.activeRegulatoryQuestion) {
      lastQuestionTextRef.current = null;
    }
  }, [gameState.activeRegulatoryQuestion, setLocalHideRegulatory]);

  const renderScreen = () => {
    if (!gameState.user) {
      return <AuthScreen />;
    }

    if (!gameState.teamId || !gameState.gameSessionId) {
      return <TeamScreen />;
    }

    // INTERVENTION REVIEW MODE
    if (gameState.viewingInterventionIndex !== null) {
        return <RegulatoryScreen />;
    }
    
    // ROUND REVIEW MODE
    if (gameState.viewingRound !== null) {
      if (gameState.viewingRound === 1) {
        return <SetupScreen />;
      }
      return <MonthlyScreen />;
    }

    // NORMAL FLOW
    
    // PRIORITY 1: TRANSITION FLOW (Evaluation -> Intro)
    // We show MonthlyScreen if it's in a transition step, regardless of other conditions
    if (gameState.transitionStep && gameState.transitionStep !== 'none') {
        if (gameState.round >= 2 && gameState.round <= 14) {
            return <MonthlyScreen />;
        }
    }

    // PRIORITY 2: REGULATORY INTERVENTIONS
    if ((gameState.activeRegulatoryQuestion || gameState.lastRegulatoryEvaluation) && !gameState.localHideRegulatory) {
      return <RegulatoryScreen />;
    }

    // PRIORITY 3: MAIN ROUND SCREENS
    if (gameState.round === 0) {
      return <StartScreen />;
    }
    if (gameState.round === 1) {
      return <SetupScreen />;
    }
    if (gameState.round === 7) {
        return <CrisisScreen />;
    }
    if (gameState.round >= 2 && gameState.round <= 13) {
      return <MonthlyScreen />;
    }
    if (gameState.round === 14) {
      return <YearClosingScreen />;
    }
    if (gameState.round === 15) {
      return <FinalScreen />;
    }
    if (gameState.round === 16) {
      return <GameOverScreen />;
    }
    
    return <StartScreen />;
  };

  return (
    <>
      {renderScreen()}
    </>
  );
}
