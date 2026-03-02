'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Hand, Drama, ShieldCheck, Star } from 'lucide-react';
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
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">{event.description}</p>
                                </CardContent>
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
                            className="w-80 shrink-0 cursor-pointer transition-transform hover:scale-[1.05] active:scale-[0.95]"
                            onClick={() => handleEventClick(event.round)}
                        >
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
                            <CardContent>
                                <p className="text-sm text-muted-foreground">{event.description}</p>
                            </CardContent>
                        </Card>
                    ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </main>
        </div>
    );
}
