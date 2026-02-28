
'use client';

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Smile, Meh, Frown, Landmark, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { TimelineEvent } from '@/lib/types';
import { MAX_STRIKES } from '@/lib/game-state';

// Helper function to determine sentiment icon and color
const getSentiment = (strikeCount: number) => {
    if (strikeCount === 0) {
        return { Icon: Smile, color: 'text-primary', text: 'Positief' };
    }
    if (strikeCount < MAX_STRIKES) {
        return { Icon: Meh, color: 'text-amber-500', text: 'Zorgelijk' };
    }
    return { Icon: Frown, color: 'text-destructive', text: 'Kritiek' };
};

const RegulatorStatusCard = ({
    regulatorName,
    events,
}: {
    regulatorName: 'DNB' | 'AFM';
    events: TimelineEvent[];
}) => {
    // Filter specifically for "Onvoldoende" events for this regulator
    const regulatorStrikes = events.filter(e => 
        e.type === 'regulatory' && 
        e.title.includes(regulatorName) && 
        e.description.includes('Beoordeling: Onvoldoende')
    );
    
    const { Icon, color, text } = getSentiment(regulatorStrikes.length);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xl">{regulatorName}</CardTitle>
                    <div className={`flex items-center gap-2 font-semibold ${color}`}>
                        <Icon className="h-6 w-6" />
                        <span>{text}</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {regulatorStrikes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Geen aanwijzingen ontvangen van {regulatorName}. De toezichthouder is tevreden met uw beleid.</p>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            U heeft {regulatorStrikes.length} aanwijzing(en) ontvangen van {regulatorName}.
                        </p>
                        <div className="space-y-3">
                            {regulatorStrikes.map((event, index) => (
                                <div key={index} className="p-3 rounded-md border border-destructive/20 bg-destructive/5 text-sm">
                                    <p className="font-semibold text-destructive">Aanwijzing in Ronde {event.round}</p>
                                    <blockquote className="mt-1 pl-3 border-l-2 border-destructive/50 italic text-destructive/80">
                                        {event.description.replace('Beoordeling: Onvoldoende.', '').trim()}
                                    </blockquote>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function SupervisionPage() {
    const { gameState } = useGame();
    // All relevant regulatory events
    const regEvents = gameState.history.filter(event => event.type === 'regulatory');

    return (
        <div className="min-h-svh bg-muted/30">
            <header className="flex items-center justify-between p-4 border-b bg-background sticky top-0 z-10">
                <h1 className="text-xl font-semibold">Status Toezichthouders</h1>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="mr-2" />
                        Terug naar het Spel
                    </Link>
                </Button>
            </header>

            <main className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
                <Card className="border-primary/20 bg-primary/5">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Landmark className="h-8 w-8 text-primary" />
                            <div>
                                <CardTitle>Algemeen Overzicht</CardTitle>
                                <CardDescription>Uw huidige reputatie bij de toezichthouders.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            U heeft in totaal <span className="font-bold text-foreground">{gameState.regulatoryStrikes}</span> van de maximaal {MAX_STRIKES} aanwijzingen ontvangen.
                            Elke onvoldoende beoordeling telt als een aanwijzing. Bij {MAX_STRIKES} aanwijzingen wordt het fonds onder curatele gesteld en is het spel voorbij.
                        </p>
                        {gameState.regulatoryStrikes > 0 && (
                             <div className="mt-4 flex items-center gap-2 p-3 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 text-sm font-medium">
                                <AlertTriangle className="h-5 w-5" />
                                <p>Let op: Bij een aanwijzing verschuift de status van 'Positief' naar 'Zorgelijk'. Herstel het vertrouwen door proactief en transparant te handelen.</p>
                             </div>
                        )}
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
