
"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useUser } from '@/firebase';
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
import { Loader } from './ui/loader';

export default function Game() {
  const { gameState, setLocalHideRegulatory } = useGame();
  const { user, isUserLoading } = useUser();
  const [mounted, setMounted] = useState(false);
  const lastQuestionTextRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Effect to automatically show the regulatory popup after 5 seconds
  useEffect(() => {
    const questionText = gameState.activeRegulatoryQuestion?.question;
    
    if (questionText && questionText !== lastQuestionTextRef.current) {
      lastQuestionTextRef.current = questionText;
      
      // The GameContext sets localHideRegulatory to true initially
      // We flip it to false after 5 seconds to show the popup
      const timer = setTimeout(() => {
        setLocalHideRegulatory(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
    
    if (!gameState.activeRegulatoryQuestion) {
      lastQuestionTextRef.current = null;
    }
  }, [gameState.activeRegulatoryQuestion, setLocalHideRegulatory]);

  if (!mounted || isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-svh bg-background">
        <Loader text="Initialiseren..." />
      </div>
    );
  }

  const renderScreen = () => {
    if (!user) {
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
    if (gameState.transitionStep && gameState.transitionStep !== 'none') {
        if (gameState.round >= 2 && gameState.round <= 14) {
            return <MonthlyScreen />;
        }
    }

    // PRIORITY 2: REGULATORY INTERVENTIONS
    // Show popup if a question exists AND it's not explicitly hidden by user/timer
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

  // Wrap in a div to prevent React.Fragment prop errors and hydration issues
  return (
    <div className="min-h-svh bg-background">
      {renderScreen()}
    </div>
  );
}
