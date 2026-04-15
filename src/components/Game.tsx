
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
import WaitingNextDayScreen from './screens/WaitingNextDayScreen';
import { Loader } from './ui/loader';

const isToday = (timestamp: any) => {
  if (!timestamp) return false;
  // If it's a Firestore timestamp, it has toDate()
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
};

export default function Game() {
  const { gameState, setLocalHideRegulatory } = useGame();
  const { user, isUserLoading } = useUser();
  const [mounted, setMounted] = useState(false);
  const [autoShownQuestion, setAutoShownQuestion] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Effect to automatically show the regulatory popup after 5 seconds of round activity
  useEffect(() => {
    if (!mounted) return;
    
    const questionText = gameState.activeRegulatoryQuestion?.question;
    const isHidden = gameState.localHideRegulatory;
    const isTimerRunning = gameState.transitionStep === 'none';
    const isNormalRound = gameState.round >= 4 && gameState.round <= 14;

    // Clear tracker if no question is active to prepare for next round/intervention
    if (!questionText) {
        if (autoShownQuestion !== null) setAutoShownQuestion(null);
        return;
    }

    // Trigger popup after 5 seconds of the round being active if there is a question
    if (isHidden && isTimerRunning && isNormalRound && autoShownQuestion !== questionText) {
        const timer = setTimeout(() => {
            setLocalHideRegulatory(false);
            setAutoShownQuestion(questionText);
        }, 5000);
        return () => clearTimeout(timer);
    }
  }, [gameState.activeRegulatoryQuestion?.question, gameState.localHideRegulatory, gameState.transitionStep, gameState.round, setLocalHideRegulatory, mounted, autoShownQuestion]);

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

    // DAILY LOCK LOGIC
    // If we are in daily mode, and we finished a round today, show waiting screen
    // unless we are in the lobby (round 0) or the game is over.
    const isWaitingForNextDay = 
        gameState.timerMode === 'daily' && 
        gameState.status === 'InProgress' &&
        gameState.lastRoundCompletedAt && 
        isToday(gameState.lastRoundCompletedAt);

    if (isWaitingForNextDay) {
        return <WaitingNextDayScreen />;
    }

    // NORMAL FLOW
    
    // PRIORITY 1: TRANSITION FLOW (Evaluation -> Intro)
    if (gameState.transitionStep && gameState.transitionStep !== 'none') {
        if (gameState.round >= 2 && gameState.round <= 14) {
            return <MonthlyScreen />;
        }
    }

    // PRIORITY 2: REGULATORY INTERVENTIONS
    if ((gameState.activeRegulatoryQuestion || gameState.lastRegulatoryEvaluation) && !gameState.localHideRegulatory) {
      return <RegulatoryScreen />;
    }

    // PRIORITY 3: CRISIS (Round 7)
    if (gameState.round === 7 && !gameState.localHideCrisis) {
        return <CrisisScreen />;
    }

    // PRIORITY 4: MAIN ROUND SCREENS
    if (gameState.round === 0) {
      return <StartScreen />;
    }
    if (gameState.round === 1) {
      return <SetupScreen />;
    }
    // Round 7 when hidden falls through to MonthlyScreen logic below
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
