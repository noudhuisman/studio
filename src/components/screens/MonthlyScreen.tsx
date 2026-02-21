"use client"

import React, { useEffect, useState, useMemo } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Loader } from '../ui/loader';
import { getMonthlyScenarioAction } from '@/app/actions';
import { GenerateMonthlyScenarioInput, GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { FundSettings } from '@/lib/types';
import { ArrowDown, ArrowUp, BarChart, Building, Minus, Users, Wallet } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { getRandomScenario } from '@/lib/scenarios';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';

const StatCard = ({ title, value, change, icon, unit = '' }: { title: string, value: string, change?: number, icon: React.ReactNode, unit?: string }) => {
    const isPositive = change !== undefined && change >= 0;
    const changeColor = change === undefined ? '' : isPositive ? 'text-green-500' : 'text-red-500';
    const ChangeIcon = change === undefined ? Minus : isPositive ? ArrowUp : ArrowDown;

    const formatChange = (change: number) => {
        if (unit === 'M') {
            return change.toLocaleString('nl-NL');
        }
        if (['Deelnemers', 'Werkgevers'].includes(title)) {
            return change.toLocaleString('nl-NL');
        }
        return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(change);
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-lg font-bold">{value}{unit && title !== "Totaal Pensioenvermogen" ? unit : ""}</div>
                {change !== undefined && (
                    <p className={`text-xs ${changeColor} flex items-center`}>
                        <ChangeIcon className="h-4 w-4 mr-1" />
                        {change > 0 && '+'}{formatChange(change)}{unit && title === "Totaal Pensioenvermogen" ? unit : ""}
                    </p>
                )}
            </CardContent>
        </Card>
    )
}


export default function MonthlyScreen() {
    const { gameState, addMonthlyReport, addHistoryEvent, advanceRound, openRegulatoryQuestion } = useGame();
    const [scenario, setScenario] = useState<GenerateMonthlyScenarioOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [decision, setDecision] = useState("");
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


    useEffect(() => {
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
            if (currentRound >= 3 && newScenario.dnbFeedback && newScenario.dnbFeedback !== "Geen specifieke feedback van DNB deze maand.") {
                openRegulatoryQuestion({body: 'DNB', question: newScenario.dnbFeedback})
            }
            if (currentRound >= 3 && newScenario.afmFeedback && newScenario.afmFeedback !== "Geen specifieke feedback van AFM deze maand.") {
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
                    const newScenario = getRandomScenario(gameState.monthlyReports);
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
    }, [currentRound, roundData.hasData, addHistoryEvent, addMonthlyReport, gameState.fundSettings, gameState.monthlyReports, openRegulatoryQuestion, gameState.history, gameState.round, gameState.scenarioMode, toast]);
    
    const handleNextRound = () => {
        addHistoryEvent({
            title: `Besluit Ronde ${currentRound}`,
            description: decision || "Geen specifieke actie ondernomen.",
            type: 'decision'
        });
        advanceRound();
        setDecision("");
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

    return (
        <GameLayout title={`Ronde ${currentRound}: Maandrapportage`} subtitle={scenario.eventDescription}>
            <div className="space-y-6">
                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Markt & Economie</h3>
                     <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {Object.entries(scenario.marketConditions.investmentReturns).map(([asset, value]) => (
                            <StatCard key={asset} title={`Rendement ${asset}`} value={(value * 100).toFixed(2)} unit="%" icon={<BarChart className="text-muted-foreground h-4 w-4" />} />
                        ))}
                         <StatCard title="Renteverandering" value={(scenario.marketConditions.interestRateChange * 100).toFixed(2)} unit="%" icon={<Wallet className="text-muted-foreground h-4 w-4" />} />
                    </div>
                    <p className="text-muted-foreground mt-4 text-sm">{scenario.marketConditions.generalMarketDevelopments}</p>
                </div>
                 <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Financiële Kerncijfers</h3>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <StatCard 
                            title="Totaal Pensioenvermogen" 
                            value={`€${scenario.financialMetrics.totalPensionAssets.toLocaleString('nl-NL')}`} 
                            change={previousReport ? scenario.financialMetrics.totalPensionAssets - previousReport.financialMetrics.totalPensionAssets : undefined}
                            unit="M"
                            icon={<Wallet className="text-muted-foreground h-4 w-4" />} 
                        />
                        {Object.entries(scenario.financialMetrics.averageExpectedPensionPerCohort).map(([cohort, value]) => {
                            const prevValue = previousReport?.financialMetrics.averageExpectedPensionPerCohort[cohort as keyof typeof previousReport.financialMetrics.averageExpectedPensionPerCohort];
                            const change = prevValue !== undefined ? value - prevValue : undefined;
                            const formatter = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

                            return (
                                <StatCard 
                                    key={cohort}
                                    title={`Verw. Pensioen ${cohort}`} 
                                    value={formatter.format(value)}
                                    change={change}
                                    icon={<Users className="text-muted-foreground h-4 w-4" />} 
                                />
                            );
                        })}
                    </div>
                </div>
                 <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Fondspopulatie</h3>
                     <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
                        <StatCard title="Deelnemers" value={scenario.fundPopulation.totalParticipantsChange > 0 ? `+${scenario.fundPopulation.totalParticipantsChange}`: `${scenario.fundPopulation.totalParticipantsChange}`} change={scenario.fundPopulation.totalParticipantsChange} icon={<Users className="text-muted-foreground h-4 w-4" />} />
                        <StatCard title="Werkgevers" value={scenario.fundPopulation.employersChange > 0 ? `+${scenario.fundPopulation.employersChange}`: `${scenario.fundPopulation.employersChange}`} change={scenario.fundPopulation.employersChange} icon={<Building className="text-muted-foreground h-4 w-4" />} />
                    </div>
                </div>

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

                <div className="space-y-4">
                     {(scenario.dnbFeedback && scenario.dnbFeedback !== "Geen specifieke feedback van DNB deze maand.") && (
                        <Alert>
                            <AlertTitle>Bericht van DNB</AlertTitle>
                            <AlertDescription>{scenario.dnbFeedback}</AlertDescription>
                        </Alert>
                    )}
                    {(scenario.afmFeedback && scenario.afmFeedback !== "Geen specifieke feedback van AFM deze maand.") && (
                        <Alert>
                            <AlertTitle>Bericht van AFM</AlertTitle>
                            <AlertDescription>{scenario.afmFeedback}</AlertDescription>
                        </Alert>
                    )}
                </div>

                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Uw Besluit als Bestuur</h3>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Communicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">Wat communiceert u deze maand naar de deelnemers en werkgevers, gebaseerd op de bovenstaande gebeurtenissen?</CardDescription>
                        </CardHeader>
                        <CardContent>
                             {gameState.scenarioMode === 'Predefined' && scenario.decisionOptions && scenario.decisionOptions.length > 0 ? (
                                <RadioGroup value={decision} onValueChange={setDecision} className="space-y-2">
                                    {scenario.decisionOptions.map((option, index) => (
                                        <div key={index} className="flex items-center space-x-2">
                                            <RadioGroupItem value={option} id={`option-${index}`} />
                                            <Label htmlFor={`option-${index}`} className="font-normal">{option}</Label>
                                        </div>
                                    ))}
                                </RadioGroup>
                            ) : (
                                <Textarea 
                                    value={decision}
                                    onChange={(e) => setDecision(e.target.value)}
                                    placeholder="Beschrijf hier kort en bondig uw communicatie actie(s)..." 
                                    rows={4}
                                />
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end">
                    <Button onClick={handleNextRound} disabled={!decision}>
                        Maand Afsluiten & Naar Ronde {currentRound + 1}
                    </Button>
                </div>

            </div>
        </GameLayout>
    )
}
