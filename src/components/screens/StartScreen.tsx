"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, Play } from "lucide-react";

export default function StartScreen() {
  const { startGame, gameState } = useGame();

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-2xl text-center shadow-2xl">
        <CardHeader className="items-center">
            <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                <Bot size={48} />
            </div>
          <CardTitle className="font-headline text-4xl">Welkom bij PensioenMeester</CardTitle>
          <CardDescription className="text-base">
            De simulatie voor het bestuur van {gameState.fundName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-muted-foreground">
            Stap in de schoenen van een pensioenfondsbestuur en navigeer door de uitdagingen van de nieuwe Wet Toekomst Pensioenen. Neem cruciale beslissingen, reageer op marktontwikkelingen en sta de toezichthouders te woord. Bent u klaar om de toekomst van pensioen te beheren?
          </p>
          <Button size="lg" onClick={startGame}>
            <Play className="mr-2" />
            Start de Simulatie
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
