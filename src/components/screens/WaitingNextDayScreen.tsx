
"use client"

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Clock, Calendar, CheckCircle2, Calculator, TrendingUp } from 'lucide-react';
import { GameLayout } from '../GameLayout';
import { cn } from '@/lib/utils';

export default function WaitingNextDayScreen() {
    const { gameState } = useGame();
    
    // The round that was just finished is actually gameState.round - 1
    // since advancesRound increments the state round.
    const finishedRound = gameState.round - 1;

    const prevRoundEvents = React.useMemo(() => {
        return gameState.history.filter(e => e.round === finishedRound);
    }, [finishedRound, gameState.history]);

    const breakdown = React.useMemo(() => {
        const decision = prevRoundEvents.find(e => e.type === 'decision');
        const scores = prevRoundEvents.filter(e => e.type === 'score');
        const interventions = prevRoundEvents.filter(e => e.type === 'regulatory');

        const totalChange = (decision?.consensusPenalty || 0) + 
            scores.reduce((a, b) => a + (b.score || 0), 0) +
            interventions.reduce((a, b) => a + (b.totalScoreChange || 0), 0);

        return {
            totalChange,
            consensusPenalty: decision?.consensusPenalty || 0,
            baseScores: scores.map(s => ({ label: s.regulator || 'Toezicht', score: s.score || 0 })),
            interventionScores: interventions.map(i => ({ label: `Interventie ${i.regulator}`, score: i.totalScoreChange || 0 }))
        };
    }, [prevRoundEvents]);

    return (
        <GameLayout title="Maand Afgesloten" subtitle="Wachten op de volgende speeldag">
            <div className="flex items-center justify-center py-6 md:py-12">
                <div className="w-full max-w-2xl space-y-6">
                    <Card className="text-center border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="items-center bg-primary/5 p-8 border-b">
                            <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
                                <CheckCircle2 size={48} />
                            </div>
                            <CardTitle className="font-bold text-3xl">Besluit voor Ronde {finishedRound} staat!</CardTitle>
                            <CardDescription className="text-sm font-medium">
                                Goed gewerkt, bestuurders. De koers voor deze maand is vastgelegd.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-8 space-y-8">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="p-6 rounded-xl border bg-muted/30 space-y-4 text-center flex flex-col justify-center">
                                    <div className="flex items-center justify-center gap-2 text-primary mb-1">
                                        <Calendar className="h-5 w-5" />
                                        <span className="font-bold text-sm uppercase tracking-wider">Volgende Ronde</span>
                                    </div>
                                    <p className="text-muted-foreground leading-relaxed text-xs">
                                        De volgende maand (Ronde {gameState.round}) start om middernacht (00:00). 
                                    </p>
                                    <div className="pt-2 flex flex-col items-center gap-1">
                                        <p className="text-[10px] font-bold uppercase text-muted-foreground">Tijd tot start:</p>
                                        <p className="text-2xl font-mono font-black text-primary">
                                            {formatLongTime(gameState.timeLeft)}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-6 rounded-xl border bg-card shadow-sm space-y-4 text-left">
                                    <div className="flex items-center gap-2 text-primary mb-1">
                                        <Calculator className="h-5 w-5" />
                                        <span className="font-bold text-sm uppercase tracking-wider">Resultaat Ronde {finishedRound}</span>
                                    </div>
                                    <div className="space-y-2">
                                        {breakdown.baseScores.map((s, i) => (
                                            <div key={i} className="flex justify-between items-center text-[11px] p-2 rounded bg-muted/20">
                                                <span className="font-medium">{s.label} oordeel</span>
                                                <span className={cn("font-bold", s.score >= 0 ? "text-primary" : "text-destructive")}>
                                                    {s.score >= 0 ? '+' : ''}{s.score}
                                                </span>
                                            </div>
                                        ))}
                                        {breakdown.interventionScores.map((s, i) => (
                                            <div key={i} className="flex justify-between items-center text-[11px] p-2 rounded bg-destructive/5 border border-destructive/10">
                                                <span className="font-medium text-destructive">{s.label}</span>
                                                <span className="font-bold text-destructive">{s.score}</span>
                                            </div>
                                        ))}
                                        {breakdown.consensusPenalty !== 0 && (
                                            <div className="flex justify-between items-center text-[11px] p-2 rounded bg-amber-50 border border-amber-100">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-amber-800">Consensus Penalty</span>
                                                    <span className="text-[9px] text-amber-600 italic">Niet akkoord door {Math.abs(breakdown.consensusPenalty)} lid/leden</span>
                                                </div>
                                                <span className="font-bold text-amber-700">{breakdown.consensusPenalty}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between items-center text-xs pt-2 border-t font-black">
                                            <span className="uppercase tracking-tighter">Totaal impact</span>
                                            <span className={cn(breakdown.totalChange >= 0 ? "text-primary" : "text-destructive")}>
                                                {breakdown.totalChange > 0 ? '+' : ''}{breakdown.totalChange} ptn
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-dashed">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Actuele Stand</p>
                                </div>
                                <p className="text-4xl font-black tracking-tighter">Score: {gameState.totalScore}</p>
                            </div>

                            <p className="text-[10px] text-muted-foreground italic">
                                Tip: Gebruik de tussentijd om de teamchat te raadplegen of de geschiedenis te bekijken.
                            </p>
                        </CardContent>
                    </Card>
                </div>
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
