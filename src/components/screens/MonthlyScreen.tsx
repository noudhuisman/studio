"use client"

import React, { useEffect, useState, useMemo } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Loader } from '../ui/loader';
import { getMonthlyScenarioAction } from '@/app/actions';
import { GenerateMonthlyScenarioInput, GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { FundSettings } from '@/lib/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { getRandomScenario } from '@/lib/scenarios';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { History, ArrowRight, Info, Users, MessageCircle, Zap, TrendingUp, Landmark, Calculator } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { cn } from '@/lib/utils';

export default function MonthlyScreen() {
    const { gameState, addMonthlyReport, addHistoryEvent, advanceRound, openRegulatoryQuestion, addRoundScore, setViewingRound } = useGame();
    const [scenario, setScenario] = useState<GenerateMonthlyScenarioOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [multiDecision, setMultiDecision] = useState<string[]>([]); // For predefined
    const [singleDecision, setSingleDecision] = useState(""); // For AI
    const [showTransition, setShowTransition] = useState(true);
    const { toast } = useToast();

    // Determine if we are in review mode or active mode
    const isReviewMode = gameState.viewingRound !== null;
    const currentRound = isReviewMode ? gameState.viewingRound! : gameState.round;

    const roundData = useMemo(() => {
        const report = gameState.monthlyReports[currentRound - 2];
        return {
            hasData: !!report,
            report,
        };
    }, [currentRound, gameState.monthlyReports]);

    const handleDecisionChange = (optionTitle: string, checked: boolean) => {
        if (isReviewMode) return;
        setMultiDecision(prev => {
            if (checked) {
                return [...prev, optionTitle];
            } else {
                return prev.filter(item => item !== optionTitle);
            }
        });
    };

    useEffect(() => {
        if (isReviewMode && roundData.hasData) {
            setScenario(roundData.report);
            setIsLoading(false);
            setShowTransition(false);
            return;
        }

        if (isReviewMode && !roundData.hasData) {
            setError("Gegevens voor deze ronde zijn niet beschikbaar.");
            setIsLoading(false);
            return;
        }

        setShowTransition(true); 

        if (roundData.hasData) {
            setScenario(roundData.report);
            setIsLoading(false);
            return;
        }

        const handleNewScenario = (newScenario: GenerateMonthlyScenarioOutput) => {
            setScenario(newScenario);
            addMonthlyReport(newScenario);
            addHistoryEvent({
                title: `Maandrapportage Ronde ${currentRound}`,
                description: newScenario.eventDescription,
                type: 'report'
            });

            if (currentRound > 2 && newScenario.evaluation) {
                if (newScenario.afmScore !== undefined) {
                    addRoundScore(currentRound - 1, newScenario.afmScore, newScenario.evaluation, 'AFM');
                    addHistoryEvent({
                        type: 'score',
                        title: `Evaluatie AFM Ronde ${currentRound - 1}`,
                        description: newScenario.evaluation,
                        score: newScenario.afmScore,
                        regulator: 'AFM'
                    });
                }
                if (newScenario.dnbScore !== undefined) {
                    addRoundScore(currentRound - 1, newScenario.dnbScore, newScenario.evaluation, 'DNB');
                    addHistoryEvent({
                        type: 'score',
                        title: `Evaluatie DNB Ronde ${currentRound - 1}`,
                        description: newScenario.evaluation,
                        score: newScenario.dnbScore,
                        regulator: 'DNB'
                    });
                }
            }

            if (currentRound >= 4 && newScenario.dnbFeedback && newScenario.dnbFeedback !== "Geen specifieke feedback van DNB deze maand.") {
                openRegulatoryQuestion({body: 'DNB', question: newScenario.dnbFeedback})
            }
            if (currentRound >= 4 && newScenario.afmFeedback && newScenario.afmFeedback !== "Geen specifieke feedback van AFM deze maand.") {
                openRegulatoryQuestion({body: 'AFM', question: newScenario.afmFeedback})
            }
        }

        async function fetchScenario() {
            if (!gameState.fundSettings) {
                setError("Fondsinstellingen niet gevonden.");
                setIsLoading(false);
                return;
            }

            setIsLoading(true);

            if (gameState.scenarioMode === 'Predefined') {
                setTimeout(() => {
                    let newScenario = JSON.parse(JSON.stringify(getRandomScenario(gameState.monthlyReports)));
                    if (gameState.fundSettings?.communicatieBeleid.begeleiding === 'weinig' && gameState.fundSettings?.communicatieBeleid.personalisatie === 'weinig') {
                        newScenario.participantBehavior.generalSentiment += " Het gebrek aan proactieve communicatie zorgt voor onrust.";
                        newScenario.afmScore = (newScenario.afmScore || 0) - 2;
                    }
                    handleNewScenario(newScenario);
                    setIsLoading(false);
                }, 1000);
                return;
            }

            const settings = gameState.fundSettings as FundSettings;
            const lastReport = gameState.monthlyReports[gameState.monthlyReports.length-1];
            const lastDecision = gameState.history.filter(h => h.round === gameState.round - 1 && h.type === 'decision').pop();

            let previousFundStateSummary = "Eerste ronde, geen vorige staat.";
            if (lastReport) {
                previousFundStateSummary = `Samenvatting vorige ronde:
- Belangrijkste gebeurtenis: ${lastReport.eventDescription}
- Marktontwikkelingen: ${lastReport.marketConditions.generalMarketDevelopments}
- Sentiment deelnemers: ${lastReport.participantBehavior.generalSentiment}
- Besluit van de speler: ${lastDecision?.description || "Geen specifieke actie."}
`;
            }
            
            const input: GenerateMonthlyScenarioInput = {
                currentRound: currentRound,
                previousFundStateSummary: previousFundStateSummary,
                pensionGoalSummary: settings.financieleOpzet.pensioenDoelstelling,
                financialSetupSummary: `Regeling: ${settings.financieleOpzet.regeling}, Premie: ${settings.financieleOpzet.premie}%, Bescherming: ${settings.financieleOpzet.beschermingsRendementPercentage}%`,
                riskAttitudeAndInvestmentPolicySummary: `Jong: ${settings.risicoBeleid.jongeren}, Midden: ${settings.risicoBeleid.middelbare}, Oud: ${settings.risicoBeleid.ouderen}`,
                communicationPolicySummary: `Kanaal: ${settings.communicatieBeleid.kanaal}, Begeleiding: ${settings.communicatieBeleid.begeleiding}`
            };

            const result = await getMonthlyScenarioAction(input);
            if (result.success && result.data) {
                handleNewScenario(result.data);
            } else {
                setError(result.error);
                toast({ variant: "destructive", title: "AI Fout", description: result.error });
            }
            setIsLoading(false);
        }

        fetchScenario();
    }, [currentRound, roundData.hasData, isReviewMode, addHistoryEvent, addMonthlyReport, gameState.fundSettings, gameState.monthlyReports, openRegulatoryQuestion, gameState.history, gameState.round, gameState.scenarioMode, toast, addRoundScore]);
    
    const handleNextRound = () => {
        if (isReviewMode) {
            setViewingRound(null);
            return;
        }

        const finalDecision = gameState.scenarioMode === 'Predefined'
            ? multiDecision.join('; ')
            : singleDecision;

        addHistoryEvent({
            title: `Besluit Ronde ${currentRound}`,
            description: finalDecision || "Geen specifieke actie ondernomen.",
            type: 'decision'
        });
        advanceRound();
        setMultiDecision([]);
        setSingleDecision("");
    }

    if (isLoading) {
        return <GameLayout title={`Ronde ${currentRound}`} subtitle="Maandelijks scenario wordt geladen..."><Loader text="Situatie wordt geanalyseerd..." /></GameLayout>
    }

    if (error) {
        return <GameLayout title="Fout" subtitle="Er is iets misgegaan"><p className="text-destructive">{error}</p></GameLayout>
    }

    if (!scenario) return null;

    if (showTransition && !isReviewMode) {
        return (
            <GameLayout title={`Ronde ${currentRound}: Aankondiging`} subtitle="Een nieuwe maand breekt aan...">
                <div className="flex items-center justify-center py-12">
                    <Card className="w-full max-w-2xl text-center animate-in fade-in zoom-in-95 duration-500">
                        <CardHeader>
                            <CardDescription>Ronde {currentRound}</CardDescription>
                            <CardTitle className="text-2xl">{scenario.eventDescription}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={() => setShowTransition(false)}>Bekijk maandrapport</Button>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        )
    }

    const roundDecision = gameState.history.find(h => h.round === currentRound && h.type === 'decision');
    
    // Financial calculations
    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    const excessRatio = 1 - protectionRatio;
    
    const returns = Object.values(scenario.marketConditions.investmentReturns);
    const averageTotalReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const totalProtectionReturn = averageTotalReturn * protectionRatio;
    const totalExcessReturn = averageTotalReturn * excessRatio;

    return (
        <GameLayout title={`Ronde ${currentRound}: Maandrapportage`} subtitle={scenario.eventDescription}>
            <div className="space-y-6 animate-in fade-in duration-500">
                {isReviewMode && (
                    <Alert className="border-amber-500 bg-amber-50 text-amber-900">
                        <History className="h-4 w-4 text-amber-600" />
                        <AlertTitle className="font-bold">Review Modus</AlertTitle>
                        <AlertDescription>
                            U bekijkt de gegevens van Ronde {currentRound}. Gebruik de knop onderaan om terug te keren naar de actieve speelronde.
                        </AlertDescription>
                    </Alert>
                )}

                {/* PROMINENT PARTICIPANT BEHAVIOR SECTION */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2 border-primary/20 shadow-md">
                        <CardHeader className="bg-primary/5 pb-4">
                            <div className="flex items-center gap-2 text-primary">
                                <Users className="h-5 w-5" />
                                <CardTitle className="text-lg">Dashboard: Sentiment & Impact</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="flex-1 space-y-2">
                                    <div className="flex items-center gap-2 mb-1">
                                        <MessageCircle className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Algemeen Sentiment</span>
                                    </div>
                                    <p className="text-sm font-medium leading-relaxed">
                                        {scenario.participantBehavior.generalSentiment}
                                    </p>
                                </div>
                                {scenario.participantBehavior.communicationImpact && (
                                    <div className="flex-1 p-4 rounded-xl bg-accent/10 border border-accent/20">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Zap className="h-4 w-4 text-accent-foreground" />
                                            <span className="text-xs font-bold text-accent-foreground uppercase tracking-wider">Impact Vorige Keuzes</span>
                                        </div>
                                        <p className="text-sm italic text-accent-foreground leading-relaxed">
                                            "{scenario.participantBehavior.communicationImpact}"
                                        </p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="pt-4 border-t">
                                <div className="flex items-center gap-2 mb-3">
                                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Specifieke Incidenten & Signalen</span>
                                </div>
                                <div className="grid md:grid-cols-2 gap-3">
                                    {scenario.participantBehavior.specificIncidents.map((incident, i) => (
                                        <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 text-sm">
                                            <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                            <span>{incident}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-secondary/20 shadow-sm">
                        <CardHeader className="bg-secondary/5 pb-4">
                            <div className="flex items-center gap-2 text-secondary-foreground">
                                <Landmark className="h-5 w-5" />
                                <CardTitle className="text-lg">Key Metrics</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="space-y-1">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">Vermogen</span>
                                <p className="text-2xl font-bold text-primary">€{scenario.financialMetrics.totalPensionAssets.toLocaleString('nl-NL')}M</p>
                            </div>
                            <div className="space-y-3 pt-2 border-t">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">Verwacht Pensioen</span>
                                {Object.entries(scenario.financialMetrics.averageExpectedPensionPerCohort).map(([cohort, value]) => (
                                    <div key={cohort} className="flex justify-between items-center text-sm">
                                        <span className="text-muted-foreground">{cohort}</span>
                                        <span className="font-semibold">€{value.toLocaleString('nl-NL')}</span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2">
                        <CardHeader className="bg-muted/30">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-muted-foreground" />
                                <CardTitle className="text-lg">Marktontwikkelingen & Rendement</CardTitle>
                            </div>
                            <CardDescription className="pt-1">{scenario.marketConditions.generalMarketDevelopments}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                                {Object.entries(scenario.marketConditions.investmentReturns).map(([asset, value]) => (
                                    <div key={asset} className="p-3 border rounded-lg bg-muted/10">
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">{asset}</span>
                                        <span className={cn("text-lg font-bold", value >= 0 ? "text-primary" : "text-destructive")}>
                                            {(value * 100).toFixed(2)}%
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center gap-4 p-3 bg-muted/10 rounded-lg border border-dashed text-sm">
                                <span className="text-xs font-semibold text-muted-foreground uppercase">Rentewijziging:</span>
                                <span className={cn("font-mono font-bold", scenario.marketConditions.interestRateChange >= 0 ? "text-primary" : "text-destructive")}>
                                    {(scenario.marketConditions.interestRateChange * 100).toFixed(2)}%
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-primary/20 shadow-md">
                        <CardHeader className="bg-primary/10">
                            <div className="flex items-center gap-2 text-primary">
                                <Calculator className="h-5 w-5" />
                                <CardTitle className="text-base font-bold">Verdeling Totaalrendement</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            <div className="space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Gemiddeld Portefeuillerendement</span>
                                    <span className={cn("text-xl font-bold", averageTotalReturn >= 0 ? "text-primary" : "text-destructive")}>
                                        {(averageTotalReturn * 100).toFixed(2)}%
                                    </span>
                                </div>
                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                    <div className={cn("h-full", averageTotalReturn >= 0 ? "bg-primary" : "bg-destructive")} style={{ width: '100%' }} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5 relative overflow-hidden group transition-all hover:bg-primary/10">
                                    <div className="absolute top-0 right-0 p-2 opacity-20"><Landmark size={40} /></div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] font-bold text-primary uppercase">Beschermingsrendement ({protectionRatio*100}%)</span>
                                        <Tooltip>
                                            <TooltipTrigger><Info size={12} className="text-primary/50" /></TooltipTrigger>
                                            <TooltipContent className="max-w-xs">Dit deel van het rendement wordt gebruikt om de pensioenuitkering te beschermen tegen renteschommelingen.</TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <p className={cn("text-2xl font-bold", totalProtectionReturn >= 0 ? "text-primary" : "text-destructive")}>
                                        {(totalProtectionReturn * 100).toFixed(2)}%
                                    </p>
                                </div>

                                <div className="p-4 rounded-xl border-2 border-accent/20 bg-accent/5 relative overflow-hidden group transition-all hover:bg-accent/10">
                                    <div className="absolute top-0 right-0 p-2 opacity-20"><TrendingUp size={40} /></div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] font-bold text-accent-foreground uppercase">Overrendement ({excessRatio*100}%)</span>
                                        <Tooltip>
                                            <TooltipTrigger><Info size={12} className="text-accent-foreground/50" /></TooltipTrigger>
                                            <TooltipContent className="max-w-xs">Dit deel van het rendement bouwt de reserves op die later gebruikt kunnen worden voor indexatie (verhoging van pensioenen).</TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <p className={cn("text-2xl font-bold", totalExcessReturn >= 0 ? "text-accent-foreground" : "text-destructive")}>
                                        {(totalExcessReturn * 100).toFixed(2)}%
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        {isReviewMode ? "Vastgelegd Besluit" : "Uw Besluit als Bestuur"}
                    </h3>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Communicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">
                                {isReviewMode 
                                    ? "Dit is wat u in deze ronde heeft besloten." 
                                    : "Wat communiceert u deze maand naar de deelnemers en werkgevers?"
                                }
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                             {isReviewMode ? (
                                <div className="p-4 rounded-md border bg-muted/30">
                                    <p className="text-sm italic">{roundDecision?.description || "Geen actie ondernomen."}</p>
                                </div>
                             ) : (
                                <>
                                    {gameState.scenarioMode === 'Predefined' && scenario.decisionOptions ? (
                                        <div className="space-y-3">
                                            {scenario.decisionOptions.map((option, index) => (
                                                <div key={index} className="flex items-start space-x-3 rounded-md border p-4 transition-colors hover:bg-accent/50">
                                                    <Checkbox
                                                        id={`option-${index}`}
                                                        onCheckedChange={(checked) => handleDecisionChange(option.title, !!checked)}
                                                        checked={multiDecision.includes(option.title)}
                                                    />
                                                    <div className="flex flex-col gap-1.5">
                                                        <Label htmlFor={`option-${index}`} className="font-semibold cursor-pointer">{option.title}</Label>
                                                        <p className="text-sm text-muted-foreground">{option.description}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <Textarea 
                                            value={singleDecision}
                                            onChange={(e) => setSingleDecision(e.target.value)}
                                            placeholder="Beschrijf hier uw communicatie actie(s)..." 
                                            rows={4}
                                        />
                                    )}
                                </>
                             )}
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end gap-3">
                    {isReviewMode ? (
                        <Button onClick={handleNextRound} variant="default" className="bg-amber-600 hover:bg-amber-700">
                            <History className="mr-2 h-4 w-4" />
                            Terug naar Actieve Ronde
                        </Button>
                    ) : (
                        <Button
                            onClick={handleNextRound}
                            disabled={(gameState.scenarioMode === 'Predefined' && multiDecision.length === 0) || (gameState.scenarioMode === 'AI' && !singleDecision)}>
                            Maand Afsluiten & Verder
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>
        </GameLayout>
    )
}