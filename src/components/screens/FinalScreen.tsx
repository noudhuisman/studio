"use client"

import { useGame } from "@/contexts/GameContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Repeat, Star } from "lucide-react";
import { GameLayout } from "../GameLayout";

export default function FinalScreen() {
    const { gameState, resetGame } = useGame();
    
    const finalScore = gameState.totalScore;
    
    const getPerformanceMessage = () => {
        if (finalScore >= 100) {
            return "Uitstekend werk! U heeft het fonds met vaste hand door een bewogen jaar geleid. De deelnemers kunnen op u rekenen.";
        }
        if (finalScore >= 75) {
            return "Goed gedaan. U heeft de meeste uitdagingen het hoofd geboden. Er zijn leerpunten, maar de basis is solide.";
        }
        return "Het was een moeilijk jaar. De toezichthouders hebben hun zorgen geuit en er is werk aan de winkel om het vertrouwen te herstellen.";
    }

    const roundPerformance = gameState.roundScores.reduce((acc, s) => acc + s.score, 0);

    const stars = Math.max(0, Math.min(5, Math.floor(finalScore / 20)));

    return (
        <GameLayout title="Einde Simulatie" subtitle="Het jaar is voorbij. Tijd om de balans op te maken.">
            <div className="flex items-center justify-center py-12">
                <Card className="w-full max-w-2xl text-center overflow-hidden border-2 border-accent/50 shadow-2xl animate-in fade-in zoom-in-90 duration-500">
                    <CardHeader className="items-center bg-muted/30 p-8">
                        <Trophy className="h-20 w-20 text-accent drop-shadow-lg animate-in zoom-in-50 delay-150 duration-500" />
                        <CardTitle className="font-bold text-3xl mt-4">Jaar Afgesloten!</CardTitle>
                        <CardDescription className="text-sm">
                            Uw prestatie als bestuur van {gameState.fundName}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-8">
                        <div className="relative inline-block">
                             <p className="text-8xl font-bold text-primary drop-shadow-md animate-in zoom-in-125 delay-300 duration-700">{finalScore}</p>
                             <p className="text-lg font-semibold text-muted-foreground -mt-2">Eindscore</p>
                        </div>
                        
                        <div className="flex justify-center gap-2">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="animate-in zoom-in-50" style={{ animationDelay: `${600 + i * 100}ms`, animationFillMode: 'backwards' }}>
                                    <Star className={`h-10 w-10 transition-colors duration-300 ${i < stars ? 'text-accent fill-accent' : 'text-muted/30'}`} />
                                </div>
                            ))}
                        </div>

                        <p className="text-base pt-4">{getPerformanceMessage()}</p>

                        <div className="text-left bg-muted/50 p-4 rounded-lg space-y-2 text-sm">
                            <h4 className="font-semibold">Score Overzicht</h4>
                            <div className="flex justify-between"><span>Basis Score:</span> <span>100</span></div>
                             <div className="flex justify-between">
                                <span>Bestuursprestaties:</span> 
                                <span className={roundPerformance >= 0 ? 'text-green-600' : 'text-destructive'}>
                                    {roundPerformance >= 0 ? '+' : ''}{roundPerformance}
                                </span>
                            </div>
                            <div className="flex justify-between"><span>Aanwijzingen ({gameState.regulatoryStrikes} x -25):</span> <span className="text-destructive">-{gameState.regulatoryStrikes * 25}</span></div>
                            <div className="border-t my-2"></div>
                            <div className="flex justify-between font-bold"><span>Eindscore:</span> <span>{finalScore}</span></div>
                        </div>

                        <Button size="lg" onClick={resetGame}>
                            <Repeat className="mr-2" />
                            Speel Opnieuw
                        </Button>
                        <p className="text-xs text-muted-foreground pt-4">
                            Heeft u feedback? Stuur een e-mail naar <a href="mailto:feedback@pensioenfondssim.nl" className="underline">feedback@pensioenfondssim.nl</a>.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}
