
"use client"

import React, { useState, useMemo } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Calculator, TrendingUp, ShieldAlert } from 'lucide-react';
import ConsensusControl from '../ConsensusControl';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';

export default function YearClosingScreen() {
    const { gameState, addHistoryEvent, advanceRound, updatePendingDecision } = useGame();

    // Calculate indexation space based on financial status and settings
    const lastReport = gameState.monthlyReports[gameState.monthlyReports.length - 1];
    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    
    const indexationSpace = useMemo(() => {
        if (!lastReport) return 0;
        const baseSpace = (lastReport.financialMetrics.totalPensionAssets - 4400) / 100;
        const setupBonus = (1 - protectionRatio) * 2; 
        return Math.max(0, Math.min(4, baseSpace + setupBonus));
    }, [lastReport, protectionRatio]);

    const formatWholeNumber = (val: number) => 
        new Intl.NumberFormat('nl-NL').format(val);

    const formatPercentNL = (val: number) => 
        new Intl.NumberFormat('nl-NL', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
        }).format(val);

    const handleChoiceChange = (val: string) => {
        updatePendingDecision(val);
    };

    const handleConfirm = () => {
        addHistoryEvent({
            title: `Jaarafsluiting: Indexatiebesluit`,
            description: `Besluit: ${gameState.pendingDecision}. Beschikbare ruimte was ${formatPercentNL(indexationSpace)}%.`,
            type: 'decision'
        });
        advanceRound();
    };

    return (
        <GameLayout title="Ronde 14: Jaarafsluiting" subtitle="Het jaar zit erop. Tijd voor de balans en indexatie.">
            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
                <Card className="border-primary/20 bg-primary/5">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Calculator className="h-8 w-8 text-primary" />
                            <div>
                                <CardTitle>Financiële Jaarbalans</CardTitle>
                                <CardDescription>Status van het fondsvermogen na 12 maanden.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-4 pt-4">
                        <div className="p-4 rounded-md border bg-background">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">Eindvermogen</p>
                            <p className="text-2xl font-bold">€{lastReport ? formatWholeNumber(lastReport.financialMetrics.totalPensionAssets) : '0'}M</p>
                        </div>
                        <div className="p-4 rounded-md border bg-background">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">Indexatieruimte</p>
                            <p className="text-2xl font-bold text-primary">{formatPercentNL(indexationSpace)}%</p>
                        </div>
                    </CardContent>
                </Card>

                <Alert className="border-accent/50 bg-accent/5">
                    <TrendingUp className="h-4 w-4 text-accent" />
                    <JargonBuster term="Overrendement vs. Bescherming" definition={`${GLOSSARY.Overrendement.definition}\n\n${GLOSSARY.Beschermingsrendement.definition}`}>
                        <AlertTitle>Overrendement vs. Bescherming</AlertTitle>
                    </JargonBuster>
                    <AlertDescription>
                        Uw initiële keuze voor {protectionRatio * 100}% bescherming heeft invloed op de stabiliteit. 
                        De overige {(1-protectionRatio)*100}% is gebruikt voor de opbouw van indexatieruimte.
                    </AlertDescription>
                </Alert>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Indexatiebesluit</CardTitle>
                        <CardDescription>Hoeveel indexatie (verhoging van pensioenen) kent u toe aan de deelnemers?</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <RadioGroup onValueChange={handleChoiceChange} value={gameState.pendingDecision || ""} className="space-y-3">
                            <div className="flex items-start space-x-3 rounded-md border p-4 hover:bg-muted/50 transition-colors">
                                <RadioGroupItem value="Geen indexatie" id="idx-none" />
                                <div className="grid gap-1.5 leading-none">
                                    <Label htmlFor="idx-none" className="font-semibold cursor-pointer">0% - Geen indexatie</Label>
                                    <p className="text-sm text-muted-foreground">We gebruiken het overrendement om de buffers van het fonds verder te versterken voor de toekomst.</p>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3 rounded-md border p-4 hover:bg-muted/50 transition-colors" disabled={indexationSpace < 1}>
                                <RadioGroupItem value="Gedeeltelijke indexatie" id="idx-part" disabled={indexationSpace < 1} />
                                <div className="grid gap-1.5 leading-none">
                                    <Label htmlFor="idx-part" className="font-semibold cursor-pointer">Gedeeltelijke indexatie ({formatPercentNL(indexationSpace / 2)}%)</Label>
                                    <p className="text-sm text-muted-foreground">Een voorzichtige verhoging. De helft van de ruimte wordt uitgekeerd, de andere helft gaat naar de buffers.</p>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3 rounded-md border p-4 hover:bg-muted/50 transition-colors" disabled={indexationSpace < 2}>
                                <RadioGroupItem value="Volledige indexatie" id="idx-full" disabled={indexationSpace < 2} />
                                <div className="grid gap-1.5 leading-none">
                                    <Label htmlFor="idx-full" className="font-semibold cursor-pointer">Volledige indexatie ({formatPercentNL(indexationSpace)}%)</Label>
                                    <p className="text-sm text-muted-foreground">We keren alle beschikbare ruimte uit aan de deelnemers om de koopkracht maximaal te ondersteunen.</p>
                                </div>
                            </div>
                        </RadioGroup>

                        {indexationSpace <= 0 && (
                            <div className="mt-4 flex items-center gap-2 text-destructive text-sm font-semibold">
                                <ShieldAlert className="h-4 w-4" />
                                <span>Er is momenteel onvoldoende ruimte voor indexatie.</span>
                            </div>
                        )}

                        <ConsensusControl 
                            onAllApproved={handleConfirm} 
                            disabled={!gameState.pendingDecision} 
                        />
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}
