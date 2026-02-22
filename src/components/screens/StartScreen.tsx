"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Bot, Wrench, Info } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { ScenarioMode } from "@/lib/types";
import React from "react";
import { CookieLogo } from "../CookieLogo";
import Link from "next/link";


export default function StartScreen() {
  const { startGame, gameState, setScenarioMode } = useGame();

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-2xl text-center shadow-2xl border relative">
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
        <CardHeader className="items-center">
            <div className="p-2 rounded-full bg-primary/10 text-primary mb-4">
                <CookieLogo className="h-24 w-24" />
            </div>
          <CardTitle className="font-headline text-3xl">Welkom bij PensioenMeester</CardTitle>
          <CardDescription className="text-sm">
            De simulatie voor het bestuur van {gameState.fundName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Stap in de schoenen van een pensioenfondsbestuur en navigeer door de uitdagingen van de nieuwe Wet Toekomst Pensioenen. Neem cruciale beslissingen, reageer op marktontwikkelingen en sta de toezichthouders te woord. Bent u klaar om de toekomst van pensioen te beheren?
          </p>

          <div className="p-4 border rounded-lg">
             <Label className="font-semibold">Kies uw spelmodus</Label>
             <RadioGroup
                defaultValue={gameState.scenarioMode}
                onValueChange={(value: ScenarioMode) => setScenarioMode(value)}
                className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <div>
                  <RadioGroupItem value="AI" id="ai-mode" className="sr-only peer" />
                  <Label htmlFor="ai-mode" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 h-full hover:bg-accent/80 hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/10 [&:has([data-state=checked])]:border-primary cursor-pointer transition-all">
                    <Bot className="mb-2 h-5 w-5" />
                    <span className="font-semibold">AI Gestimuleerd</span>
                    <span className="text-xs font-normal text-muted-foreground mt-1">met open vragen en antwoorden</span>
                  </Label>
                </div>
                
                <div>
                  <RadioGroupItem value="Predefined" id="predefined-mode" className="sr-only peer" />
                   <Label htmlFor="predefined-mode" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 h-full hover:bg-accent/80 hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/10 [&:has([data-state=checked])]:border-primary cursor-pointer transition-all">
                    <Play className="mb-2 h-5 w-5" />
                    <span className="font-semibold">Vast Scenario</span>
                    <span className="text-xs font-normal text-muted-foreground mt-1">met gesloten (multiple choice) vragen</span>
                  </Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground mt-3">Kies 'Vast Scenario' voor een snelle, voorspelbare ervaring of 'AI Gestimuleerd' voor dynamische, onverwachte gebeurtenissen en open antwoorden.</p>
          </div>

          <Button size="lg" onClick={startGame}>
            <Play className="mr-2" />
            Start de Simulatie
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
