
'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Hand, Drama, ShieldCheck, Star, Users, Quote, TrendingUp, Landmark, AlertCircle, History } from 'lucide-react';
import Link from 'next/link';
import { TimelineEvent } from '@/lib/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function TimelinePage() {
    const { gameState, setViewingRound, setViewingIntervention } = useGame();
    const router = useRouter();
    
    const timelineItems = React.useMemo(() => {
        const items: any[] = [];
        const rounds = [...new Set(gameState.history.map(e => e.round))].sort((a, b) => a - b);

        rounds.forEach(r => {
            const events = gameState.history.filter(e => e.round === r);
            
            const report = events.find(e => e.type === 'report');
            const decision = events.find(e => e.type === 'decision');
            const evaluations = events.filter(e => e.type === 'score');
            
            if (report || decision || r === 1) {
                items.push({
                    id: `round-${r}`,
                    type: 'round',
                    round: r,
                    report,
                    decision,
                    evaluations,
                    title: report?.title || decision?.title || (r === 1 ? "Inrichting van het Fonds" : `Maandoverzicht Ronde ${r}`),
                    totalScore: evaluations.reduce((acc, s) => acc + (s.score || 0), 0)
                });
            }

            const regulatoryEvents = events.filter(e => e.type === 'regulatory');
            regulatoryEvents.forEach((reg) => {
                const historyIndex = gameState.history.indexOf(reg);
                items.push({
                    id: `reg-${historyIndex}`,
                    type: 'intervention',
                    round: r,
                    regulator: reg.regulator,
                    title: `Tussenronde: Interventie ${reg.regulator}`,
                    description: reg.description,
                    score: reg.score,
                    approvers: reg.approvers,
                    historyIndex
                });
            });
        });

        return items;
    }, [gameState.history]);

    const handleItemClick = (item: any) => {
        if (item.type === 'intervention') {
            setViewingIntervention(item.historyIndex);
            router.push('/');
        } else {
            if (item.round >= 1 && item.round <= gameState.round) {
                setViewingRound(item.round);
                router.push('/');
            }
        }
    };

    const renderCard = (item: any) => {
        if (item.type === 'round') {
            return (
                <Card 
                    className="w-full md:w-96 shrink-0 cursor-pointer transition-all hover:border-primary/50 shadow-sm flex flex-col h-full"
                    onClick={() => handleItemClick(item)}
                >
                    <CardHeader className="pb-3 border-b bg-muted/10">
                        <div className="flex items-center justify-between">
                            <Badge variant="outline" className="font-bold">Ronde {item.round}</Badge>
                            {item.totalScore !== 0 && (
                                <Badge className={cn(
                                    "font-mono",
                                    item.totalScore > 0 ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
                                )}>
                                    {item.totalScore > 0 ? '+' : ''}{item.totalScore} ptn
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-base pt-2 line-clamp-2">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4 flex-1">
                        {item.report && (
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                                    <TrendingUp className="h-3 w-3" /> Situatie
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2 italic">{item.report.description}</p>
                            </div>
                        )}

                        {item.decision && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                                    <Hand className="h-3 w-3" /> Besluit Bestuur
                                </div>
                                <div className="p-2 rounded bg-primary/5 border-l-2 border-primary relative">
                                    <Quote className="absolute -top-1 -left-1 h-3 w-3 text-primary/20" />
                                    <p className="text-xs font-medium leading-relaxed italic line-clamp-3">"{item.decision.description}"</p>
                                </div>
                            </div>
                        )}

                        {item.evaluations.length > 0 && (
                            <div className="space-y-2 pt-2 border-t">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                                    <Star className="h-3 w-3 text-amber-500" /> Feedback
                                </div>
                                {item.evaluations.map((ev: any, i: number) => (
                                    <div key={i} className="text-[10px] leading-tight">
                                        <span className="font-bold text-foreground">{ev.regulator}:</span> {ev.description}
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            );
        }

        return (
            <Card 
                className="w-full md:w-96 shrink-0 cursor-pointer transition-all border-destructive/30 hover:border-destructive shadow-sm flex flex-col h-full bg-destructive/5"
                onClick={() => handleItemClick(item)}
            >
                <CardHeader className="pb-3 border-b bg-destructive/10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Badge variant="destructive" className="font-bold">Interventie</Badge>
                            <span className="text-[10px] font-bold text-destructive/70">RONDE {item.round}</span>
                        </div>
                        {item.score !== undefined && (
                            <Badge className={cn(
                                "font-mono",
                                item.score === 0 ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
                            )}>
                                {item.score > 0 ? '+' : ''}{item.score} ptn
                            </Badge>
                        )}
                    </div>
                    <CardTitle className="text-base pt-2 text-destructive flex items-center gap-2">
                        <Landmark className="h-4 w-4" /> {item.regulator}
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4 flex-1">
                    <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-destructive uppercase">
                            <ShieldCheck className="h-3 w-3" /> Beoordeling Toezicht
                        </div>
                        <div className="p-3 rounded-md bg-white/50 border border-destructive/20 text-xs leading-relaxed italic">
                            "{item.description}"
                        </div>
                    </div>
                    {item.approvers && item.approvers.length > 0 && (
                        <div className="space-y-1">
                            <span className="text-[9px] font-bold text-muted-foreground uppercase">Akkoord door:</span>
                            <div className="flex flex-wrap gap-1">
                                {item.approvers.map((name: string, i: number) => (
                                    <Badge key={i} variant="outline" className="text-[8px] h-4 px-1.5 py-0 bg-white/50">{name}</Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="flex flex-col h-screen bg-muted/30 text-foreground overflow-hidden">
            <header className="flex items-center justify-between p-4 border-b shrink-0 bg-background">
                <div className="space-y-0.5">
                    <h1 className="text-xl font-semibold">Tijdlijn Bestuur</h1>
                    <p className="text-xs text-muted-foreground">Overzicht van alle rondes en toezichthouder-interventies.</p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="mr-2" />
                        Terug
                    </Link>
                </Button>
            </header>

            <main className="flex-1 flex items-center min-h-0 bg-muted/10 relative">
                <ScrollArea className="w-full h-full pb-10">
                    <div className="flex items-stretch gap-6 p-8 h-[calc(100vh-12rem)]">
                        {timelineItems.map((item, index) => (
                            <div key={item.id} className="relative flex">
                                {renderCard(item)}
                                {index < timelineItems.length - 1 && (
                                    <div className="absolute -right-6 top-1/2 -translate-y-1/2 w-6 flex items-center justify-center">
                                        <div className="h-0.5 w-full bg-border"></div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <ScrollBar orientation="horizontal" className="h-3.5 bg-muted-foreground/60 hover:bg-muted-foreground/80 transition-colors" />
                </ScrollArea>
            </main>
        </div>
    );
}
