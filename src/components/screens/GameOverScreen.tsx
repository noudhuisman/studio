
"use client"

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldOff, Repeat } from "lucide-react";
import { MAX_STRIKES } from "@/lib/game-state";

export default function GameOverScreen() {
    const { gameState, resetGame } = useGame();

    // Look for the last regulatory assessment in history if the modal state was cleared
    const lastRegEvent = [...gameState.history].reverse().find(e => e.type === 'regulatory');
    const finalFeedback = lastRegEvent?.description || "Het bestuur heeft onvoldoende punten gescoord bij de toezichthouder.";

    return (
        <div className="flex items-center justify-center min-h-svh bg-background">
            <Card className="w-full max-w-2xl text-center border-destructive border-2 animate-in fade-in-0 zoom-in-95 duration-500">
                <CardHeader className="items-center">
                    <div className="p-4 rounded-full bg-destructive/10 text-destructive mb-4">
                        <ShieldOff size={48} />
                    </div>
                    <CardTitle className="font-bold text-3xl text-destructive">Game Over</CardTitle>
                    <CardDescription className="text-sm">
                        {gameState.fundName} is onder toezicht gesteld.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-muted-foreground">
                        Helaas, na {gameState.regulatoryStrikes} onvoldoende beoordelingen van de toezichthouders, is uw bestuur uit zijn functie ontheven. Het fonds wordt nu direct beheerd door de autoriteiten. Dit markeert het einde van uw termijn.
                    </p>
                     <div className="text-left bg-muted/50 p-4 rounded-lg">
                        <h4 className="font-semibold">Laatste Beoordeling</h4>
                        <blockquote className="mt-2 pl-4 border-l-2 italic text-muted-foreground">
                            "{finalFeedback}"
                        </blockquote>
                     </div>
                    <p className="font-semibold">
                       Een goede relatie met de toezichthouder is cruciaal voor het succes van een pensioenfonds.
                    </p>
                    <Button size="lg" variant="destructive" onClick={resetGame}>
                        <Repeat className="mr-2" />
                        Probeer het Opnieuw
                    </Button>
                    <p className="text-xs text-muted-foreground pt-4">
                        Heeft u feedback? Stuur een e-mail naar <a href="mailto:the-creator-of@happyappy.nl" className="underline">the-creator-of@happyappy.nl</a>.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
