
"use client"

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Clock, Calendar, CheckCircle2 } from 'lucide-react';
import { GameLayout } from '../GameLayout';

export default function WaitingNextDayScreen() {
    const { gameState } = useGame();
    
    // The round that was just finished
    const finishedRound = gameState.history.length > 0 
        ? Math.max(...gameState.history.map(h => h.round))
        : gameState.round - 1;

    return (
        <GameLayout title="Maand Afgesloten" subtitle="Wachten op de volgende speeldag">
            <div className="flex items-center justify-center py-12">
                <Card className="w-full max-w-2xl text-center border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500">
                    <CardHeader className="items-center bg-primary/5 p-8">
                        <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                            <CheckCircle2 size={48} />
                        </div>
                        <CardTitle className="font-bold text-3xl">Besluit voor deze maand staat!</CardTitle>
                        <CardDescription className="text-sm font-medium">
                            Goed gewerkt, bestuurders. Ronde {finishedRound} is succesvol afgerond.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-6">
                        <div className="p-6 rounded-xl border bg-muted/30 space-y-4">
                            <div className="flex items-center justify-center gap-3 text-primary">
                                <Calendar className="h-6 w-6" />
                                <span className="font-bold">Volgende ronde: Morgen</span>
                            </div>
                            <p className="text-muted-foreground leading-relaxed text-sm px-4">
                                Omdat dit team in de <strong>Dagelijkse Modus</strong> speelt, start de volgende maand (Ronde {gameState.round}) pas om middernacht (00:00). 
                            </p>
                            <div className="pt-4 flex flex-col items-center gap-2">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    <Clock className="h-4 w-4" />
                                    <span>Tijd tot volgende maand:</span>
                                </div>
                                <p className="text-3xl font-mono font-black text-primary">
                                    {formatLongTime(gameState.timeLeft)}
                                </p>
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground italic">
                            Tip: Gebruik de tussentijd om de chat te raadplegen of de geschiedenis van het fonds te bekijken in de zijbalk.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}

function formatLongTime(seconds: number) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
