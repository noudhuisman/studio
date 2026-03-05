'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Hand, Drama, ShieldCheck, Star, Users, Quote, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { TimelineEvent } from '@/lib/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function TimelinePage() {
    const { gameState, setViewingRound } = useGame();
    const router = useRouter();
    
    // Group events by round
    const groupedRounds = React.useMemo(() => {
        const rounds: Record<number, {
            round: number;
            report?: TimelineEvent;
            decision?: TimelineEvent;
            evaluations: TimelineEvent[];
            regulatory: TimelineEvent[];
            totalScore: number;
        }> = {};

        gameState.history.forEach(event => {
            if (!rounds[event.round]) {
                rounds[event.round] = {
                    round: event.round,
                    evaluations: [],
                    regulatory: [],
                    totalScore: 0
                };
            }
            
            if (event.type === 'report') rounds[event.round].report = event;
            if (event.type === 'decision') rounds[event.round].decision = event;
            if (event.type === 'score') {
                rounds[event.round].evaluations.push(event);
                rounds[event.round].totalScore += (event.score || 0);
            }
            if (event.type === 'regulatory') {
                rounds[event.round].regulatory.push(event);
                rounds[event.round].totalScore += (event.score || 0);
            }
        });

        return Object.values(rounds).sort((a, b) => a.round - b.round);
    }, [gameState.history]);

    const handleEventClick = (round: number) => {
        if (round >= 2 && round <= gameState.round) {
            setViewingRound(round);
            router.push('/');
        } else if (round === 1) {
            setViewingRound(null);
            router.push('/');
        }
    };

    const renderRoundCard = (group: any) => (
        <Card 
            className="w-full md:w-96 shrink-0 cursor-pointer transition-all hover:border-primary/50 shadow-sm flex flex-col"
            onClick={() => handleEventClick(group.round)}
        >
            <CardHeader className="pb-3 border-b bg-muted/10">
                <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-bold">Ronde {group.round}</Badge>
                    {group.totalScore !== 0 && (
                        <Badge className={cn(
                            "font-mono",
                            group.totalScore > 0 ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
                        )}>
                            {group.totalScore > 0 ? '+' : ''}{group.totalScore} ptn
                        </Badge>
                    )}
                </div>
                <CardTitle className="text-base pt-2 line-clamp-2">
                    {group.report?.title || group.decision?.title || `Overzicht Ronde ${group.round}`}
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 flex-1">
                {group.report && (
                    <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                            <TrendingUp className="h-3 w-3" /> Situatie
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 italic">{group.report.description}</p>
                    </div>
                )}

                {group.decision && (
                    <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                            <Hand className="h-3 w-3" /> Besluit Bestuur
                        </div>
                        <div className="p-2 rounded bg-primary/5 border-l-2 border-primary relative">
                            <Quote className="absolute -top-1 -left-1 h-3 w-3 text-primary/20" />
                            <p className="text-xs font-medium leading-relaxed italic line-clamp-3">"{group.decision.description}"</p>
                        </div>
                        {group.decision.approvers && group.decision.approvers.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                                {group.decision.approvers.map((name: string, i: number) => (
                                    <Badge key={i} variant="secondary" className="text-[8px] h-4 px-1.5 bg-primary/10 text-primary border-none">
                                        {name}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {group.regulatory.length > 0 && (
                    <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                            <ShieldCheck className="h-3 w-3 text-primary" /> Toezicht Interactie
                        </div>
                        {group.regulatory.map((reg: any, i: number) => (
                            <div key={i} className="space-y-1.5">
                                <div className="text-[10px] leading-tight">
                                    <span className="font-bold text-foreground">{reg.regulator}:</span> {reg.description}
                                </div>
                                {reg.approvers && reg.approvers.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {reg.approvers.map((name: string, j: number) => (
                                            <Badge key={j} variant="secondary" className="text-[7px] h-3.5 px-1 bg-primary/5 text-primary/70 border-none">
                                                {name}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {group.evaluations.length > 0 && (
                    <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                            <Star className="h-3 w-3 text-amber-500" /> Feedback
                        </div>
                        {group.evaluations.map((ev: any, i: number) => (
                            <div key={i} className="text-[10px] leading-tight">
                                <span className="font-bold text-foreground">{ev.regulator}:</span> {ev.description}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );

    return (
        <div className="flex flex-col h-screen bg-muted/30 text-foreground">
            <header className="flex items-center justify-between p-4 border-b shrink-0 bg-background">
                <div className="space-y-0.5">
                    <h1 className="text-xl font-semibold">Tijdlijn Bestuur</h1>
                    <p className="text-xs text-muted-foreground">Bundeling van gebeurtenissen en besluiten per maand.</p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="mr-2" />
                        Terug
                    </Link>
                </Button>
            </header>

            {/* Mobile (Vertical) View */}
            <main className="flex-grow p-4 md:hidden overflow-y-auto">
                <div className="relative pl-2 space-y-6">
                    <div className="absolute left-[1.10rem] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                    {groupedRounds.map((group, index) => (
                        <div key={index} className="relative pl-8">
                            <div className="absolute -left-1.5 top-5 flex items-center justify-center w-8 h-8">
                                <div className="w-3 h-3 rounded-full ring-4 ring-background bg-primary"></div>
                            </div>
                            {renderRoundCard(group)}
                        </div>
                    ))}
                </div>
            </main>

            {/* Desktop (Horizontal) View */}
            <main className="hidden md:flex flex-grow items-center p-6">
                <ScrollArea className="w-full">
                    <div className="flex w-max space-x-6 p-4">
                        {groupedRounds.map((group, index) => (
                            <React.Fragment key={index}>
                                {renderRoundCard(group)}
                            </React.Fragment>
                        ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </main>
        </div>
    );
}
