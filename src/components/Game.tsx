
"use client";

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
  const { gameState } = useGame();

  const renderScreen = () => {
    // 1. Auth check
    if (!gameState.user) {
      return <AuthScreen />;
    }

    // 2. Team & Session check
    if (!gameState.teamId || !gameState.gameSessionId) {
      return <TeamScreen />;
    }

    // 3. Gameplay flow
    
    // Review Mode: History logic
    if (gameState.viewingRound !== null) {
      // Special case for reviewing setup
      if (gameState.viewingRound === 1) {
        return <SetupScreen />;
      }
      return <MonthlyScreen />;
    }

    // Normal flow: Regulatory interactions take precedence over standard screens
    if ((gameState.activeRegulatoryQuestion || gameState.lastRegulatoryEvaluation) && !gameState.localHideRegulatory) {
      return <RegulatoryScreen />;
    }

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
