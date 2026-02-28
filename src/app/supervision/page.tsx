'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Smile, Meh, Frown, Landmark, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { TimelineEvent } from '@/lib/types';
import { MAX_STRIKES } from '@/lib/game-state';

// Revised sentiment logic based on strikes and regulator-specific performance
const getSentiment = (strikes: number, reputation: number) => {
    if (strikes >= 2 || reputation < 40) {
        return { Icon: Frown, color: 'text-destructive', text: 'Kritiek' };
    }
    if (strikes === 1 || reputation < 75) {
        return { Icon: Meh, color: 'text-amber-500', text: 'Zorgelijk' };
    }
    return { Icon: Smile, color: 'text-primary', text: 'Positief' };
};

// Calculate reputation based on history and strikes
const calculateReputation = (regulator: 'DNB' | 'AFM', events: TimelineEvent[]) => {
    let reputation = 100;
    
    // Impact of strikes
    const strikes = events.filter(e => 
        e.type === 'regulatory' && e.regulator === regulator && e.description.includes('Onvoldoende')
    ).length;
    reputation -= strikes * 30;

    // Impact of monthly scores
    const domainScores = events.filter(e => e.type === 'score' && e.regulator === regulator);
    domainScores.forEach(e => {
        reputation += (e.score || 0);
    });

    return { reputation: Math.max(0, Math.min(100, reputation)), strikes };
};

const RegulatorStatusCard = ({
    regulatorName,
    events,
}: {
    regulatorName: 'DNB' | 'AFM';
    events: TimelineEvent[];
}) => {
    const { reputation, strikes } = calculateReputation(regulatorName, events);
    const { Icon, color, text } = getSentiment(strikes, reputation);
    
    const regulatorStrikes = events.filter(e => 
        e.type === 'regulatory' && e.regulator === regulatorName && e.description.includes('Onvoldoende')
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-xl">{regulatorName}</CardTitle>
                        <CardDescription>Reputatie: {reputation}/100</CardDescription>
                    </div>
                    <div className={`flex items-center gap-2 font-semibold ${color}`}>
                        <Icon className="h-6 w-6" />
                        <span>{text}</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        {regulatorName === 'AFM' 
                            ? "De AFM ziet toe op eerlijke communicatie en het sentiment van de deelnemers."
                            : "De DNB ziet toe op financiële stabiliteit en degelijk risicobeheer."
                        }
                    </p>
                    
                    {regulatorStrikes.length > 0 && (
                        <div className="space-y-3 pt-2">
                             <p className="text-xs font-bold text-destructive uppercase tracking-wider">Aanwijzingen:</p>
                            {regulatorStrikes.map((event, index) => (
                                <div key={index} className="p-3 rounded-md border border-destructive/20 bg-destructive/5 text-sm">
                                    <p className="font-semibold text-destructive">Aanwijzing in Ronde {event.round}</p>
                                    <blockquote className="mt-1 pl-3 border-l-2 border-destructive/50 italic text-destructive/80">
                                        {event.description.replace('Beoordeling: Onvoldoende.', '').trim()}
                                    </blockquote>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

export default function SupervisionPage() {
    const { gameState } = useGame();
    const regEvents = gameState.history.filter(event => event.regulator === 'DNB' || event.regulator === 'AFM');

    return (
        <div className="min-h-svh bg-muted/30">
            <header className="flex items-center justify-between p-4 border-b bg-background sticky top-0 z-10">
                <h1 className="text-xl font-semibold">Status Toezichthouders</h1>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="mr-2" />
                        Terug
                    </Link>
                </Button>
            </header>

            <main className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
                <Card className="border-primary/20 bg-primary/5">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Landmark className="h-8 w-8 text-primary" />
                            <div>
                                <CardTitle>Overzicht Toezicht</CardTitle>
                                <CardDescription>Uw reputatie bij de autoriteiten.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            U heeft in totaal <span className="font-bold text-foreground">{gameState.regulatoryStrikes}</span> van de maximaal {MAX_STRIKES} aanwijzingen.
                            Elke 'Onvoldoende' van een toezichthouder leidt tot een aanwijzing en een flinke deuk in uw reputatie. Bij {MAX_STRIKES} aanwijzingen is het spel direct voorbij.
                        </p>
                    </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                    <RegulatorStatusCard regulatorName="DNB" events={regEvents} />
                    <RegulatorStatusCard regulatorName="AFM" events={regEvents} />
                </div>
            </main>
        </div>
    );
}
