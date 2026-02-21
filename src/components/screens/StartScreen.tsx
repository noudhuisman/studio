"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Cookie, Play, Bot } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { ScenarioMode } from "@/lib/types";

export default function StartScreen() {
  const { startGame, gameState, setScenarioMode } = useGame();

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-2xl text-center shadow-2xl">
        <CardHeader className="items-center">
            <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                <Cookie size={48} />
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
             <Label className="font-semibold">Scenario Generatie</Label>
             <RadioGroup
                defaultValue={gameState.scenarioMode}
                onValueChange={(value: ScenarioMode) => setScenarioMode(value)}
                className="mt-2 flex justify-center gap-8"
              >
                <div>
                  <RadioGroupItem value="AI" id="ai-mode" className="sr-only" />
                  <Label htmlFor="ai-mode" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                    <Bot className="mb-3 h-6 w-6" />
                    AI Gestimuleerd
                  </Label>
                </div>
                
                <div>
                  <RadioGroupItem value="Predefined" id="predefined-mode" className="sr-only" />
                   <Label htmlFor="predefined-mode" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                    <Play className="mb-3 h-6 w-6" />
                    Vast Scenario
                  </Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground mt-2">Kies 'Vast Scenario' voor een snelle, voorspelbare ervaring. U kunt de scenario's aanpassen in de code.</p>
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
