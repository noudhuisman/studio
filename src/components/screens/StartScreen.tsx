"use client";

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Bot } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { ScenarioMode } from "@/lib/types";
import React from "react";

const CookieIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22ZM9.64645 8.64645C9.84171 8.45118 10.1583 8.45118 10.3536 8.64645L11.3536 9.64645C11.5488 9.84171 11.5488 10.1583 11.3536 10.3536C11.1583 10.5488 10.8417 10.5488 10.6464 10.3536L9.64645 9.35355C9.45118 9.15829 9.45118 8.84171 9.64645 8.64645ZM15 7C15.5523 7 16 7.44772 16 8C16 8.55228 15.5523 9 15 9C14.4477 9 14 8.55228 14 8C14 7.44772 14.4477 7 15 7ZM9 12C9.55228 12 10 12.4477 10 13C10 13.5523 9.55228 14 9 14C8.44772 14 8 13.5523 8 13C8 12.4477 8.44772 12 9 12ZM13.6464 13.6464C13.8417 13.4512 14.1583 13.4512 14.3536 13.6464L15.3536 14.6464C15.5488 14.8417 15.5488 15.1583 15.3536 15.3536C15.1583 15.5488 14.8417 15.5488 14.6464 15.3536L13.6464 14.3536C13.4512 14.1583 13.4512 13.8417 13.6464 13.6464ZM17 11C17.5523 11 18 11.4477 18 12C18 12.5523 17.5523 13 17 13C16.4477 13 16 12.5523 16 12C16 11.4477 16.4477 11 17 11Z"
      />
    </svg>
);


export default function StartScreen() {
  const { startGame, gameState, setScenarioMode } = useGame();

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-2xl text-center shadow-2xl">
        <CardHeader className="items-center">
            <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                <CookieIcon className="h-12 w-12" />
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
                  <RadioGroupItem value="AI" id="ai-mode" className="sr-only peer" />
                  <Label htmlFor="ai-mode" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/50 [&:has([data-state=checked])]:border-primary cursor-pointer">
                    <Bot className="mb-3 h-6 w-6" />
                    AI Gestimuleerd
                  </Label>
                </div>
                
                <div>
                  <RadioGroupItem value="Predefined" id="predefined-mode" className="sr-only peer" />
                   <Label htmlFor="predefined-mode" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/50 [&:has([data-state=checked])]:border-primary cursor-pointer">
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
