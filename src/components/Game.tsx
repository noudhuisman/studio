
"use client";

import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    setMounted(true);
  }, []);

  // Effect to automatically show the regulatory popup ONLY at the 5-second mark (at 4:55)
  useEffect(() => {
    if (!mounted) return;
    
    const hasQuestion = !!gameState.activeRegulatoryQuestion;
    const isHidden = gameState.localHideRegulatory;
    const isTimerRunning = gameState.transitionStep === 'none';
    const isNormalRound = gameState.round >= 4 && gameState.round <= 14;

    // Trigger popup exactly when timer hits 4:55 (295 seconds)
    // We check for a narrow window (294-295) to ensure it triggers even with minor tick drift,
    // but stops triggering once the user manually hides it after this window.
    if (hasQuestion && isHidden && isTimerRunning && isNormalRound && gameState.timeLeft <= 295 && gameState.timeLeft >= 294) {
        setLocalHideRegulatory(false);
    }
  }, [gameState.activeRegulatoryQuestion, gameState.localHideRegulatory, gameState.transitionStep, gameState.round, gameState.timeLeft, setLocalHideRegulatory, mounted]);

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

    // If we have a teamId/gameSessionId in state but we are still syncing data from Firestore, show loader
    // to prevent white screen / flashing components with null data.
    if (gameState.teamId && gameState.gameSessionId && gameState.isSyncing) {
        return (
            <div className="flex items-center justify-center min-h-svh bg-background">
                <Loader text="Spelgegevens ophalen..." />
            </div>
        );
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

  return (
    <div className="min-h-svh bg-background overflow-hidden">
      {renderScreen()}
    </div>
  );
}
