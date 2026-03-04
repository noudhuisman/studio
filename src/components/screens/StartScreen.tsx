
"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Info, Wrench } from "lucide-react";
import React, { useState } from "react";
import { CookieLogo } from "../CookieLogo";
import Link from "next/link";


export default function StartScreen() {
  const { startGame, gameState } = useGame();
  const [showSetup, setShowSetup] = useState(false);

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
            <Button asChild variant="ghost" size="icon" title="Over het Spel">
                <Link href="/about">
                    <Info className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" title="Content Editor">
                <Link href="/admin">
                    <Wrench className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                </Link>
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

          <Button size="lg" onClick={startGame} className="w-full md:w-auto px-12">
            <Play className="mr-2" />
            Start de Simulatie
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
