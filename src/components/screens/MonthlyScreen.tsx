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
import { History, ArrowRight, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '../ui/tooltip';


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
        // Only trigger scenario loading if we are NOT in review mode
        // OR if the round we are reviewing has data (which it should)
        if (isReviewMode && roundData.hasData) {
            setScenario(roundData.report);
            setIsLoading(false);
            setShowTransition(false); // Don't show transition in review mode
            return;
        }

        if (isReviewMode && !roundData.hasData) {
            setError("Gegevens voor deze ronde zijn niet beschikbaar.");
            setIsLoading(false);
            return;
        }

        // Active Mode logic below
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

            // Score the previous round based on the evaluation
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

                    // Dynamic adjustments for predefined
                    if (gameState.fundSettings?.communicatieBeleid.begeleiding === 'weinig' && gameState.fundSettings?.communicatieBeleid.personalisatie === 'weinig') {
                        newScenario.participantBehavior.generalSentiment += " Het gebrek aan proactieve communicatie zorgt voor onrust.";
                        newScenario.afmScore = (newScenario.afmScore || 0) - 2;
                    }

                    handleNewScenario(newScenario);
                    setIsLoading(false);
                }, 1000);
                return;
            }

            // AI Mode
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

    // Get the decision made in this round from history
    const roundDecision = gameState.history.find(h => h.round === currentRound && h.type === 'decision');

    // Calculate split returns based on settings
    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    const excessRatio = 1 - protectionRatio;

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

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Maandoverzicht</CardTitle>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-x-8 gap-y-6 text-sm">
                        <div className="space-y-4">
                            <h4 className="font-semibold flex items-center gap-2">
                                Rendementen
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger><Info className="h-4 w-4 text-muted-foreground" /></TooltipTrigger>
                                        <TooltipContent className="max-w-xs">
                                            De verdeling is gebaseerd op uw instellingen in ronde 1 ({protectionRatio * 100}% bescherming, {excessRatio * 100}% overrendement).
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </h4>
                            <div className="space-y-2">
                                {Object.entries(scenario.marketConditions.investmentReturns).map(([asset, value]) => (
                                    <div key={asset} className="p-2 border rounded-md bg-muted/20">
                                        <div className="flex justify-between font-medium mb-1 border-b pb-1">
                                            <span>{asset.charAt(0).toUpperCase() + asset.slice(1)}</span>
                                            <span>{(value * 100).toFixed(2)}%</span>
                                        </div>
                                        <div className="flex justify-between text-[10px] text-muted-foreground">
                                            <span>Bescherming ({(value * protectionRatio * 100).toFixed(2)}%)</span>
                                            <span>Overrendement ({(value * excessRatio * 100).toFixed(2)}%)</span>
                                        </div>
                                    </div>
                                ))}
                                <div className="flex justify-between pt-2">
                                    <span className="text-muted-foreground italic">Renteverandering</span>
                                    <span className="font-medium">{(scenario.marketConditions.interestRateChange * 100).toFixed(2)}%</span>
                                </div>
                            </div>
                            <p className="text-muted-foreground pt-2 text-xs leading-relaxed">{scenario.marketConditions.generalMarketDevelopments}</p>
                        </div>
                        <div className="space-y-4">
                            <h4 className="font-semibold">Financiën & Populatie</h4>
                            <div className="space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Totaal pensioenvermogen</span>
                                    <span className="font-medium">
                                        €{scenario.financialMetrics.totalPensionAssets.toLocaleString('nl-NL')}M
                                    </span>
                                </div>
                                {Object.entries(scenario.financialMetrics.averageExpectedPensionPerCohort).map(([cohort, value]) => (
                                    <div key={cohort} className="flex justify-between">
                                        <span className="text-muted-foreground">Verw. pensioen {cohort}</span>
                                        <span className="font-medium">€{value.toLocaleString('nl-NL')}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Deelnemersgedrag</h3>
                    <Card>
                        <CardContent className="pt-6 space-y-4">
                            {scenario.participantBehavior.communicationImpact && currentRound > 2 && (
                                <div className="p-3 rounded-lg bg-accent/20">
                                    <p className="text-xs font-semibold text-accent-foreground uppercase tracking-wider">Impact van uw vorige communicatie:</p>
                                    <p className="text-accent-foreground text-sm font-medium">{scenario.participantBehavior.communicationImpact}</p>
                                </div>
                            )}
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Algemeen Sentiment:</p>
                                <p className="text-muted-foreground text-sm">{scenario.participantBehavior.generalSentiment}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Specifieke Incidenten:</p>
                                <ul className="list-disc pl-5 text-muted-foreground text-sm">
                                {scenario.participantBehavior.specificIncidents.map((incident, i) => <li key={i}>{incident}</li>)}
                                </ul>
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
