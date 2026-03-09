"use client"

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Loader } from '../ui/loader';
import { getMonthlyScenarioAction } from '@/app/actions';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { FundSettings } from '@/lib/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { getRandomScenario } from '@/lib/scenarios';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { History, ArrowRight, Info, Users, MessageCircle, Zap, TrendingUp, Landmark, Calculator, UserGroup, Star, Quote, Check, Sparkles, UserRoundCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { cn } from '@/lib/utils';
import ConsensusControl from '../ConsensusControl';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';
import { Badge } from '../ui/badge';

const RISK_PROFILE_WEIGHTS: Record<string, { aandelen: number; obligaties: number; vastgoed: number }> = {
    'zeer defensief': { aandelen: 0.10, obligaties: 0.80, vastgoed: 0.10 },
    'defensief': { aandelen: 0.25, obligaties: 0.65, vastgoed: 0.10 },
    'neutraal': { aandelen: 0.50, obligaties: 0.40, vastgoed: 0.10 },
    'offensief': { aandelen: 0.75, obligaties: 0.15, vastgoed: 0.10 },
    'zeer offensief': { aandelen: 0.90, obligaties: 0.00, vastgoed: 0.10 }
};

const COHORTS = ['Jongeren', 'Middengroep', 'Ouderen'];

const FEEDBACK_POOLS = {
    proactive: {
        participants: [
            "De koekebakkers waarderen de actieve rol van het bestuur. 'Eindelijk een fonds dat echt praat met ons,' klinkt het op het forum.",
            "Uw proactieve houding wordt geprezen in de bakkerijen. Men voelt zich serieus genomen door de open communicatie.",
            "De inzet van moderne communicatiemiddelen werpt vruchten af. Het vertrouwen onder de jongere garde groeit zichtbaar.",
            "Het bestuur toont leiderschap door niet af te wachten. Deelnemers voelen dat er grip is op de situatie."
        ],
        regulators: [
            "De AFM is positief gestemd over de transparante koers. Het fonds toont aan de zorgplicht serieus te nemen.",
            "De toezichthouders waarderen de proactieve communicatie. Het versterkt het beeld van een bestuur dat 'in control' is.",
            "Positief oordeel van de AFM: de gekozen strategie draagt bij aan een eerlijke en duidelijke informatievoorziening.",
            "DNB ziet dat de rust in de tent wordt bewaard door tijdig in te grijpen. Dit is essentieel voor de stabiliteit."
        ]
    },
    minimal: {
        participants: [
            "Er heerst onbegrip in de bakkerijen. Men vindt de informatievoorziening 'mager' en heeft het gevoel dat het bestuur zich verschuilt.",
            "De afwachtende houding van het bestuur wordt op het forum geïnterpreteerd als onzekerheid of desinteresse.",
            "Deelnemers voelen zich aan hun lot overgelaten. 'Horen we nog wat van het bestuur?' is een veelgehoorde kreet.",
            "De radiostilte zorgt voor een vacuüm dat nu wordt ingevuld door speculaties en geruchten op sociale media."
        ],
        regulators: [
            "De AFM plaatst een kritische kanttekening bij de reactieve houding. Men verwacht meer sturing op sentiment.",
            "Toezichthouders uiten hun zorgen: het gebrek aan actie kan leiden tot een onbeheersbare reputatieschade.",
            "DNB benadrukt dat rust in de tent essentieel is. De huidige passiviteit draagt daar niet aan bij.",
            "Kritisch oordeel: het bestuur lijkt de ernst van de zorgen bij de achterban te onderschatten."
        ]
    },
    neutral: {
        participants: [
            "De gekozen communicatie heeft gezorgd for een basisniveau van rust, al blijven er vragen hangen.",
            "Deelnemers hebben de informatie ontvangen, maar de echte betrokkenheid blijft nog achter.",
            "Een degelijke reactie van het bestuur. Niet verrassend, maar het dekt de lading for de meeste koekebakkers.",
            "Men is gematigd tevreden. De informatie is duidelijk, maar mist soms de persoonlijke 'touch' waar men op hoopte."
        ],
        regulators: [
            "De toezichthouders zien een stabiel beleid, al wordt er geen extra mijl gelopen op het gebied van zorgplicht.",
            "Een voldoende beoordeling: het bestuur voldoet aan de normen, maar toont geen uitgesproken ambitie.",
            "De AFM vindt de koers acceptabel. De informatievoorziening is op orde, maar kan proactiever.",
            "DNB ziet dat de basisbeheersing aanwezig is. Het bestuur houdt vast aan de gebaande paden."
        ]
    }
};

function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

function enhanceScenarioWithDynamicFeedback(scenario: GenerateMonthlyScenarioOutput, prevDecision: string | null, round: number): GenerateMonthlyScenarioOutput {
    if (!prevDecision) return scenario;

    const decisionLower = prevDecision.toLowerCase();
    const isProactive = decisionLower.includes('proactief') || decisionLower.includes('webinar') || decisionLower.includes('video') || decisionLower.includes('dialoog') || decisionLower.includes('focusgroep') || decisionLower.includes('campagne');
    const isMinimal = decisionLower.includes('niets doen') || decisionLower.includes('kort bericht') || decisionLower.includes('faq') || decisionLower.includes('geen commentaar') || decisionLower.includes('stilzwijgend');

    const poolType = isProactive ? 'proactive' : isMinimal ? 'minimal' : 'neutral';
    const index = round % 4;

    if (isProactive) {
        scenario.participantBehavior.communicationImpact = `De proactieve inzet van het bestuur werpt vruchten af. Deelnemers voelen zich serieus genomen en de extra uitleg heeft veel kou uit de lucht gehaald.`;
    } else if (isMinimal) {
        scenario.participantBehavior.communicationImpact = `De afwachtende houding van het bestuur wordt door de deelnemers geïnterpreteerd als onzekerheid. De roep om meer transparantie groeit.`;
    } else {
        scenario.participantBehavior.communicationImpact = `De gekozen communicatie heeft gezorgd for een basisniveau van rust, maar er blijven vragen hangen over de lange termijn.`;
    }

    scenario.participantFeedback = FEEDBACK_POOLS[poolType].participants[index];
    scenario.regulatorFeedback = FEEDBACK_POOLS[poolType].regulators[index];
    
    if (isProactive) scenario.afmScore = (scenario.afmScore || 0) + 3;
    if (isMinimal) scenario.afmScore = (scenario.afmScore || 0) - 3;

    return scenario;
}

export default function MonthlyScreen() {
    const { gameState, addMonthlyReport, addHistoryEvent, advanceRound, openRegulatoryQuestion, addRoundScore, setViewingRound, updatePendingDecision } = useGame();
    const [scenario, setScenario] = useState<GenerateMonthlyScenarioOutput | null>(null);
    const [shuffledOptions, setShuffledOptions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [transitionStep, setTransitionStep] = useState<'evaluation' | 'intro' | 'none'>('none');
    const { toast } = useToast();
    
    const isReviewMode = gameState.viewingRound !== null;
    const currentRound = isReviewMode ? gameState.viewingRound! : gameState.round;
    const lastSeenRoundRef = useRef<number | null>(null);
    const isFetchingRef = useRef<boolean>(false);

    const roundData = useMemo(() => {
        return gameState.monthlyReports.find(r => r.round === currentRound);
    }, [currentRound, gameState.monthlyReports]);

    useEffect(() => {
        if (transitionStep !== 'none') {
            const scrollContainer = document.querySelector('main div.flex-1.overflow-y-auto');
            if (scrollContainer) {
                scrollContainer.scrollTop = 0;
            }
        }
    }, [transitionStep]);

    useEffect(() => {
        if (!isReviewMode && !roundData && lastSeenRoundRef.current !== currentRound) {
            setScenario(null);
            setIsLoading(true);
        }
    }, [currentRound, isReviewMode, roundData]);

    const currentPredefinedDecision = useMemo(() => {
        if (gameState.scenarioMode === 'Predefined' && typeof gameState.pendingDecision === 'object' && gameState.pendingDecision !== null) {
            return (gameState.pendingDecision as Record<string, string[]>);
        }
        return {};
    }, [gameState.pendingDecision, gameState.scenarioMode]);

    useEffect(() => {
        if (scenario?.decisionOptions) {
            setShuffledOptions(shuffleArray(scenario.decisionOptions));
        } else {
            setShuffledOptions([]);
        }
    }, [scenario?.eventDescription]);

    const handleOptionToggle = (optionTitle: string, checked: boolean) => {
        if (isReviewMode) return;
        const next = { ...currentPredefinedDecision };
        if (checked) {
            next[optionTitle] = [...COHORTS];
        } else {
            delete next[optionTitle];
        }
        updatePendingDecision(next);
    };

    const handleCohortToggle = (optionTitle: string, cohort: string) => {
        if (isReviewMode) return;
        const existing = (currentPredefinedDecision[optionTitle] || []);
        if (!Array.isArray(existing)) return;

        const nextCohorts = existing.includes(cohort)
            ? existing.filter(c => c !== cohort)
            : [...existing, cohort];
        
        const next = { ...currentPredefinedDecision };
        if (nextCohorts.length === 0) {
            delete next[optionTitle];
        } else {
            next[optionTitle] = nextCohorts;
        }
        updatePendingDecision(next);
    };

    const handleTextChange = (value: string) => {
        if (isReviewMode) return;
        updatePendingDecision(value);
    };

    useEffect(() => {
        if (!roundData || isReviewMode) return;

        if (lastSeenRoundRef.current !== currentRound) {
            lastSeenRoundRef.current = currentRound;
            setScenario(roundData);
            setIsLoading(false);

            if (currentRound > 2) {
                setTransitionStep('evaluation');
            } else {
                setTransitionStep('intro');
            }
        }
    }, [roundData, currentRound, isReviewMode]);

    useEffect(() => {
        if (isReviewMode) {
            setTransitionStep('none');
            if (roundData) {
                setScenario(roundData);
                setIsLoading(false);
            } else {
                setError("Gegevens voor deze ronde zijn niet beschikbaar.");
                setIsLoading(false);
            }
            return;
        }

        if (roundData) {
            setScenario(roundData);
            setIsLoading(false);
            return;
        }

        async function fetchScenario() {
            if (gameState.user?.uid !== gameState.chairpersonId || isFetchingRef.current) return;

            if (!gameState.fundSettings) {
                setError("Fondsinstellingen niet gevonden.");
                setIsLoading(false);
                return;
            }

            isFetchingRef.current = true;
            setIsLoading(true);
            setScenario(null); 
            
            if (currentRound > 2) setTransitionStep('evaluation');
            else setTransitionStep('intro');

            const lastDecisionObj = gameState.history.filter(h => h.round === gameState.round - 1 && h.type === 'decision').pop();
            const lastDecisionText = lastDecisionObj?.description || null;

            if (gameState.scenarioMode === 'Predefined') {
                // FIXED MODE LOGIC
                setTimeout(() => {
                    const qCount = gameState.history.filter(h => h.type === 'regulatory').length;
                    const afmScores = gameState.history.filter(h => h.regulator === 'AFM' && h.type === 'score');
                    const dnbScores = gameState.history.filter(h => h.regulator === 'DNB' && h.type === 'score');
                    
                    const lastAfm = afmScores.length > 0 ? (afmScores[afmScores.length - 1].score || 0) : 0;
                    const lastDnb = dnbScores.length > 0 ? (dnbScores[dnbScores.length - 1].score || 0) : 0;

                    let pref: 'AFM' | 'DNB' | 'NONE' = 'NONE';
                    if (qCount < 4 && currentRound >= 4) {
                        if (lastAfm < 0) pref = 'AFM';
                        else if (lastDnb < 0) pref = 'DNB';
                        // Force logic for minimum 2 questions
                        else if (currentRound === 10 && !gameState.history.some(h => h.regulator === 'AFM')) pref = 'AFM';
                        else if (currentRound === 12 && !gameState.history.some(h => h.regulator === 'DNB')) pref = 'DNB';
                    }

                    let newScenario = JSON.parse(JSON.stringify(getRandomScenario(gameState.monthlyReports, pref)));
                    newScenario = enhanceScenarioWithDynamicFeedback(newScenario, lastDecisionText, currentRound);

                    handleNewScenario(newScenario);
                    setIsLoading(false);
                    isFetchingRef.current = false;
                }, 1000);
                return;
            }

            // AI MODE LOGIC
            const settings = gameState.fundSettings as FundSettings;
            let previousFundStateSummary = "Eerste ronde, geen vorige staat.";
            const lastReport = gameState.monthlyReports[gameState.monthlyReports.length-1];
            
            if (lastReport) {
                previousFundStateSummary = `Samenvatting vorige ronde:
- Belangrijkste gebeurtenis: ${lastReport.eventDescription}
- Marktontwikkelingen: ${lastReport.marketConditions.generalMarketDevelopments}
- Sentiment deelnemers: ${lastReport.participantBehavior.generalSentiment}
- BESLUIT VAN HET BESTUUR: ${lastDecisionText || "Geen specifieke actie ondernomen."}
`;
            }

            const askedQuestions = gameState.monthlyReports
                .flatMap(r => [r.dnbFeedback, r.afmFeedback])
                .filter(f => f && typeof f === 'string' && f.includes('?')) as string[];
            
            const input = {
                currentRound: currentRound,
                previousFundStateSummary: previousFundStateSummary,
                pensionGoalSummary: settings.financieleOpzet.pensioenDoelstelling,
                financialSetupSummary: `Regeling: ${settings.financieleOpzet.regeling}, Premie: ${settings.financieleOpzet.premie}%, Bescherming: ${settings.financieleOpzet.beschermingsRendementPercentage}%`,
                riskAttitudeAndInvestmentPolicySummary: `Jong: ${settings.risicoBeleid.jongeren}, Midden: ${settings.risicoBeleid.middelbare}, Oud: ${settings.risicoBeleid.ouderen}`,
                communicationPolicySummary: `Kanaal: ${settings.communicatieBeleid.kanaal}, Begeleiding: ${settings.communicatieBeleid.begeleiding}`,
                askedQuestions: askedQuestions
            };

            const result = await getMonthlyScenarioAction(input);
            if (result.success && result.data) {
                handleNewScenario(result.data);
            } else {
                setError(result.error || "Onbekende fout bij laden scenario.");
                toast({ variant: "destructive", title: "AI Fout", description: result.error });
            }
            setIsLoading(false);
            isFetchingRef.current = false;
        }

        const handleNewScenario = (newScenario: GenerateMonthlyScenarioOutput) => {
            if (currentRound > 2) setTransitionStep('evaluation');
            else setTransitionStep('intro');

            addMonthlyReport(newScenario, currentRound);
            
            addHistoryEvent({
                title: `Maandrapportage Ronde ${currentRound}`,
                description: newScenario.eventDescription,
                type: 'report'
            });

            // Trigger regulatory question if detected (Chairperson only, from round 4 onwards)
            if (gameState.user?.uid === gameState.chairpersonId && currentRound >= 4) {
                const qCount = gameState.history.filter(h => h.type === 'regulatory').length;
                if (qCount < 4) {
                    if (newScenario.dnbFeedback && newScenario.dnbFeedback.includes('?')) {
                        openRegulatoryQuestion({ body: 'DNB', question: newScenario.dnbFeedback });
                    } else if (newScenario.afmFeedback && newScenario.afmFeedback.includes('?')) {
                        openRegulatoryQuestion({ body: 'AFM', question: newScenario.afmFeedback });
                    }
                }
            }

            if (currentRound > 2) {
                const combinedFeedback = `${newScenario.participantFeedback || ""}\n\n${newScenario.regulatorFeedback || ""}`.trim();
                if (newScenario.afmScore !== undefined) {
                    addRoundScore(currentRound - 1, newScenario.afmScore, combinedFeedback, 'AFM');
                    addHistoryEvent({
                        type: 'score',
                        title: `Evaluatie AFM Ronde ${currentRound - 1}`,
                        description: newScenario.regulatorFeedback || combinedFeedback,
                        score: newScenario.afmScore,
                        regulator: 'AFM'
                    });
                }
                if (newScenario.dnbScore !== undefined) {
                    addRoundScore(currentRound - 1, newScenario.dnbScore, combinedFeedback, 'DNB');
                    addHistoryEvent({
                        type: 'score',
                        title: `Evaluatie DNB Ronde ${currentRound - 1}`,
                        description: newScenario.regulatorFeedback || combinedFeedback,
                        score: newScenario.dnbScore,
                        regulator: 'DNB'
                    });
                }
            }
        }

        fetchScenario();
    }, [currentRound, roundData, isReviewMode, addHistoryEvent, addMonthlyReport, gameState.fundSettings, gameState.monthlyReports, gameState.history, gameState.round, gameState.scenarioMode, toast, addRoundScore, gameState.user, gameState.chairpersonId, openRegulatoryQuestion]);
    
    const handleNextRound = () => {
        if (isReviewMode) {
            setViewingRound(null);
            return;
        }

        let decisionText = "";
        if (gameState.scenarioMode === 'Predefined') {
            decisionText = Object.entries(currentPredefinedDecision)
                .map(([title, cohorts]) => {
                    const cohortList = Array.isArray(cohorts) ? cohorts.join(', ') : '';
                    return `${title} (${cohortList})`;
                })
                .join('; ');
        } else {
            decisionText = (gameState.pendingDecision as string) || "";
        }

        addHistoryEvent({
            title: `Besluit Ronde ${currentRound}`,
            description: decisionText || "Geen actie ondernomen.",
            type: 'decision'
        });
        advanceRound();
    }

    const calculateCohortReturn = (profile: string) => {
        if (!scenario) return 0;
        const weights = RISK_PROFILE_WEIGHTS[profile] || RISK_PROFILE_WEIGHTS['neutraal'];
        const returns = scenario.marketConditions.investmentReturns;
        return (
            (returns['aandelen'] || 0) * weights.aandelen +
            (returns['obligaties'] || 0) * weights.obligaties +
            (returns['vastgoed'] || 0) * weights.vastgoed
        );
    };

    if (isLoading && !scenario) {
        if (currentRound > 2) {
            return (
                <GameLayout title={`Ronde ${currentRound}: Terugblik`} subtitle="Evaluatie van uw besluiten">
                    <div className="flex items-center justify-center py-4 md:py-8">
                        <Card className="w-full max-w-3xl border-primary/20 shadow-xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                            <CardHeader className="bg-primary/5 pb-4 md:pb-6">
                                <div className="flex items-center gap-2 text-primary mb-1 md:mb-2">
                                    <Star className="h-5 w-5 md:h-6 md:w-6 fill-primary" />
                                    <CardTitle className="text-lg md:text-xl">Evaluatie Vorige Maand</CardTitle>
                                </div>
                                <CardDescription className="text-xs md:text-sm">De toezichthouders wegen uw keuzes af...</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-12 pb-12 flex flex-col items-center justify-center space-y-6">
                                <div className="p-4 rounded-full bg-primary/5">
                                    <Loader text="De toezichthouders analyseren de impact van uw besluit..." className="text-primary" />
                                </div>
                                <p className="text-sm text-muted-foreground text-center max-w-md italic">
                                    "Een moment geduld alstublieft. De AFM en DNB verwerken de signalen van de markt en de koekebakkers..."
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </GameLayout>
            );
        }
        
        return (
            <GameLayout title={`Ronde ${currentRound}: Nieuwe Maand`} subtitle="Voorbereiden van de situatie">
                <div className="flex items-center justify-center py-2 md:py-4">
                    <Card className="w-full max-w-2xl border-accent/50 shadow-xl border-2 animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="bg-accent/5 text-center py-4 md:py-8">
                            <div className="flex justify-center mb-3 md:mb-4">
                                <div className="p-2 md:p-3 rounded-full bg-accent/10">
                                    <Sparkles className="h-6 w-6 md:h-10 md:w-10 text-accent-foreground" />
                                </div>
                            </div>
                            <CardDescription className="text-accent-foreground font-black uppercase tracking-[0.2em] mb-1 text-[9px] md:text-xs">Ronde {currentRound} / 14</CardDescription>
                            <CardTitle className="text-lg md:text-2xl font-bold leading-tight px-2">Nieuwe Situatie in de Maak</CardTitle>
                        </CardHeader>
                        <CardContent className="p-12 flex flex-col items-center justify-center space-y-6">
                            <div className="p-4 rounded-full bg-accent/5">
                                <Loader text="De situatie voor deze maand wordt voorbereid..." className="text-accent" />
                            </div>
                            <p className="text-sm text-muted-foreground text-center max-w-md italic">
                                "We halen de laatste beurskoersen en forum-updates van de koekebakkers op..."
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    if (error) {
        return <GameLayout title="Fout" subtitle="Er is iets misgegaan"><p className="text-destructive">{error}</p></GameLayout>
    }

    if (!scenario) return null;

    if (transitionStep === 'evaluation') {
        return (
            <GameLayout title={`Ronde ${currentRound}: Terugblik`} subtitle="Impact van uw besluiten">
                <div className="flex items-center justify-center py-4 md:py-8">
                    <Card className="w-full max-w-3xl border-primary/20 shadow-xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="bg-primary/5 pb-4 md:pb-6">
                            <div className="flex items-center gap-2 text-primary mb-1 md:mb-2">
                                <Star className="h-5 w-5 md:h-6 md:w-6 fill-primary" />
                                <CardTitle className="text-lg md:text-xl">Evaluatie Vorige Maand</CardTitle>
                            </div>
                            <CardDescription className="text-xs md:text-sm">Uw keuzes zijn beoordeeld door verschillende belanghebbenden.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 md:pt-8 space-y-6 md:space-y-8">
                            {isLoading || (!scenario.participantFeedback && !scenario.regulatorFeedback) ? (
                                <div className="py-12 flex flex-col items-center justify-center space-y-4">
                                    <Loader text="Impactanalyse wordt geladen..." />
                                </div>
                            ) : (
                                <>
                                    <div className="grid gap-6">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                                <UserRoundCheck className="h-3.5 w-3.5 text-primary" />
                                                Deelnemers & Werkgevers
                                            </div>
                                            <div className="p-4 rounded-xl bg-muted/30 border-l-4 border-primary">
                                                <p className="text-sm md:text-base leading-relaxed italic text-foreground/90">"{scenario.participantFeedback || "De koekebakkers wachten uw acties af."}"</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                                <Landmark className="h-3.5 w-3.5 text-amber-600" />
                                                Toezichthouders (AFM/DNB)
                                            </div>
                                            <div className="p-4 rounded-xl bg-muted/30 border-l-4 border-amber-600">
                                                <p className="text-sm md:text-base leading-relaxed italic text-foreground/90">"{scenario.regulatorFeedback || "De toezichthouders monitoren uw beleid."}"</p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 md:gap-6">
                                        <div className="p-4 md:p-5 rounded-xl border-2 bg-muted/30 shadow-inner text-center">
                                            <span className="text-[9px] md:text-[10px] font-bold text-muted-foreground uppercase block mb-1 md:mb-2 tracking-widest">Impact AFM</span>
                                            <span className={cn("text-2xl md:text-3xl font-black", (scenario.afmScore || 0) >= 0 ? "text-primary" : "text-destructive")}>
                                                {(scenario.afmScore || 0) > 0 ? '+' : ''}{scenario.afmScore || 0}
                                            </span>
                                        </div>
                                        <div className="p-4 md:p-5 rounded-xl border-2 bg-muted/30 shadow-inner text-center">
                                            <span className="text-[9px] md:text-[10px] font-bold text-muted-foreground uppercase block mb-1 md:mb-2 tracking-widest">Impact DNB</span>
                                            <span className={cn("text-2xl md:text-3xl font-black", (scenario.dnbScore || 0) >= 0 ? "text-primary" : "text-destructive")}>
                                                {(scenario.dnbScore || 0) > 0 ? '+' : ''}{scenario.dnbScore || 0}
                                            </span>
                                        </div>
                                    </div>

                                    <Button size="lg" onClick={() => setTransitionStep('intro')} className="w-full h-12 md:h-16 text-base md:text-lg font-bold shadow-lg">
                                        Door naar Ronde {currentRound} <ArrowRight className="ml-2 h-5 w-5 md:h-6 md:w-6" />
                                    </Button>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    if (transitionStep === 'intro') {
        return (
            <GameLayout title={`Ronde ${currentRound}: Nieuwe Maand`} subtitle="Een nieuwe situatie dient zich aan">
                <div className="flex items-center justify-center py-2 md:py-4">
                    <Card className="w-full max-w-2xl border-accent/50 shadow-xl border-2 animate-in fade-in zoom-in-95 duration-500 overflow-hidden text-center">
                        <CardHeader className="bg-accent/5 py-4 md:py-8">
                            <div className="flex justify-center mb-3 md:mb-4">
                                <div className="p-2 md:p-3 rounded-full bg-accent/10">
                                    <Sparkles className="h-6 w-6 md:h-10 md:w-10 text-accent-foreground" />
                                </div>
                            </div>
                            <CardDescription className="text-accent-foreground font-black uppercase tracking-[0.2em] mb-1 text-[9px] md:text-xs">Ronde {currentRound} / 14</CardDescription>
                            <CardTitle className="text-lg md:text-2xl font-bold leading-tight px-2">{scenario.eventDescription}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 md:p-8 space-y-4 md:space-y-6">
                            <p className="text-muted-foreground text-xs md:text-base leading-relaxed">
                                Er zijn nieuwe marktontwikkelingen en belangrijke signalen van uw deelnemers binnengekomen for deze maand.
                            </p>
                            <Button size="lg" onClick={() => setTransitionStep('none')} className="w-full sm:w-auto px-8 h-10 md:h-14 text-sm md:text-lg font-bold shadow-xl">
                                Bekijk Maandrapport <ArrowRight className="ml-2 h-4 w-4 md:h-5 md:w-5" />
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    const roundDecision = gameState.history.find(h => h.round === currentRound && h.type === 'decision');
    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    const excessRatio = 1 - protectionRatio;
    const returnsList = Object.values(scenario.marketConditions.investmentReturns);
    const averageTotalReturn = returnsList.reduce((a, b) => a + b, 0) / returnsList.length;
    const totalProtectionReturn = averageTotalReturn * protectionRatio;
    const totalExcessReturn = averageTotalReturn * excessRatio;

    const cohortReturns = {
        Jongeren: calculateCohortReturn(gameState.fundSettings?.risicoBeleid.jongeren || 'neutraal'),
        Middengroep: calculateCohortReturn(gameState.fundSettings?.risicoBeleid.middelbare || 'neutraal'),
        Ouderen: calculateCohortReturn(gameState.fundSettings?.risicoBeleid.ouderen || 'neutraal')
    };

    return (
        <GameLayout title={`Ronde ${currentRound}: Maandrapportage`} subtitle={scenario.eventDescription}>
            <div className="space-y-6 animate-in fade-in duration-500">
                {isReviewMode && (
                    <Alert className="border-amber-500 bg-amber-50 text-amber-900">
                        <History className="h-4 w-4 text-amber-600" />
                        <AlertTitle className="font-bold">Review Modus</AlertTitle>
                        <AlertDescription>U bekijkt de gegevens van Ronde {currentRound}.</AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2">
                        <CardHeader className="bg-muted/30">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-muted-foreground" />
                                <CardTitle className="text-lg">Marktontwikkelingen & Rendement</CardTitle>
                            </div>
                            <CardDescription className="pt-1">{scenario.marketConditions.generalMarketDevelopments}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-8">
                            <div>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-3">Asset Returns</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {Object.entries(scenario.marketConditions.investmentReturns).map(([asset, value]) => (
                                        <div key={asset} className="p-3 border rounded-lg bg-muted/10">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">{asset}</span>
                                            <span className={cn("text-lg font-bold", value >= 0 ? "text-primary" : "text-destructive")}>
                                                {(value * 100).toFixed(2)}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t pt-6">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-3">Totaalrendement per Leeftijdscohort</p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {Object.entries(cohortReturns).map(([cohort, value]) => (
                                        <div key={cohort} className="p-4 border-2 rounded-xl bg-background shadow-sm">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-xs font-semibold">{cohort}</span>
                                                <span className="text-[10px] text-muted-foreground italic">({gameState.fundSettings?.risicoBeleid[cohort.toLowerCase() as keyof typeof gameState.fundSettings.risicoBeleid]})</span>
                                            </div>
                                            <p className={cn("text-2xl font-bold", value >= 0 ? "text-primary" : "text-destructive")}>
                                                {(value * 100).toFixed(2)}%
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-primary/20 shadow-md">
                        <CardHeader className="bg-primary/10">
                            <div className="flex items-center gap-2 text-primary">
                                <Calculator className="h-5 w-5" />
                                <JargonBuster term={GLOSSARY.Rendementverdeling.title} definition={GLOSSARY.Rendementverdeling.definition}>
                                    <CardTitle className="text-base font-bold">Verdeling Totaalrendement</CardTitle>
                                </JargonBuster>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            <div className="space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Gemiddeld Rendement</span>
                                    <span className={cn("text-xl font-bold", averageTotalReturn >= 0 ? "text-primary" : "text-destructive")}>
                                        {(averageTotalReturn * 100).toFixed(2)}%
                                    </span>
                                </div>
                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                    <div className={cn("h-full", averageTotalReturn >= 0 ? "bg-primary" : "bg-destructive")} style={{ width: '100%' }} />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5">
                                    <JargonBuster term={GLOSSARY.Beschermingsrendement.title} definition={GLOSSARY.Beschermingsrendement.definition}>
                                        <span className="text-[10px] font-bold text-primary uppercase">Bescherming ({(protectionRatio * 100).toFixed(0)}%)</span>
                                    </JargonBuster>
                                    <p className={cn("text-2xl font-bold", totalProtectionReturn >= 0 ? "text-primary" : "text-destructive")}>{(totalProtectionReturn * 100).toFixed(2)}%</p>
                                </div>
                                <div className="p-4 rounded-xl border-2 border-accent/20 bg-accent/5">
                                    <JargonBuster term={GLOSSARY.Overrendement.title} definition={GLOSSARY.Overrendement.definition}>
                                        <span className="text-[10px] font-bold text-accent-foreground uppercase">Overrendement ({(excessRatio * 100).toFixed(0)}%)</span>
                                    </JargonBuster>
                                    <p className={cn("text-2xl font-bold", totalExcessReturn >= 0 ? "text-accent-foreground" : "text-destructive")}>{(totalExcessReturn * 100).toFixed(2)}%</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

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
                                    <p className="text-sm font-medium leading-relaxed">{scenario.participantBehavior.generalSentiment}</p>
                                </div>
                                {scenario.participantBehavior.communicationImpact && (
                                    <div className="flex-1 p-4 rounded-xl bg-accent/10 border border-accent/20">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Zap className="h-4 w-4 text-accent-foreground" />
                                            <span className="text-xs font-bold text-accent-foreground uppercase tracking-wider">Impact Vorige Keuzes</span>
                                        </div>
                                        <p className="text-sm italic text-accent-foreground leading-relaxed">"{scenario.participantBehavior.communicationImpact}"</p>
                                    </div>
                                )}
                            </div>
                            <div className="pt-4 border-t">
                                <div className="flex items-center gap-2 mb-3">
                                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Signalen & Incidenten</span>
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
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">Verwacht Pensioen (Gem.)</span>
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

                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        {isReviewMode ? "Vastgelegd Besluit" : "Uw Besluit als Bestuur"}
                    </h3>
                    <Card>
                        <CardHeader className="py-3 md:py-4">
                            <CardTitle className="text-base font-semibold">Communicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">
                                {isReviewMode ? "Dit is wat u in deze ronde heeft besloten." : "Wat communiceert u deze maand?"}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pb-4">
                             {isReviewMode ? (
                                <div className="p-4 rounded-md border bg-muted/30">
                                    <p className="text-sm italic">{roundDecision?.description || "Geen actie ondernomen."}</p>
                                </div>
                             ) : (
                                <>
                                    {gameState.scenarioMode === 'Predefined' ? (
                                        <div className="space-y-2">
                                            {shuffledOptions.map((option, index) => {
                                                const isSelected = !!currentPredefinedDecision[option.title];
                                                const selectedCohorts = currentPredefinedDecision[option.title] || [];

                                                return (
                                                    <div 
                                                        key={index} 
                                                        className={cn(
                                                            "flex flex-col rounded-md border-2 p-2.5 transition-all shadow-sm",
                                                            isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                                                        )}
                                                    >
                                                        <div className="flex items-start space-x-2">
                                                            <Checkbox
                                                                id={`option-${index}`}
                                                                onCheckedChange={(checked) => handleOptionToggle(option.title, !!checked)}
                                                                checked={isSelected}
                                                                className="h-3.5 w-3.5 mt-0.5"
                                                            />
                                                            <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                                                                <Label htmlFor={`option-${index}`} className="font-semibold text-[13px] cursor-pointer leading-tight">{option.title}</Label>
                                                                <p className="text-[11px] text-muted-foreground leading-snug">{option.description}</p>
                                                            </div>
                                                        </div>
                                                        
                                                        {isSelected && (
                                                            <div className="mt-3 pt-3 border-t flex flex-col gap-2 animate-in slide-in-from-top-2 duration-200">
                                                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Inzetten voor:</span>
                                                                <div className="flex flex-wrap gap-1.5">
                                                                    {COHORTS.map(cohort => (
                                                                        <Button
                                                                            key={cohort}
                                                                            variant={selectedCohorts.includes(cohort) ? "default" : "outline"}
                                                                            size="sm"
                                                                            className="h-6 text-[9px] px-2 font-bold"
                                                                            onClick={() => handleCohortToggle(option.title, cohort)}
                                                                        >
                                                                            {selectedCohorts.includes(cohort) && <Check className="mr-1 h-2.5 w-2.5" />}
                                                                            {cohort}
                                                                        </Button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <Textarea 
                                            value={typeof gameState.pendingDecision === 'string' ? gameState.pendingDecision : ""}
                                            onChange={(e) => handleTextChange(e.target.value)}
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
                        <Button onClick={() => setViewingRound(null)} variant="default" className="bg-amber-600 hover:bg-amber-700">
                            <History className="mr-2 h-4 w-4" /> Terug naar Actieve Ronde
                        </Button>
                    ) : (
                        <div className="w-full">
                            <ConsensusControl 
                                onAllApproved={handleNextRound} 
                                disabled={ 
                                    (gameState.scenarioMode === 'Predefined' && Object.keys(currentPredefinedDecision).length === 0) || 
                                    (gameState.scenarioMode === 'AI' && !gameState.pendingDecision) 
                                }
                            />
                        </div>
                    )}
                </div>
            </div>
        </GameLayout>
    )
}
