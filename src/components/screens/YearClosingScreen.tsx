
"use client"

import React, { useState, useMemo } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Calculator, TrendingUp, ShieldAlert, Info, HelpCircle } from 'lucide-react';
import ConsensusControl from '../ConsensusControl';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';
import { cn } from '@/lib/utils';

export default function YearClosingScreen() {
    const { gameState, addHistoryEvent, advanceRound, updatePendingDecision } = useGame();

    // Calculate indexation space based on financial status and settings
    const lastReport = gameState.monthlyReports[gameState.monthlyReports.length - 1];
    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    
    const indexationSpace = useMemo(() => {
        if (!lastReport) return 0;
        // Base space: assets above 4400M baseline
        const baseSpace = (lastReport.financialMetrics.totalPensionAssets - 4400) / 100;
        // Setup bonus: the more 'overrendement' (less protection) chosen in round 1, the higher the bonus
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

    const canPartial = indexationSpace >= 1.0;
    const canFull = indexationSpace >= 2.0;

    const disabledReason = useMemo(() => {
        if (!gameState.pendingDecision) return "Selecteer een indexatie-niveau";
        return undefined;
    }, [gameState.pendingDecision]);

    return (
        <GameLayout title="Ronde 14: Jaarafsluiting" subtitle="Het jaar zit erop. Tijd voor de balans en indexatie.">
            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
                <div className="grid md:grid-cols-3 gap-6">
                    <Card className="md:col-span-2 border-primary/20 bg-primary/5">
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                <Calculator className="h-8 w-8 text-primary" />
                                <div>
                                    <CardTitle>Financiële Jaarbalans</CardTitle>
                                    <CardDescription>Status van het fondsvermogen na 12 maanden.</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-4 pt-4">
                            <div className="p-4 rounded-md border bg-background shadow-sm">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Eindvermogen</p>
                                <p className="text-2xl font-black">€{lastReport ? formatWholeNumber(lastReport.financialMetrics.totalPensionAssets) : '0'}M</p>
                            </div>
                            <div className="p-4 rounded-md border bg-background shadow-sm">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Indexatieruimte</p>
                                <p className="text-2xl font-black text-primary">{formatPercentNL(indexationSpace)}%</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-accent/20 bg-accent/5">
                        <CardHeader className="pb-2">
                            <div className="flex items-center gap-2 text-accent-foreground">
                                <HelpCircle className="h-4 w-4" />
                                <CardTitle className="text-xs font-bold uppercase tracking-wider">Hoe is dit berekend?</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="text-[11px] leading-relaxed text-muted-foreground space-y-2">
                            <p>
                                De ruimte wordt bepaald door het <strong>eindvermogen</strong> van het fonds minus de benodigde buffers. 
                            </p>
                            <p>
                                Daarnaast telt uw keuze uit Ronde 1 mee: door te kiezen voor <strong>{((1-protectionRatio)*100).toFixed(0)}% overrendement</strong> heeft u extra ruimte opgebouwd voor deze verhogingen.
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Alert className="border-blue-200 bg-blue-50 text-blue-900">
                    <TrendingUp className="h-4 w-4 text-blue-600" />
                    <JargonBuster term="Indexatie-drempels" definition="Om pensioenen te mogen verhogen, stelt de toezichthouder eisen aan de financiële gezondheid. In deze simulatie is gedeeltelijke indexatie mogelijk vanaf 1,00% ruimte en volledige indexatie vanaf 2,00% ruimte.">
                        <AlertTitle className="font-bold">Regels voor verhoging</AlertTitle>
                    </JargonBuster>
                    <AlertDescription className="text-sm">
                        U heeft <strong>{formatPercentNL(indexationSpace)}%</strong> ruimte. Volledige indexatie is alleen verantwoord als er minimaal 2,00% ruimte beschikbaar is om de stabiliteit van het fonds niet in gevaar te brengen.
                    </AlertDescription>
                </Alert>

                <Card className="shadow-lg">
                    <CardHeader className="border-b bg-muted/10">
                        <CardTitle className="text-lg font-bold">Uw Indexatiebesluit</CardTitle>
                        <CardDescription>Hoeveel verhoging kent u toe aan de koekebakkers?</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        <RadioGroup onValueChange={handleChoiceChange} value={gameState.pendingDecision || ""} className="space-y-3">
                            <div className="flex items-start space-x-3 rounded-md border-2 p-4 hover:bg-muted/50 transition-colors cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                                <RadioGroupItem value="Geen indexatie" id="idx-none" className="mt-1" />
                                <div className="grid gap-1.5 leading-tight">
                                    <Label htmlFor="idx-none" className="font-bold cursor-pointer">0% - Geen indexatie</Label>
                                    <p className="text-[12px] text-muted-foreground">Behoud alle middelen om de buffers te versterken. Veilig, maar deelnemers verliezen koopkracht door inflatie.</p>
                                </div>
                            </div>

                            <div className={cn(
                                "flex items-start space-x-3 rounded-md border-2 p-4 transition-colors relative",
                                canPartial ? "hover:bg-muted/50 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5" : "opacity-50 bg-muted/20 cursor-not-allowed"
                            )}>
                                <RadioGroupItem value="Gedeeltelijke indexatie" id="idx-part" disabled={!canPartial} className="mt-1" />
                                <div className="grid gap-1.5 leading-tight">
                                    <Label htmlFor="idx-part" className="font-bold">Gedeeltelijke indexatie ({formatPercentNL(indexationSpace / 2)}%)</Label>
                                    <p className="text-[12px] text-muted-foreground">Een evenwichtige keuze. U geeft een deel van de winst terug, maar houdt ook reserves achter de hand.</p>
                                    {!canPartial && (
                                        <p className="text-[10px] font-bold text-destructive uppercase mt-1 flex items-center gap-1">
                                            <ShieldAlert className="h-3 w-3" /> Geblokkeerd: Minimaal 1,00% ruimte vereist.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className={cn(
                                "flex items-start space-x-3 rounded-md border-2 p-4 transition-colors relative",
                                canFull ? "hover:bg-muted/50 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5" : "opacity-50 bg-muted/20 cursor-not-allowed"
                            )}>
                                <RadioGroupItem value="Volledige indexatie" id="idx-full" disabled={!canFull} className="mt-1" />
                                <div className="grid gap-1.5 leading-tight">
                                    <Label htmlFor="idx-full" className="font-bold">Volledige indexatie ({formatPercentNL(indexationSpace)}%)</Label>
                                    <p className="text-[12px] text-muted-foreground">Maximale ondersteuning van de koopkracht. U keert alle beschikbare ruimte uit aan de deelnemers.</p>
                                    {!canFull && (
                                        <p className="text-[10px] font-bold text-destructive uppercase mt-1 flex items-center gap-1">
                                            <ShieldAlert className="h-3 w-3" /> Geblokkeerd: {indexationSpace > 0 ? `Ruimte (${formatPercentNL(indexationSpace)}%) is onvoldoende voor volledige indexatie (min. 2,00% nodig).` : "Er is dit jaar geen ruimte opgebouwd."}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </RadioGroup>

                        {indexationSpace <= 0 && (
                            <Alert variant="destructive" className="bg-destructive/5 border-destructive/20">
                                <ShieldAlert className="h-4 w-4" />
                                <AlertTitle className="text-xs font-bold uppercase">Financieel Tekort</AlertTitle>
                                <AlertDescription className="text-[11px]">
                                    Door de tegenvallende marktomstandigheden of een zeer voorzichtige inrichting is er op dit moment technisch geen ruimte om de pensioenen te verhogen.
                                </AlertDescription>
                            </Alert>
                        )}

                        <ConsensusControl 
                            onAllApproved={handleConfirm} 
                            disabled={!gameState.pendingDecision} 
                            disabledReason={disabledReason}
                        />
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
}
