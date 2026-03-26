
"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Info, Wrench, Trophy, Loader2, LogOut, Timer, Target, ShieldAlert, Users, Sparkles } from "lucide-react";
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
    if (!gameState.gameSessionId) return;
    
    setIsStarting(true);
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
                            De simulatie voor het bestuur van {gameState.fundName}.
                        </CardDescription>
                    </CardHeader>
                </Card>
                <p className="mt-6 text-muted-foreground animate-pulse">Klik om verder te gaan</p>
            </div>
        </div>
    );
  }

  const timerDescription = gameState.timerMode === 'daily' 
    ? "U heeft elke dag tot middernacht (00:00) de tijd voor een besluit."
    : `U heeft ${gameState.defaultTimerMins} minuten per maand.`;

  return (
    <div className="flex items-start justify-center min-h-svh bg-background p-4 pt-8 md:pt-16 overflow-y-auto pb-12">
      <Card className="w-full max-w-3xl text-center shadow-2xl border relative animate-in fade-in-0 zoom-in-95 duration-500 overflow-hidden">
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
          <CardTitle className="font-headline text-2xl sm:text-3xl">Klaar voor de start?</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Team: <span className="font-bold text-foreground">{gameState.teamName}</span> | Modus: <span className="font-bold text-foreground">{gameState.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pb-8 px-4 sm:px-8">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Stap in de schoenen van een pensioenfondsbestuur en navigeer door de uitdagingen van de nieuwe Wet Toekomst Pensioenen. Neem cruciale beslissingen, reageer op marktontwikkelingen en sta de toezichthouders te woord.
          </p>

          <div className="grid md:grid-cols-2 gap-4 text-left">
            <div className="p-4 bg-muted/30 rounded-xl border border-dashed space-y-3 h-full">
                <h4 className="font-bold text-xs flex items-center gap-2 uppercase tracking-wider text-primary">
                    <Target className="h-4 w-4" /> Spelverloop
                </h4>
                <ul className="text-[11px] text-muted-foreground space-y-2 list-disc pl-4">
                    <li><strong>Ronde 1:</strong> Richt de regeling in (ambitie, premie, risicoprofielen).</li>
                    <li><strong>Ronde 2-13:</strong> Bestuur het fonds 12 maanden lang onder wisselende omstandigheden.</li>
                    <li><strong>Interventies:</strong> Beantwoord officiële vragen van DNB of de AFM.</li>
                    <li><strong>Jaarafsluiting:</strong> Neem in ronde 14 een besluit over de indexatie.</li>
                </ul>
            </div>

            <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 space-y-3 h-full">
                <h4 className="font-bold text-xs flex items-center gap-2 uppercase tracking-wider text-primary">
                    <ShieldAlert className="h-4 w-4" /> Regels & Scoring
                </h4>
                <div className="space-y-3">
                    <div className="space-y-1">
                        <p className="text-[11px] font-bold flex items-center gap-1.5"><Timer className="h-3 w-3" /> De Timer</p>
                        <p className="text-[10px] text-muted-foreground leading-snug">{timerDescription} Lukt een besluit niet op tijd? Dan grijpt de AFM in wegens besluiteloosheid (-10 punten + strike).</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[11px] font-bold flex items-center gap-1.5"><Trophy className="h-3 w-3" /> Puntentelling</p>
                        <p className="text-[10px] text-muted-foreground leading-snug">Goede keuzes verhogen uw score. Een 'Onvoldoende' bij een toezichthouder kost direct 10 punten en telt als een 'strike'.</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[11px] font-bold flex items-center gap-1.5"><Users className="h-3 w-3" /> Consensus & Penalty</p>
                        <p className="text-[10px] text-muted-foreground leading-snug">Bij 3 strikes wordt het bestuur ontslagen. Voor elk bestuurslid dat geen 'Akkoord' geeft, verliest het fonds 1 punt.</p>
                    </div>
                </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border bg-muted/10 text-left space-y-3">
             <h4 className="font-bold text-[10px] sm:text-xs flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                {gameState.scenarioMode === 'AI' ? <Sparkles className="h-4 w-4 text-primary" /> : <Info className="h-4 w-4 text-primary" />} 
                Variant: {gameState.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}
             </h4>
             {gameState.scenarioMode === 'Predefined' ? (
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                    In deze variant maakt u keuzes uit vaste <strong>multiple-choice lijsten</strong>. Hierbij kunt u vaak <strong>meerdere antwoorden tegelijk</strong> aanvinken om uw specifieke maandstrategie samen te stellen.
                </p>
             ) : (
                <div className="space-y-3">
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                        In de AI variant formuleert u <strong>open antwoorden</strong> op de situaties en vragen. Deze worden door een taalmodel geanalyseerd en beïnvloeden direct het sentiment in de volgende rondes.
                    </p>
                    <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-lg">
                        <p className="text-[10px] text-amber-800 leading-normal italic">
                            <strong>Disclaimer:</strong> Omdat de feedback wordt gegenereerd door AI, kunnen er fouten of onlogische beoordelingen voorkomen. Dit spel is uitsluitend bedoeld voor plezier en educatieve doeleinden en representeert <strong>geen</strong> officieel standpunt of beleid van de AFM of DNB.
                        </p>
                    </div>
                </div>
             )}
          </div>

          <div className="flex flex-col md:flex-row gap-3 justify-center pt-2">
            <Button size="lg" onClick={handleStart} className="w-full md:w-auto px-12 font-bold h-12 shadow-lg" disabled={isStarting}>
              {isStarting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Play className="mr-2 h-5 w-5" />}
              Start de Simulatie
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full md:w-auto font-semibold h-12">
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
