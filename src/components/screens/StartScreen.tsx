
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
        <div className="flex items-center justify-center min-h-svh bg-background p-4 cursor-pointer" onClick={() => setShowSetup(true)}>
            <div className="w-full max-w-2xl text-center animate-in fade-in-0 zoom-in-95 duration-1000">
                <Card className="shadow-2xl border">
                    <CardHeader className="items-center p-8 md:p-12">
                        <div className="p-2 rounded-full bg-primary/10 text-primary mb-4">
                            <CookieLogo className="h-24 w-24" />
                        </div>
                        <CardTitle className="font-headline text-3xl">Welkom bij Pensioenfonds Sim</CardTitle>
                        <CardDescription className="text-sm">
                            De simulatie voor het bestuur van {gameState.fundName}.
                        </CardDescription>
                    </CardHeader>
                </Card>
                <p className="mt-6 text-muted-foreground animate-pulse">Klik om verder te gaan</p>
            </div>
        </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-svh bg-background p-4">
      <Card className="w-full max-w-2xl text-center shadow-2xl border relative animate-in fade-in-0 zoom-in-95 duration-500">
        <div className="absolute top-4 right-4 flex items-center gap-2">
            <Button asChild variant="ghost" size="icon" title="Topscores">
                <Link href="/leaderboard">
                    <Trophy className="h-5 w-5 text-amber-500 hover:text-amber-600" />
                </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" title="Over het Spel">
                <Link href="/about">
                    <Info className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                </Link>
            </Button>
            {isAdmin && (
                <Button asChild variant="ghost" size="icon" title="Content Editor">
                    <Link href="/admin">
                        <Wrench className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                    </Link>
                </Button>
            )}
            <Button variant="ghost" size="icon" title="Terug naar Inloggen" onClick={handleLogout}>
                <LogOut className="h-5 w-5 text-destructive hover:text-destructive/80" />
            </Button>
        </div>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Klaar voor de start?</CardTitle>
          <CardDescription>
            Team: <span className="font-bold text-foreground">{gameState.teamName}</span> | Modus: <span className="font-bold text-foreground">{gameState.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Stap in de schoenen van een pensioenfondsbestuur en navigeer door de uitdagingen van de nieuwe Wet Toekomst Pensioenen. Neem cruciale beslissingen, reageer op marktontwikkelingen en sta de toezichthouders te woord. Bent u klaar om de toekomst van pensioen te beheren?
          </p>

          <div className="p-6 bg-muted/30 rounded-xl border border-dashed text-left space-y-3">
            <h4 className="font-semibold text-sm">Wat u gaat doen:</h4>
            <ul className="text-xs text-muted-foreground space-y-2 list-disc pl-4">
              <li>De regeling inrichten (Ronde 1)</li>
              <li>12 maanden lang het fonds besturen onder wisselende marktomstandigheden</li>
              <li>Reageren op het sentiment en gedrag van uw deelnemers</li>
              <li>Verantwoording afleggen aan DNB en de AFM</li>
              <li>Het jaar afsluiten met een indexatiebesluit (Ronde 14)</li>
            </ul>
          </div>

          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Button size="lg" onClick={handleStart} className="px-12" disabled={isStarting}>
              {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2" />}
              Start de Simulatie
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/leaderboard">
                <Trophy className="mr-2 h-4 w-4 text-amber-500" />
                Bekijk Topscores
              </Link>
            </Button>
          </div>

          <div className="pt-2">
            <Button variant="link" onClick={handleLogout} className="text-muted-foreground text-xs hover:text-destructive">
                Terug naar Inlogscherm
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
