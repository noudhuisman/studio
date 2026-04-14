
'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Hand, Drama, ShieldCheck, Star, Users, Quote, TrendingUp, Landmark, AlertCircle, History, Expand, Calculator } from 'lucide-react';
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
                    totalScore: evaluations.reduce((acc, s) => acc + (s.score || 0), 0),
                    consensusPenalty: decision?.consensusPenalty,
                    eventScore: decision?.score,
                    totalScoreChange: decision?.totalScoreChange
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
                    consensusPenalty: reg.consensusPenalty,
                    totalScoreChange: reg.totalScoreChange,
                    approvers: reg.approvers,
                    historyIndex,
                    isSatisfactory: reg.isSatisfactory ?? (reg.score !== undefined && reg.score >= 0)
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
            const displayTotalChange = item.totalScoreChange !== undefined ? item.totalScoreChange : (item.eventScore || 0) + (item.consensusPenalty || 0);
            
            return (
                <Card 
                    className="w-full md:w-96 shrink-0 cursor-pointer transition-all hover:border-primary/50 shadow-sm flex flex-col h-full overflow-hidden"
                    onClick={() => handleItemClick(item)}
                >
                    <CardHeader className="pb-3 border-b bg-muted/10 shrink-0">
                        <div className="flex items-center justify-between">
                            <Badge variant="outline" className="font-bold text-[10px]">Ronde {item.round}</Badge>
                            {(displayTotalChange !== 0 || item.round === 1) && (
                                <Badge className={cn(
                                    "font-mono text-[10px]",
                                    displayTotalChange >= 0 ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
                                )}>
                                    {displayTotalChange > 0 ? '+' : ''}{displayTotalChange} ptn
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-sm pt-2 line-clamp-2 leading-tight font-bold">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4 flex-1 overflow-y-auto min-h-0 custom-scrollbar">
                        {(item.consensusPenalty !== undefined && item.consensusPenalty !== 0) || (item.eventScore !== undefined && item.eventScore !== 0) ? (
                            <div className="p-2 rounded bg-muted/30 border border-muted/20 space-y-1">
                                <div className="flex items-center gap-1 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                    <Calculator className="h-3 w-3" /> Scoreverloop
                                </div>
                                <div className="space-y-0.5">
                                    {item.eventScore !== undefined && item.eventScore !== 0 && (
                                        <div className="flex justify-between text-[10px] font-medium">
                                            <span className="text-muted-foreground">Basis Score:</span>
                                            <span className={cn("font-bold", item.eventScore > 0 ? "text-primary" : "text-destructive")}>
                                                {item.eventScore > 0 ? '+' : ''}{item.eventScore} ptn
                                            </span>
                                        </div>
                                    )}
                                    {item.consensusPenalty !== undefined && item.consensusPenalty !== 0 && (
                                        <div className="flex justify-between text-[10px] font-medium">
                                            <span className="text-muted-foreground">Consensus Penalty:</span>
                                            <span className="text-destructive font-bold">{item.consensusPenalty} ptn</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}

                        {item.report && (
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                    <TrendingUp className="h-3 w-3" /> Situatie
                                </div>
                                <p className="text-[11px] leading-relaxed text-muted-foreground italic">{item.report.description}</p>
                            </div>
                        )}

                        {item.decision && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                    <Hand className="h-3 w-3" /> Besluit Bestuur
                                </div>
                                <div className="p-3 rounded-lg bg-primary/5 border-l-2 border-primary relative">
                                    <Quote className="absolute -top-1 -left-1 h-3 w-3 text-primary/20" />
                                    <p className="text-[11px] font-semibold leading-relaxed italic text-foreground/90 font-semibold">"{item.decision.description}"</p>
                                </div>
                            </div>
                        )}

                        {item.evaluations.length > 0 && (
                            <div className="space-y-2 pt-2 border-t">
                                <div className="flex items-center gap-1.5 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                    <Star className="h-3 w-3 text-amber-500" /> Toezicht Feedback
                                </div>
                                <div className="space-y-2">
                                    {item.evaluations.map((ev: any, i: number) => (
                                        <div key={i} className="text-[10px] leading-relaxed p-2 rounded bg-muted/20 border border-muted/30 flex justify-between items-start gap-2">
                                            <div className="flex-1">
                                                <span className="font-bold text-foreground block mb-0.5">{ev.regulator}</span>
                                                <span className="text-muted-foreground">{ev.description}</span>
                                            </div>
                                            <span className={cn("font-bold shrink-0", ev.score >= 0 ? "text-primary" : "text-destructive")}>
                                                {ev.score >= 0 ? '+' : ''}{ev.score}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            );
        }

        // Intervention items (Regulatory)
        const isSatisfactory = item.isSatisfactory;

        return (
            <Card 
                className={cn(
                    "w-full md:w-96 shrink-0 cursor-pointer transition-all shadow-sm flex flex-col h-full overflow-hidden",
                    isSatisfactory 
                        ? "border-primary/30 hover:border-primary bg-primary/5" 
                        : "border-destructive/30 hover:border-destructive bg-destructive/5"
                )}
                onClick={() => handleItemClick(item)}
            >
                <CardHeader className={cn(
                    "pb-3 border-b shrink-0",
                    isSatisfactory ? "bg-primary/10" : "bg-destructive/10"
                )}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Badge variant={isSatisfactory ? "default" : "destructive"} className="font-bold text-[10px]">Interventie</Badge>
                            <span className={cn(
                                "text-[9px] font-black uppercase",
                                isSatisfactory ? "text-primary/70" : "text-destructive/70"
                            )}>RONDE {item.round}</span>
                        </div>
                        {item.totalScoreChange !== undefined && item.totalScoreChange !== 0 && (
                            <Badge className={cn(
                                "font-mono text-[10px]",
                                item.totalScoreChange > 0 ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
                            )}>
                                {item.totalScoreChange > 0 ? '+' : ''}{item.totalScoreChange} ptn
                            </Badge>
                        )}
                    </div>
                    <CardTitle className={cn(
                        "text-sm pt-2 flex items-center gap-2 font-bold",
                        isSatisfactory ? "text-primary" : "text-destructive"
                    )}>
                        <Landmark className="h-4 w-4" /> {item.regulator}
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4 flex-1 overflow-y-auto min-h-0 custom-scrollbar">
                    <div className={cn(
                        "p-2 rounded border space-y-1",
                        isSatisfactory ? "bg-primary/10 border-primary/20" : "bg-destructive/10 border-destructive/20"
                    )}>
                        <div className={cn(
                            "flex items-center gap-1 text-[9px] font-black uppercase tracking-widest",
                            isSatisfactory ? "text-primary" : "text-destructive"
                        )}>
                            <Calculator className="h-3 w-3" /> Scoreverloop
                        </div>
                        <div className="space-y-0.5">
                            {item.score !== undefined && (
                                <div className="flex justify-between text-[10px] font-medium">
                                    <span className="text-muted-foreground">Toezicht Oordeel:</span>
                                    <span className={cn("font-bold", item.score >= 0 ? "text-primary" : "text-destructive")}>
                                        {item.score >= 0 ? '+' : ''}{item.score} ptn
                                    </span>
                                </div>
                            )}
                            {item.consensusPenalty !== undefined && item.consensusPenalty !== 0 && (
                                <div className="flex justify-between text-[10px] font-medium">
                                    <span className="text-muted-foreground">Consensus Penalty:</span>
                                    <span className="text-destructive font-bold">{item.consensusPenalty} ptn</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className={cn(
                            "flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest",
                            isSatisfactory ? "text-primary" : "text-destructive"
                        )}>
                            <ShieldCheck className="h-3 w-3" /> Beoordeling Toezicht
                        </div>
                        <div className={cn(
                            "p-3 rounded-lg border text-[11px] leading-relaxed italic font-medium shadow-inner",
                            isSatisfactory 
                                ? "bg-white/60 border-primary/20 text-primary/90" 
                                : "bg-white/60 border-destructive/20 text-destructive/90"
                        )}>
                            "{item.description}"
                        </div>
                    </div>
                    {item.approvers && item.approvers.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-muted">
                            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Akkoord door:</span>
                            <div className="flex flex-wrap gap-1.5">
                                {item.approvers.map((name: string, i: number) => (
                                    <Badge key={i} variant="outline" className={cn(
                                        "text-[9px] px-2 py-0 bg-white/50",
                                        isSatisfactory ? "border-primary/20 text-primary/80" : "border-destructive/20 text-destructive/80"
                                    )}>{name}</Badge>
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
            <header className="flex items-center justify-between p-4 border-b shrink-0 bg-background shadow-sm z-10">
                <div className="space-y-0.5">
                    <h1 className="text-xl font-black tracking-tight">Tijdlijn Bestuur</h1>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Alle besluiten en interventies op een rij</p>
                </div>
                <Button asChild variant="outline" size="sm" className="font-bold border-2">
                    <Link href="/">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Terug naar Spel
                    </Link>
                </Button>
            </header>

            <main className="flex-1 flex items-center min-h-0 bg-muted/10 relative">
                <ScrollArea className="w-full h-full pb-12">
                    <div className="flex items-stretch gap-8 p-8 h-[calc(100vh-10rem)] min-h-[500px]">
                        {timelineItems.map((item, index) => (
                            <div key={item.id} className="relative flex">
                                {renderCard(item)}
                                {index < timelineItems.length - 1 && (
                                    <div className="absolute -right-8 top-1/2 -translate-y-1/2 w-8 flex items-center justify-center">
                                        <div className="h-0.5 w-full bg-border border-t-2 border-dashed border-muted-foreground/30"></div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <ScrollBar orientation="horizontal" className="h-4 bg-muted-foreground/20 hover:bg-muted-foreground/40 transition-colors border-t border-muted-foreground/10" />
                </ScrollArea>
            </main>
            
            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(0,0,0,0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(0,0,0,0.2);
                }
            `}</style>
        </div>
    );
}
