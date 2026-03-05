'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Hand, Drama, ShieldCheck, Star, Users, Quote } from 'lucide-react';
import Link from 'next/link';
import { TimelineEvent } from '@/lib/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

const eventIcons: Record<string, JSX.Element> = {
    report: <FileText className="h-4 w-4 text-muted-foreground" />,
    decision: <Hand className="h-4 w-4 text-muted-foreground" />,
    event: <Drama className="h-4 w-4 text-muted-foreground" />,
    regulatory: <ShieldCheck className="h-4 w-4 text-destructive" />,
    score: <Star className="h-4 w-4 text-amber-500" />
};

export default function TimelinePage() {
    const { gameState, setViewingRound } = useGame();
    const router = useRouter();
    // Show in chronological order for the timeline page
    const timelineEvents = gameState.history;

    const handleEventClick = (round: number) => {
        if (round >= 2 && round <= gameState.round) {
            setViewingRound(round);
            router.push('/');
        } else if (round === 1) {
            setViewingRound(null);
            router.push('/');
        }
    };

    const renderEventContent = (event: TimelineEvent) => (
        <CardContent className="space-y-4">
            <div className="p-3 rounded bg-muted/30 border-l-4 border-primary/20 relative">
                <Quote className="absolute -top-2 -left-1 h-4 w-4 text-primary/10" />
                <p className="text-sm font-medium leading-relaxed italic text-foreground/80">"{event.description}"</p>
            </div>
            
            {event.approvers && event.approvers.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/50">
                    <div className="flex items-center gap-1.5">
                        <Users className="h-3 w-3 text-muted-foreground" />
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Vastgesteld door Bestuur:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {event.approvers.map((name, i) => (
                            <Badge key={i} variant="secondary" className="text-[9px] font-bold px-2 py-0 h-4 bg-primary/10 text-primary hover:bg-primary/15 border-none">
                                {name}
                            </Badge>
                        ))}
                    </div>
                </div>
            )}
        </CardContent>
    );

    return (
        <div className="flex flex-col h-screen bg-muted/30 text-foreground">
            <header className="flex items-center justify-between p-4 border-b shrink-0 bg-background">
                <h1 className="text-xl font-semibold">Volledige Tijdlijn</h1>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="mr-2" />
                        Terug naar het Spel
                    </Link>
                </Button>
            </header>

            {/* Mobile (Vertical) View */}
            <main className="flex-grow p-4 md:hidden overflow-y-auto">
                <div className="relative pl-4">
                    <div className="absolute left-[1.10rem] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                    {timelineEvents.map((event, index) => (
                        <div key={index} className="relative pl-10 pb-8 last:pb-0">
                            <div className="absolute -left-1.5 top-5 flex items-center justify-center w-8 h-8">
                                <div className={cn(
                                    "w-3 h-3 rounded-full ring-4 ring-background",
                                    event.type === 'score' && event.score !== undefined && event.score < 0 ? 'bg-destructive' : 'bg-primary'
                                )}></div>
                            </div>
                            <Card className="w-full cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]" onClick={() => handleEventClick(event.round)}>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <Badge variant="secondary">Ronde {event.round}</Badge>
                                        {eventIcons[event.type]}
                                    </div>
                                    <CardTitle className="text-base pt-2">
                                        {event.title} 
                                        {event.score !== undefined && (
                                            <span className={cn(
                                                "ml-1",
                                                event.score > 0 ? "text-primary" : event.score < 0 ? "text-destructive" : "text-muted-foreground"
                                            )}>
                                                ({event.score > 0 ? '+':''}{event.score})
                                            </span>
                                        )}
                                    </CardTitle>
                                </CardHeader>
                                {renderEventContent(event)}
                            </Card>
                        </div>
                    ))}
                </div>
            </main>

            {/* Desktop (Horizontal) View */}
            <main className="hidden md:flex flex-grow items-center p-6">
                <ScrollArea className="w-full">
                    <div className="flex w-max space-x-6 p-4">
                    {timelineEvents.map((event, index) => (
                        <Card 
                            key={index} 
                            className="w-96 shrink-0 cursor-pointer transition-transform hover:scale-[1.05] active:scale-[0.95] flex flex-col"
                            onClick={() => handleEventClick(event.round)}
                        >
                            <CardHeader className="shrink-0">
                                <div className="flex items-center justify-between">
                                    <Badge variant="secondary">Ronde {event.round}</Badge>
                                    {eventIcons[event.type]}
                                </div>
                                <CardTitle className="text-base pt-2">
                                    {event.title} 
                                    {event.score !== undefined && (
                                        <span className={cn(
                                            "ml-1",
                                            event.score > 0 ? "text-primary" : event.score < 0 ? "text-destructive" : "text-muted-foreground"
                                        )}>
                                            ({event.score > 0 ? '+':''}{event.score})
                                        </span>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            {renderEventContent(event)}
                        </Card>
                    ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </main>
        </div>
    );
}
