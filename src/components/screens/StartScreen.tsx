
"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Info, Wrench, Trophy, Loader2, LogOut } from "lucide-react";
import React, { useState } from "react";
import { CookieLogo } from "../CookieLogo";
import Link from "next/link";

const ALLOWED_ADMIN_EMAILS = [
  'noud.huisman@apg.nl',
  'remco.rijntjes@apg.nl',
  'freke.manschot@apg.nl'
];

export default function StartScreen() {
  const { startGame, gameState, logout } = useGame();
  const [showSetup, setShowSetup] = useState(true);
  const [isStarting, setIsStarting] = useState(false);

  const isAdmin = gameState.user?.email && ALLOWED_ADMIN_EMAILS.includes(gameState.user.email.toLowerCase());

  const handleStart = () => {
    // Only proceed if we have a valid session context
    if (!gameState.gameSessionId) return;
    
    setIsStarting(true);
    // Add a slight delay to ensure user sees the button is working
    // The startGame call in GameContext will update Firestore, 
    // which triggers the real-time listener to advance the UI.
    setTimeout(() => {
        startGame();
    }, 100);
  };

  const handleLogout = async () => {
    await logout();
  };

  if (!showSetup) {
    return (
        <div className="flex items-start justify-center min-h-svh bg-background p-4 pt-8 md:pt-16 cursor-pointer" onClick={() => setShowSetup(true)}>
            <div className="w-full max-w-2xl text-center animate-in fade-in-0 zoom-in-95 duration-1000">
                <Card className="shadow-2xl border">
                    <CardHeader className="items-center p-8 md:p-12">
                        <div className="p-2 rounded-full bg-primary/10 text-primary mb-4">
                            <CookieLogo className="h-24 w-24" />
                        </div>
                        <CardTitle className="font-headline text-3xl">Welkom bij Pensioenfonds Sim</CardTitle>
                        <CardDescription className="text-sm">
                            De simulatie for het bestuur van {gameState.fundName}.
                        </CardDescription>
                    </CardHeader>
                </Card>
                <p className="mt-6 text-muted-foreground animate-pulse">Klik om verder te gaan</p>
            </div>
        </div>
    );
  }

  return (
    <div className="flex items-start justify-center min-h-svh bg-background p-4 pt-8 md:pt-16">
      <Card className="w-full max-w-2xl text-center shadow-2xl border relative animate-in fade-in-0 zoom-in-95 duration-500 overflow-hidden">
        {/* Top Navigation Row - Responsive */}
        <div className="flex justify-end items-center gap-1 p-2 sm:p-4 bg-muted/10 border-b">
            <Button asChild variant="ghost" size="sm" className="h-8 px-2" title="Topscores">
                <Link href="/leaderboard">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    <span className="hidden sm:inline ml-1.5 text-xs">Topscores</span>
                </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-8 px-2" title="Over het Spel">
                <Link href="/about">
                    <Info className="h-4 w-4 text-muted-foreground" />
                    <span className="hidden sm:inline ml-1.5 text-xs">Over de app</span>
                </Link>
            </Button>
            {isAdmin && (
                <Button asChild variant="ghost" size="sm" className="h-8 px-2" title="Content Editor">
                    <Link href="/admin">
                        <Wrench className="h-4 w-4 text-muted-foreground" />
                        <span className="hidden sm:inline ml-1.5 text-xs">Editor</span>
                    </Link>
                </Button>
            )}
            <Button variant="ghost" size="sm" className="h-8 px-2 text-destructive hover:text-destructive/80 hover:bg-destructive/5" title="Terug naar Inloggen" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-1.5 text-xs">Uitloggen</span>
            </Button>
        </div>

        <CardHeader className="pt-6 sm:pt-8">
          <CardTitle className="font-headline text-2xl sm:text-3xl">Klaar for de start?</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Team: <span className="font-bold text-foreground">{gameState.teamName}</span> | Modus: <span className="font-bold text-foreground">{gameState.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pb-8">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed px-2">
            Stap in de schoenen van een pensioenfondsbestuur en navigeer door de uitdagingen van de nieuwe Wet Toekomst Pensioenen. Neem cruciale beslissingen, reageer op marktontwikkelingen en sta de toezichthouders te woord. Bent u klaar om de toekomst van pensioen te beheren?
          </p>

          <div className="p-4 sm:p-6 bg-muted/30 rounded-xl border border-dashed text-left space-y-3 mx-2">
            <h4 className="font-semibold text-xs sm:text-sm">Wat u gaat doen:</h4>
            <ul className="text-[10px] sm:text-xs text-muted-foreground space-y-2 list-disc pl-4">
              <li>De regeling inrichten (Ronde 1)</li>
              <li>12 maanden lang het fonds besturen onder wisselende marktomstandigheden</li>
              <li>Reageren op het sentiment en gedrag van uw deelnemers</li>
              <li>Verantwoording afleggen aan DNB en de AFM</li>
              <li>Het jaar afsluiten met een indexatiebesluit (Ronde 14)</li>
            </ul>
          </div>

          <div className="flex flex-col md:flex-row gap-3 justify-center px-4">
            <Button size="lg" onClick={handleStart} className="w-full md:w-auto px-12 font-bold" disabled={isStarting}>
              {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Start de Simulatie
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full md:w-auto font-semibold">
              <Link href="/leaderboard">
                <Trophy className="mr-2 h-4 w-4 text-amber-500" />
                Bekijk Topscores
              </Link>
            </Button>
          </div>

          <div className="pt-2">
            <Button variant="link" onClick={handleLogout} className="text-muted-foreground text-[10px] sm:text-xs hover:text-destructive">
                Terug naar Inlogscherm
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
