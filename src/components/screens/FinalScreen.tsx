"use client"

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Repeat } from "lucide-react";
import { GameLayout } from "../GameLayout";

export default function FinalScreen() {
    const { gameState, resetGame } = useGame();
    
    // Placeholder scoring logic
    const finalScore = 100 - (gameState.regulatoryStrikes * 25);
    const getPerformanceMessage = () => {
        if (finalScore >= 80) {
            return "Uitstekend werk! U heeft het fonds met vaste hand door een bewogen jaar geleid. De deelnemers kunnen op u rekenen.";
        }
        if (finalScore >= 50) {
            return "Goed gedaan. U heeft de meeste uitdagingen het hoofd geboden. Er zijn leerpunten, maar de basis is solide.";
        }
        return "Het was een moeilijk jaar. De toezichthouders hebben hun zorgen geuit en er is werk aan de winkel om het vertrouwen te herstellen.";
    }

    return (
        <GameLayout title="Einde Simulatie" subtitle="Het jaar is voorbij. Tijd om de balans op te maken.">
            <div className="flex items-center justify-center py-12">
                <Card className="w-full max-w-2xl text-center">
                    <CardHeader className="items-center">
                        <div className="p-4 rounded-full bg-accent/20 text-accent mb-4">
                            <Trophy size={48} />
                        </div>
                        <CardTitle className="font-bold text-3xl">Jaar Afgesloten</CardTitle>
                        <CardDescription className="text-sm">
                            Uw prestatie als bestuur van {gameState.fundName}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                             <p className="text-5xl font-bold text-primary">{finalScore}</p>
                             <p className="text-muted-foreground">Eindscore</p>
                        </div>
                        
                        <p className="text-base">{getPerformanceMessage()}</p>

                        <div className="text-left bg-muted/50 p-4 rounded-lg space-y-2 text-sm">
                            <h4 className="font-semibold">Score Overzicht</h4>
                            <div className="flex justify-between"><span>Basis Score:</span> <span>100</span></div>
                            <div className="flex justify-between"><span>Aanwijzingen ({gameState.regulatoryStrikes} x -25):</span> <span className="text-destructive">-{gameState.regulatoryStrikes * 25}</span></div>
                            <div className="border-t my-2"></div>
                            <div className="flex justify-between font-bold"><span>Eindscore:</span> <span>{finalScore}</span></div>
                        </div>

                        <Button size="lg" onClick={resetGame}>
                            <Repeat className="mr-2" />
                            Speel Opnieuw
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}
