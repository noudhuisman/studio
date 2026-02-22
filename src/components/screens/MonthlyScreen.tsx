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


export default function MonthlyScreen() {
    const { gameState, addMonthlyReport, addHistoryEvent, advanceRound, openRegulatoryQuestion, addRoundScore } = useGame();
    const [scenario, setScenario] = useState<GenerateMonthlyScenarioOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [multiDecision, setMultiDecision] = useState<string[]>([]); // For predefined
    const [singleDecision, setSingleDecision] = useState(""); // For AI
    const [showTransition, setShowTransition] = useState(true);
    const { toast } = useToast();

    const currentRound = gameState.round;

    const roundData = useMemo(() => {
        const report = gameState.monthlyReports[currentRound - 2];
        return {
            hasData: !!report,
            report,
        };
    }, [currentRound, gameState.monthlyReports]);

    const previousReport = useMemo(() => {
        if (currentRound > 2) {
            return gameState.monthlyReports[currentRound - 3];
        }
        return null;
    }, [currentRound, gameState.monthlyReports]);

    const handleDecisionChange = (optionTitle: string, checked: boolean) => {
        setMultiDecision(prev => {
            if (checked) {
                return [...prev, optionTitle];
            } else {
                return prev.filter(item => item !== optionTitle);
            }
        });
    };


    useEffect(() => {
        setShowTransition(true); // Reset transition screen on round change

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

            // Score the previous round based on the evaluation in the new scenario
            if (currentRound > 2 && newScenario.evaluation && newScenario.score !== undefined) {
                 addHistoryEvent({
                    type: 'score',
                    title: `Evaluatie Ronde ${currentRound - 1}`,
                    description: newScenario.evaluation,
                    score: newScenario.score
                });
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
                    // Deep copy to prevent mutation of the original scenario
                    let newScenario = JSON.parse(JSON.stringify(getRandomScenario(gameState.monthlyReports)));

                    // --- Dynamic adjustments based on player choices ---

                    // 1. Adjust based on initial communication settings
                    if (gameState.fundSettings?.communicatieBeleid.begeleiding === 'weinig' && gameState.fundSettings?.communicatieBeleid.personalisatie === 'weinig') {
                        newScenario.participantBehavior.generalSentiment += " Het gebrek aan proactieve communicatie vanuit het fonds zorgt voor een voelbare onrust.";
                        if (!newScenario.participantBehavior.specificIncidents.some((inc: string) => inc.includes("niets van het fonds"))) {
                           newScenario.participantBehavior.specificIncidents.push("Deelnemers klagen online dat ze niets van het fonds horen.");
                        }
                    }

                    // 2. Adjust based on over-communication in the previous round
                    const lastDecisionEvent = gameState.history.filter(h => h.round === gameState.round - 1 && h.type === 'decision').pop();
                    const isMaxEffortDecision = lastDecisionEvent?.description.startsWith("5.") || lastDecisionEvent?.description.startsWith("Volledige crisiscommunicatie") || lastDecisionEvent?.description.startsWith("Brede mediacampagne");
                    
                    if (isMaxEffortDecision) {
                        newScenario.participantBehavior.generalSentiment += " De overvloed aan informatie van vorige maand heeft bij een deel van de deelnemers tot verwarring en 'communicatiemoeheid' geleid.";
                         if (!newScenario.participantBehavior.specificIncidents.some((inc: string) => inc.includes("kosten"))) {
                           newScenario.participantBehavior.specificIncidents.push("Enkele financieel onderlegde deelnemers vragen zich af of de communicatie-uitgaven niet te hoog zijn.");
                        }
                    }

                    // --- End of adjustments ---

                    handleNewScenario(newScenario);
                    setIsLoading(false);
                }, 1000); // Simulate network delay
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
                financialSetupSummary: `Regeling: ${settings.financieleOpzet.regeling}, Premie: ${settings.financieleOpzet.premie}%`,
                riskAttitudeAndInvestmentPolicySummary: `Jong: ${settings.risicoBeleid.jongeren}, Midden: ${settings.risicoBeleid.middelbare}, Oud: ${settings.risicoBeleid.ouderen}`,
                communicationPolicySummary: `Kanaal: ${settings.communicatieBeleid.kanaal}, Begeleiding: ${settings.communicatieBeleid.begeleiding}`
            };

            const result = await getMonthlyScenarioAction(input);
            if (result.success && result.data) {
                handleNewScenario(result.data);
            } else {
                setError(result.error);
                toast({
                    variant: "destructive",
                    title: "AI Fout",
                    description: result.error,
                });
            }
            setIsLoading(false);
        }

        fetchScenario();
    }, [currentRound, roundData.hasData, addHistoryEvent, addMonthlyReport, gameState.fundSettings, gameState.monthlyReports, openRegulatoryQuestion, gameState.history, gameState.round, gameState.scenarioMode, toast, addRoundScore]);
    
    const handleNextRound = () => {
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
        const loaderText = gameState.scenarioMode === 'AI' 
            ? "AI genereert marktontwikkelingen en deelnemersgedrag..." 
            : "Vooraf gedefinieerd scenario wordt geladen...";
        return <GameLayout title={`Ronde ${currentRound}`} subtitle="Maandelijks scenario wordt geladen..."><Loader text={loaderText} /></GameLayout>
    }

    if (error) {
        return <GameLayout title="Fout" subtitle="Er is iets misgegaan"><p className="text-destructive">{error}</p></GameLayout>
    }

    if (!scenario) {
        return <GameLayout title={`Ronde ${currentRound}`} subtitle="Geen data"><p>Kon scenario niet laden.</p></GameLayout>
    }

    if (showTransition) {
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

    return (
        <GameLayout title={`Ronde ${currentRound}: Maandrapportage`} subtitle={scenario.eventDescription}>
            <div className="space-y-6 animate-in fade-in duration-500">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Maandoverzicht</CardTitle>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-x-8 gap-y-6 text-sm">
                        <div className="space-y-4">
                            <h4 className="font-semibold">Markt & Economie</h4>
                            <div className="space-y-1">
                                {Object.entries(scenario.marketConditions.investmentReturns).map(([asset, value]) => (
                                    <div key={asset} className="flex justify-between">
                                        <span className="text-muted-foreground">Rendement {asset}</span>
                                        <span className="font-medium">{(value * 100).toFixed(2)}%</span>
                                    </div>
                                ))}
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Renteverandering</span>
                                    <span className="font-medium">{(scenario.marketConditions.interestRateChange * 100).toFixed(2)}%</span>
                                </div>
                            </div>
                            <p className="text-muted-foreground pt-2">{scenario.marketConditions.generalMarketDevelopments}</p>
                        </div>
                        <div className="space-y-4">
                            <h4 className="font-semibold">Financiën & Populatie</h4>
                            <div className="space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Totaal pensioenvermogen</span>
                                    <span className="font-medium">
                                        €{scenario.financialMetrics.totalPensionAssets.toLocaleString('nl-NL')}M
                                        {previousReport && (
                                            <span className={`text-xs ml-2 ${scenario.financialMetrics.totalPensionAssets - previousReport.financialMetrics.totalPensionAssets >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                ({scenario.financialMetrics.totalPensionAssets - previousReport.financialMetrics.totalPensionAssets >= 0 ? '+' : ''}
                                                {(scenario.financialMetrics.totalPensionAssets - previousReport.financialMetrics.totalPensionAssets).toLocaleString('nl-NL')}M)
                                            </span>
                                        )}
                                    </span>
                                </div>
                                {Object.entries(scenario.financialMetrics.averageExpectedPensionPerCohort).map(([cohort, value]) => {
                                    const prevValue = previousReport?.financialMetrics.averageExpectedPensionPerCohort[cohort as keyof typeof previousReport.financialMetrics.averageExpectedPensionPerCohort];
                                    const change = prevValue !== undefined ? value - prevValue : undefined;
                                    const formatter = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
                                    return (
                                        <div key={cohort} className="flex justify-between">
                                            <span className="text-muted-foreground">Verw. pensioen {cohort}</span>
                                            <span className="font-medium">
                                                {formatter.format(value)}
                                                {change !== undefined && (
                                                    <span className={`text-xs ml-2 ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        ({change >= 0 ? '+' : ''}{formatter.format(change)})
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                    );
                                })}
                                <div className="flex justify-between pt-2 border-t">
                                    <span className="text-muted-foreground">Nieuwe deelnemers</span>
                                    <span className="font-medium">{scenario.fundPopulation.totalParticipantsChange > 0 ? `+${scenario.fundPopulation.totalParticipantsChange}`: `${scenario.fundPopulation.totalParticipantsChange}`}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Nieuwe werkgevers</span>
                                    <span className="font-medium">{scenario.fundPopulation.employersChange > 0 ? `+${scenario.fundPopulation.employersChange}`: `${scenario.fundPopulation.employersChange}`}</span>
                                </div>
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
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Uw Besluit als Bestuur</h3>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Communicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">Wat communiceert u deze maand naar de deelnemers en werkgevers? Meerdere acties zijn mogelijk.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             {gameState.scenarioMode === 'Predefined' && scenario.decisionOptions && scenario.decisionOptions.length > 0 ? (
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
                                    placeholder="Beschrijf hier kort en bondig uw communicatie actie(s)..." 
                                    rows={4}
                                />
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end">
                    <Button
                      onClick={handleNextRound}
                      disabled={(gameState.scenarioMode === 'Predefined' && multiDecision.length === 0) || (gameState.scenarioMode === 'AI' && !singleDecision)}>
                        Maand Afsluiten & Naar Ronde {currentRound + 1}
                    </Button>
                </div>

            </div>
        </GameLayout>
    )
}

    