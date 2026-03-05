
"use client"

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldOff, Repeat } from "lucide-react";
import { GameLayout } from "../GameLayout";

export default function GameOverScreen() {
    const { gameState, resetGame } = useGame();

    // Look for the last regulatory assessment in history if the modal state was cleared
    const lastRegEvent = [...gameState.history].reverse().find(e => e.type === 'regulatory');
    const finalFeedback = lastRegEvent?.description || "Het bestuur heeft onvoldoende punten gescoord bij de toezichthouder.";

    return (
        <GameLayout title="Game Over" subtitle="Het bestuur is uit zijn functie ontheven.">
            <div className="flex items-center justify-center py-12">
                <Card className="w-full max-w-2xl text-center border-destructive border-2 animate-in fade-in-0 zoom-in-95 duration-500 shadow-2xl">
                    <CardHeader className="items-center bg-destructive/5 p-8">
                        <div className="p-4 rounded-full bg-destructive/10 text-destructive mb-4">
                            <ShieldOff size={48} />
                        </div>
                        <CardTitle className="font-bold text-3xl text-destructive">Onder Toezicht Gesteld</CardTitle>
                        <CardDescription className="text-sm font-medium">
                            {gameState.fundName} wordt nu direct beheerd door de autoriteiten.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6">
                        <p className="text-muted-foreground leading-relaxed">
                            Helaas, na {gameState.regulatoryStrikes} onvoldoende beoordelingen van de toezichthouders, is uw bestuur uit zijn functie ontheven. Dit markeert het einde van uw termijn. U kunt de geschiedenis in de zijbalk bekijken om te zien waar het misging.
                        </p>
                        <div className="text-left bg-muted/50 p-6 rounded-lg border border-destructive/20">
                            <h4 className="font-bold text-destructive text-sm uppercase tracking-wider mb-2">Laatste Beoordeling</h4>
                            <blockquote className="pl-4 border-l-2 border-destructive/30 italic text-muted-foreground text-sm">
                                "{finalFeedback}"
                            </blockquote>
                        </div>
                        <div className="pt-4">
                            <Button size="lg" variant="destructive" onClick={resetGame} className="px-8 font-bold">
                                <Repeat className="mr-2 h-5 w-5" />
                                Start een Nieuwe Simulatie
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground pt-4">
                            Heeft u feedback voor de makers? Stuur een e-mail naar <a href="mailto:the-creator-of@happyappy.nl" className="underline hover:text-primary">the-creator-of@happyappy.nl</a>.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}
