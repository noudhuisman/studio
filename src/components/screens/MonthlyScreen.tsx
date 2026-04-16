
"use client"

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Loader } from '../ui/loader';
import { getMonthlyScenarioAction } from '@/app/actions';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { FundSettings, StoredMonthlyReport, RisicoBeleid, TimelineEvent } from '@/lib/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { getRandomScenario } from '@/lib/scenarios';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { History, ArrowRight, Info, Users, MessageCircle, Zap, TrendingUp, Landmark, Calculator, Star, Quote, Check, Sparkles, UserCheck, ShieldAlert, AlertTriangle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { cn } from '@/lib/utils';
import ConsensusControl from '../ConsensusControl';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';
import { Badge } from '../ui/badge';

const RISK_PROFILE_WEIGHTS: Record<string, { aandelen: number; obligaties: number; vastgoed: number }> = {
    'zeer defensief': { aandelen: 0.10, obligaties: 0.80, vastgoed: 0.10 },
    'defensief': { aandelen: 0.25, obligaties: 0.65, vastgoed: 0.10 },
    'neutraal': { aandelen: 0.50, optimistisch: 0.40, vastgoed: 0.10 },
    'offensief': { aandelen: 0.75, obligaties: 0.15, vastgoed: 0.10 },
    'zeer offensief': { aandelen: 0.90, obligaties: 0.00, vastgoed: 0.10 }
};

const COHORTS = ['Jongeren', 'Middengroep', 'Ouderen'];

const COHORT_KEY_MAP: Record<string, keyof RisicoBeleid> = {
    'Jongeren': 'jongeren',
    'Middengroep': 'middelbare',
    'Ouderen': 'ouderen'
};

const FEEDBACK_POOLS = {
    proactive: {
        participants: [
            "De koekebakkers waarderen de proactieve en open houding van het bestuur enorm. 'Eindelijk een fonds dat echt praat met ons,' klinkt het op de werkvloer.",
            "Uw inzet op moderne communicatie werpt vruchten af. Men voelt zich serieus genomen door de heldere uitleg, wat de rust in de organisatie aanzienlijk vergroot.",
            "Het bestuur toont echt leiderschap door niet af te wachten maar de dialoog op te zoeken. Deelnemers geven aan dat dit type bestuur vertrouwen wekt.",
            "De transparante koers wordt geprezen op het forum. De koekebakkers voelen dat zij onderdeel zijn van het fonds en niet slechts een nummer."
        ]
    },
    minimal: {
        participants: [
            "Er heerst onbegrip en frustratie in de bakkerijen. Men vindt de summiere informatievoorziening 'mager' en heeft het gevoel dat het bestuur liever zwijgt.",
            "De afwachtende houding van het bestuur wordt op het forum geïnterpreteerd als onzekerheid of desinteresse in de zorgen van de koekebakkers.",
            "Deelnemers voelen zich aan hun lot overgelaten in deze onzekere markt. 'Horen we nog wat van ons bestuur?' is een veelgehoorde kreet in de pauzeruimtes.",
            "De radiostilte zorgt voor een gevaarlijk vacuüm dat nu wordt ingevuld door speculaties en geruchten, wat het vertrouwen geen goed doet."
        ]
    },
    neutral: {
        participants: [
            "De gekozen communicatie heeft gezorgd voor een basisniveau van rust, al blijven er bij de meer betrokken koekebakkers nog wel wat kritische vragen hangen.",
            "Deelnemers hebben de informatie ontvangen en geaccepteerd, maar de echte betrokkenheid bij het fonds blijft op dit moment nog wat achter.",
            "Een degelijke en zakelijke reactie van het bestuur. Het is niet verrassend, maar het dekt de lading voor de meeste koekebakkers op dit moment.",
            "Men is gematigd tevreden. De verstrekte informatie is technisch correct en duidelijk, maar mist soms de persoonlijke 'touch'."
        ]
    },
    overkill: {
        participants: [
            "Deelnemers klagen over een 'informatie-overload'. Men krijgt zo veel mailtjes en updates dat het overzicht volledig verloren gaat. 'Ik wil gewoon bakken,' klinkt het.",
            "Er ontstaat irritatie in de bakkerijen. De koekebakkers vinden de constante stroom aan video's en webinars overdreven en vragen zich af wat dit allemaal kost.",
            "De overdaad aan communicatie werkt averechts: mensen raken in de war door de vele details en de roep om eenvoud groeit.",
            "Het bestuur lijkt door te schieten in transparantie. De achterban ervaart de constante updates als paniekerig, wat het vertrouwen juist schaadt."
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

const formatPercent = (val: number) => {
    if (isNaN(val)) return '0,00%';
    return new Intl.NumberFormat('nl-NL', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(val * 100) + '%';
};

const formatWholeNumber = (val: number) => {
    if (isNaN(val)) return '0';
    return new Intl.NumberFormat('nl-NL').format(val);
};

function enhanceScenarioWithDynamicFeedback(scenario: GenerateMonthlyScenarioOutput, prevDecision: string | null, round: number): GenerateMonthlyScenarioOutput {
    if (!prevDecision) return scenario;

    const decisionLower = prevDecision.toLowerCase();
    
    const isProactive = decisionLower.includes('proactief') || decisionLower.includes('webinar') || decisionLower.includes('video') || decisionLower.includes('dialoog') || decisionLower.includes('focusgroep') || decisionLower.includes('campagne') || decisionLower.includes('mailing op maat') || decisionLower.includes('rekentool') || decisionLower.includes('bijeenkomsten') || decisionLower.includes('podcast') || decisionLower.includes('infolijn');
    const isMinimal = decisionLower.includes('niets doen') || decisionLower.includes('kort bericht') || decisionLower.includes('geen commentaar') || decisionLower.includes('stilzwijgend') || decisionLower.includes('status quo') || decisionLower.includes('standaard proces') || decisionLower.includes('beperken') || decisionLower.includes('geen actie') || decisionLower.includes('beheerst blijven');
    
    const optionCount = prevDecision.split('; ').length;
    const highImpactKeywords = ['webinar', 'video', 'campagne', 'bijeenkomsten', 'podcast', 'audit'].filter(k => decisionLower.includes(k));
    
    const isOverkill = (optionCount >= 3) || highImpactKeywords.length >= 2;

    let poolType: 'proactive' | 'minimal' | 'neutral' | 'overkill' = 'neutral';
    
    if (isOverkill) {
        poolType = 'overkill';
    } else if (isProactive) {
        poolType = 'proactive';
    } else if (isMinimal) {
        poolType = 'minimal';
    }

    const pool = FEEDBACK_POOLS[poolType].participants;
    const index = round % pool.length;

    if (poolType === 'overkill') {
        scenario.participantBehavior.communicationImpact = `Het bestuur schiet door in haar zendingsdrang. Deelnemers ervaren een overload aan informatie en de hoge kosten voor deze brede inzet drukken zwaar op de efficiency-normen van DNB.`;
        scenario.afmScore = -2;
        scenario.dnbScore = -4;
    } else if (poolType === 'proactive') {
        scenario.participantBehavior.communicationImpact = `De proactieve inzet van het bestuur werpt duidelijk zijn vruchten af. Deelnemers voelen zich serieus genomen door de extra uitleg, wat de rust heeft doen terugkeren.`;
        scenario.afmScore = 4;
        scenario.dnbScore = 2;
    } else if (poolType === 'minimal') {
        scenario.participantBehavior.communicationImpact = `De afwachtende en minimale houding van het bestuur wordt door de deelnemers geïnterpreteerd als onzekerheid. De roep om meer transparantie groeit op het forum.`;
        scenario.afmScore = -4;
        scenario.dnbScore = -2;
    } else {
        scenario.participantBehavior.communicationImpact = `De gekozen communicatie heeft gezorgd voor een basisniveau van rust in de bakkerijen, maar de echte betrokkenheid bij het fonds blijft nog wat achter.`;
        scenario.afmScore = 1;
        scenario.dnbScore = 1;
    }

    scenario.participantFeedback = pool[index];
    
    return scenario;
}

export default function MonthlyScreen() {
    const { gameState, addMonthlyReport, addHistoryEvent, advanceRound, openRegulatoryQuestion, addRoundScore, setViewingRound, updatePendingMonthlyDecision, setLocalHideRegulatory, setTransitionStep, setLocalHideCrisis } = useGame();
    const [scenario, setScenario] = useState<StoredMonthlyReport | null>(null);
    const [shuffledOptions, setShuffledOptions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();
    
    const isReviewMode = gameState.viewingRound !== null;
    const currentRound = isReviewMode ? gameState.viewingRound! : gameState.round;
    const lastSeenRoundRef = useRef<number | null>(null);
    const isFetchingRef = useRef<boolean>(false);

    const hasActiveRegulatory = !!gameState.activeRegulatoryQuestion;
    const transitionStep = isReviewMode ? 'none' : gameState.transitionStep;

    const roundData = useMemo(() => {
        return gameState.monthlyReports.find(r => r.round === currentRound);
    }, [currentRound, gameState.monthlyReports]);

    const previousRoundData = useMemo(() => {
        return gameState.monthlyReports.find(r => r.round === currentRound - 1);
    }, [currentRound, gameState.monthlyReports]);

    const prevRoundEvents = useMemo(() => {
        return gameState.history.filter(e => e.round === currentRound - 1);
    }, [currentRound, gameState.history]);

    const prevScoreBreakdown = useMemo(() => {
        const decision = prevRoundEvents.find(e => e.type === 'decision');
        const scores = prevRoundEvents.filter(e => e.type === 'score');
        const interventions = prevRoundEvents.filter(e => e.type === 'regulatory');

        return {
            consensusPenalty: decision?.consensusPenalty || 0,
            baseScores: scores.map(s => ({ label: s.regulator || 'Toezicht', score: s.score || 0 })),
            interventionScores: interventions.map(i => ({ label: `Interventie ${i.regulator}`, score: i.totalScoreChange || 0 }))
        };
    }, [prevRoundEvents]);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        const scrollContainers = document.querySelectorAll('.overflow-y-auto');
        scrollContainers.forEach(container => {
            container.scrollTop = 0;
        });
    }, [transitionStep, currentRound]);

    // Update scenario and isLoading based on context data (roundData)
    useEffect(() => {
        if (roundData) {
            setScenario(roundData);
            setIsLoading(false);
        } else if (!isReviewMode && currentRound !== 7) {
            setIsLoading(true);
        } else if (currentRound === 7) {
            setIsLoading(false);
        }
    }, [roundData, currentRound, isReviewMode]);

    useEffect(() => {
        if (lastSeenRoundRef.current !== currentRound && !isReviewMode && currentRound !== 7) {
            if (!roundData) {
                setScenario(null);
                setIsLoading(true);
            }
            lastSeenRoundRef.current = currentRound;
        }
    }, [currentRound, isReviewMode, roundData]);

    const currentPredefinedDecision = useMemo(() => {
        if (gameState.scenarioMode === 'Predefined' && typeof gameState.pendingMonthlyDecision === 'object' && gameState.pendingMonthlyDecision !== null) {
            return (gameState.pendingMonthlyDecision as Record<string, string[]>);
        }
        return {};
    }, [gameState.pendingMonthlyDecision, gameState.scenarioMode]);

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
        updatePendingMonthlyDecision(next);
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
        updatePendingMonthlyDecision(next);
    };

    const handleTextareaChangeInternal = (value: string) => {
        updatePendingMonthlyDecision(value);
    }

    useEffect(() => {
        if (isReviewMode || roundData || isFetchingRef.current) return;
        
        // Don't fetch normal monthly scenario for round 7 (Crisis)
        if (currentRound === 7) {
            setIsLoading(false);
            return;
        }

        // Only Chairperson fetches the scenario to avoid conflicts
        if (gameState.user?.uid !== gameState.chairpersonId) return;

        async function fetchScenario() {
            if (!gameState.fundSettings) {
                setError("Fondsinstellingen niet gevonden.");
                setIsLoading(false);
                return;
            }

            isFetchingRef.current = true;
            setIsLoading(true);
            
            const lastDecisionObj = gameState.history.filter(h => h.round === gameState.round - 1 && h.type === 'decision').pop();
            const lastDecisionText = lastDecisionObj?.description || null;

            if (gameState.scenarioMode === 'Predefined') {
                setTimeout(() => {
                    const afmCount = gameState.history.filter(h => h.regulator === 'AFM' && h.type === 'regulatory').length;
                    const dnbCount = gameState.history.filter(h => h.regulator === 'DNB' && h.type === 'regulatory').length;
                    
                    const afmScores = gameState.history.filter(h => h.regulator === 'AFM' && h.type === 'score');
                    const dnbScores = gameState.history.filter(h => h.regulator === 'DNB' && h.type === 'score');
                    
                    const lastAfm = afmScores.length > 0 ? (afmScores[afmScores.length - 1].score || 0) : 0;
                    const lastDnb = dnbScores.length > 0 ? (dnbScores[dnbScores.length - 1].score || 0) : 0;

                    let pref: 'AFM' | 'DNB' | 'NONE' | 'STRICT_NO_QUESTIONS' = 'NONE';
                    
                    if (currentRound < 4) {
                        pref = 'STRICT_NO_QUESTIONS';
                    } else {
                        if (lastAfm < 0 && afmCount < 2) pref = 'AFM';
                        else if (lastDnb < 0 && dnbCount < 2) pref = 'DNB';
                        else if (currentRound === 10 && afmCount < 1) pref = 'AFM';
                        else if (currentRound === 12 && dnbCount < 1) pref = 'DNB';
                        else if (afmCount < 2 && Math.random() > 0.7) pref = 'AFM';
                        else if (dnbCount < 2 && Math.random() > 0.7) pref = 'DNB';
                    }

                    let newScenario = JSON.parse(JSON.stringify(getRandomScenario(gameState.monthlyReports, pref)));
                    newScenario = enhanceScenarioWithDynamicFeedback(newScenario, lastDecisionText, currentRound);

                    handleNewScenario(newScenario);
                    setIsLoading(false);
                    isFetchingRef.current = false;
                }, 1000);
                return;
            }

            const settings = gameState.fundSettings as FundSettings;
            let previousFundStateSummary = "Eerste ronde, geen vorige staat.";
            const lastReport = gameState.monthlyReports[gameState.monthlyReports.length-1];
            
            if (lastReport) {
                previousFundStateSummary = `Samenvatting vorige ronde:
- Belangrijkste gebeurtenis: ${lastReport.eventDescription}
- Marktontwikkelingen: ${lastReport.marketConditions.generalMarketDevelopments}
- Sentiment deelnemers: ${lastReport.participantBehavior.generalSentiment}
- BESLUIT VAN HET BESTUUR: ${lastDecisionText || "Geen actie ondernomen."}
`;
            }

            const askedQuestions = gameState.monthlyReports
                .flatMap(r => [r.dnbFeedback, r.afmFeedback])
                .filter(f => f && typeof f === 'string' && f.includes('?')) as string[];
            
            const input = {
                currentRound: currentRound,
                previousFundStateSummary: previousFundStateSummary,
                pensionGoalSummary: `Ambitie: ${settings.financieleOpzet.ambitieTekst}`,
                financialSetupSummary: `Regeling: ${settings.financieleOpzet.regeling}, Premie: ${settings.financieleOpzet.premie}%, Renteafdekking: ${settings.financieleOpzet.beschermingsRendementPercentage}%`,
                riskAttitudeAndInvestmentPolicySummary: `Jong: ${settings.risicoBeleid.jongeren}, Midden: ${settings.risicoBeleid.middelbare}, Oud: ${settings.risicoBeleid.ouderen}`,
                communicationPolicySummary: `Kanaal: ${settings.communicatieBeleid.kanaal}, Begeleiding: ${settings.communicatieBeleid.begeleiding}, Personalisatie: ${settings.communicatieBeleid.personalisatie}`,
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
            addMonthlyReport(newScenario, currentRound);
            
            addHistoryEvent({
                title: `Maandrapportage Ronde ${currentRound}`,
                description: newScenario.eventDescription,
                type: 'report'
            });

            if (currentRound >= 4) {
                const afmCount = gameState.history.filter(h => h.regulator === 'AFM' && h.type === 'regulatory').length;
                const dnbCount = gameState.history.filter(h => h.regulator === 'DNB' && h.type === 'regulatory').length;

                if (newScenario.dnbFeedback && newScenario.dnbFeedback.includes('?') && dnbCount < 2) {
                    openRegulatoryQuestion({ body: 'DNB', question: newScenario.dnbFeedback });
                } else if (newScenario.afmFeedback && newScenario.afmFeedback.includes('?') && afmCount < 2) {
                    openRegulatoryQuestion({ body: 'AFM', question: newScenario.afmFeedback });
                }
            }

            if (currentRound > 2) {
                const combinedFeedback = `${newScenario.participantFeedback || ""}\n\n${newScenario.regulatorFeedback || ""}`.trim();
                if (newScenario.afmScore !== undefined) {
                    addRoundScore(currentRound - 1, newScenario.afmScore, combinedFeedback, 'AFM');
                    addHistoryEvent({
                        type: 'score',
                        round: currentRound - 1,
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
                        round: currentRound - 1,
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

        if (hasActiveRegulatory) {
            toast({
                variant: "destructive",
                title: "Interventie Vereist",
                description: "Beantwoord eerst de vraag van de toezichthouder voordat u doorgaat naar de volgende ronde."
            });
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
            decisionText = (gameState.pendingMonthlyDecision as string) || "";
        }

        addHistoryEvent({
            title: `Besluit Ronde ${currentRound}`,
            description: decisionText || "Geen actie ondernomen.",
            type: 'decision',
            score: 0
        });
        advanceRound();
    }

    const calculateCohortReturn = (profile: string) => {
        if (!scenario) return 0;
        const weights = RISK_PROFILE_WEIGHTS[profile] || RISK_PROFILE_WEIGHTS['neutraal'];
        const returns = scenario.marketConditions.investmentReturns;
        return (
            (returns['aandelen'] || 0) * (weights.aandelen || 0) +
            (returns['obligaties'] || 0) * (weights.obligaties || 0) +
            (returns['vastgoed'] || 0) * (weights.vastgoed || 0)
        );
    };

    const disabledReason = useMemo(() => {
        if (hasActiveRegulatory) return "Los eerst de toezicht-interventie op";
        if (gameState.scenarioMode === 'Predefined' && Object.keys(currentPredefinedDecision).length === 0) return "Selecteer minimaal één strategie";
        if (gameState.scenarioMode === 'AI' && !gameState.pendingMonthlyDecision) return "Omschrijf uw maand-besluit";
        return undefined;
    }, [hasActiveRegulatory, gameState.scenarioMode, currentPredefinedDecision, gameState.pendingMonthlyDecision]);

    // Use currentRound in the check to ensure we are showing a loader for the CORRECT round
    const isActuallyLoading = (isLoading || !scenario || scenario.round !== currentRound) && currentRound !== 7 && !isReviewMode;

    if (isActuallyLoading) {
        const loadingTitle = currentRound > 2 ? "Terugblik" : "Nieuwe Maand";
        const loadingText = currentRound > 2 
            ? "De resultaten van uw besluit worden geanalyseerd..."
            : "De situatie voor deze maand wordt voorbereid...";

        return (
            <GameLayout title={`Ronde ${currentRound}: ${loadingTitle}`} subtitle="Moment geduld...">
                <div className="flex items-center justify-center py-2 md:py-6">
                    <Card className="w-full max-w-2xl border-primary/20 shadow-xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="bg-primary/5 pb-2 md:pb-4">
                            <div className="flex items-center gap-2 text-primary mb-1">
                                <Sparkles className="h-5 w-5" />
                                <CardTitle className="text-lg">Bezig met laden...</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-8 pb-8 flex flex-col items-center justify-center space-y-4">
                            <div className="p-3 rounded-full bg-primary/5">
                                <Loader text={loadingText} className="text-primary" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    if (error) {
        return <GameLayout title="Fout" subtitle="Er is iets misgegaan"><p className="text-destructive">{error}</p></GameLayout>
    }

    // Special view for Round 7 (Crisis) when Dashboard is hidden
    if (currentRound === 7 && gameState.localHideCrisis && !isReviewMode) {
        const prevReport = previousRoundData;
        return (
            <GameLayout title="Ronde 7: Crisis Dashboard" subtitle="Monitoring tijdens wereldwijde onrust">
                <div className="space-y-6">
                    <Alert variant="destructive" className="animate-urgent-glow bg-red-50 border-red-200">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <div className="flex justify-between items-center w-full">
                            <div>
                                <AlertTitle className="text-red-800 font-bold">CRISIS ACTIEF: INVASIE GROENLAND</AlertTitle>
                                <AlertDescription className="text-red-700">De financiële markten zijn in vrije val. Het bestuur moet per direct reageren.</AlertDescription>
                            </div>
                            <Button size="sm" onClick={() => setLocalHideCrisis(false)} className="bg-red-600 hover:bg-red-700 text-white font-bold ml-4">
                                Naar Crisisbesluit <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                    </Alert>

                    {prevReport && (
                        <div className="opacity-60 pointer-events-none">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Card>
                                    <CardHeader className="bg-muted/30">
                                        <CardTitle className="text-base">Status per Eind Ronde 6</CardTitle>
                                    </CardHeader>
                                    <CardContent className="pt-4 space-y-4">
                                        <div className="flex justify-between border-b pb-2">
                                            <span className="text-sm">Totaal Vermogen</span>
                                            <span className="font-bold">€{formatWholeNumber(prevReport.financialMetrics.totalPensionAssets)}M</span>
                                        </div>
                                        <div className="flex justify-between border-b pb-2">
                                            <span className="text-sm">Sentiment Deelnemers</span>
                                            <span className="font-bold">{prevReport.participantBehavior.generalSentiment}</span>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="bg-muted/30">
                                        <CardTitle className="text-base">Vorige Marktontwikkeling</CardTitle>
                                    </CardHeader>
                                    <CardContent className="pt-4">
                                        <p className="text-xs italic">"{prevReport.marketConditions.generalMarketDevelopments}"</p>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    )}
                    
                    <div className="p-8 text-center bg-muted/20 rounded-xl border-2 border-dashed">
                        <p className="text-muted-foreground text-sm italic">
                            De actuele cijfers voor Ronde 7 zijn op dit moment onvoorspelbaar door de crisis. 
                            Keer terug naar het crisisscherm om de koers te bepalen.
                        </p>
                    </div>
                </div>
            </GameLayout>
        );
    }

    if (!scenario || scenario.round !== currentRound) return null;

    if (transitionStep === 'evaluation') {
        const totalRoundChange = prevScoreBreakdown.consensusPenalty + 
            prevScoreBreakdown.baseScores.reduce((a, b) => a + b.score, 0) +
            prevScoreBreakdown.interventionScores.reduce((a, b) => a + b.score, 0);

        return (
            <GameLayout title={`Ronde ${currentRound}: Terugblik`} subtitle="Impact van uw besluiten">
                <div className="flex flex-col items-center py-2 md:py-6 gap-6">
                    <Card className="w-full max-w-2xl border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="bg-primary/5 py-4 text-center border-b">
                            <div className="flex justify-center mb-2">
                                <div className="p-2 rounded-full bg-primary/10 text-primary">
                                    <Users className="h-8 w-8" />
                                </div>
                            </div>
                            <CardTitle className="text-xl md:text-2xl font-extrabold tracking-tight">Beleving van de Deelnemers</CardTitle>
                            <CardDescription className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-0.5">Evaluatie van ronde {currentRound - 1}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 pb-6 space-y-6">
                            <div className="space-y-4">
                                <div className="p-6 rounded-2xl bg-muted/30 border-l-4 border-primary relative shadow-inner">
                                    <Quote className="absolute -top-2 -left-1 h-8 w-8 text-primary/10" />
                                    <p className="text-lg md:text-xl leading-relaxed italic text-foreground/90 font-semibold text-center">
                                        "{scenario.participantFeedback || "De koekebakkers wachten uw acties af."}"
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="w-full max-w-2xl border-accent/20 shadow-xl animate-in slide-in-from-bottom-4 duration-700 delay-300">
                        <CardHeader className="py-3 bg-accent/5 border-b">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Calculator className="h-5 w-5 text-accent-foreground" />
                                    <CardTitle className="text-base font-bold">Financieel & Toezicht Resultaat</CardTitle>
                                </div>
                                <Badge className={cn("font-mono font-black", totalRoundChange >= 0 ? "bg-primary" : "bg-destructive")}>
                                    {totalRoundChange >= 0 ? '+' : ''}{totalRoundChange} punten
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-3">
                            {prevScoreBreakdown.baseScores.map((s, i) => (
                                <div key={i} className="flex justify-between items-center text-sm p-2 rounded bg-muted/20">
                                    <span className="font-medium">{s.label} oordeel</span>
                                    <span className={cn("font-bold", s.score >= 0 ? "text-primary" : "text-destructive")}>
                                        {s.score >= 0 ? '+' : ''}{s.score}
                                    </span>
                                </div>
                            ))}
                            {prevScoreBreakdown.interventionScores.map((s, i) => (
                                <div key={i} className="flex justify-between items-center text-sm p-2 rounded bg-destructive/5 border border-destructive/10">
                                    <span className="font-medium text-destructive">{s.label}</span>
                                    <span className="font-bold text-destructive">{s.score}</span>
                                </div>
                            ))}
                            {prevScoreBreakdown.consensusPenalty !== 0 && (
                                <div className="flex justify-between items-center text-sm p-2 rounded bg-amber-50 border border-amber-100">
                                    <div className="flex flex-col">
                                        <span className="font-medium text-amber-800">Consensus Penalty</span>
                                        <span className="text-[9px] text-amber-600 italic">-1 punt per lid dat niet op 'Akkoord' stond</span>
                                    </div>
                                    <span className="font-bold text-amber-700">{prevScoreBreakdown.consensusPenalty}</span>
                                </div>
                            )}
                            
                            <div className="flex justify-center pt-4">
                                <Button size="lg" onClick={() => setTransitionStep('intro')} className="w-full md:w-auto px-10 h-12 text-base font-extrabold shadow-xl hover:scale-[1.02] transition-transform">
                                    Naar Ronde {currentRound} <ArrowRight className="ml-2 h-5 w-5" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    if (transitionStep === 'intro') {
        return (
            <GameLayout title={`Ronde ${currentRound}: Nieuwe Maand`} subtitle="Situatieschets">
                <div className="flex items-center justify-center py-2 md:py-6">
                    <Card className="w-full max-w-2xl border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                        <CardHeader className="bg-primary/5 py-6 text-center border-b">
                            <div className="flex justify-center mb-3">
                                <div className="p-3 rounded-full bg-primary/10 shadow-sm">
                                    <Sparkles className="h-10 w-10 text-primary" />
                                </div>
                            </div>
                            <CardDescription className="text-primary font-black uppercase tracking-[0.2em] text-[10px] mb-1">Ronde {currentRound}</CardDescription>
                            <CardTitle className="text-2xl md:text-3xl font-black leading-tight tracking-tighter">{scenario.eventDescription}</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-8 pb-8 text-center space-y-8">
                            <p className="text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto font-medium">
                                Een nieuwe maand voor het bestuur. Analyseer de markten en bepaal uw koers.
                            </p>
                            
                            <div className="flex flex-col items-center gap-4">
                                <Button size="lg" onClick={() => setTransitionStep('none')} className="w-full md:w-auto px-12 h-14 text-xl font-black shadow-2xl hover:scale-[1.02] transition-transform">
                                    Start de Maand <ArrowRight className="ml-2 h-6 w-6" />
                                </Button>
                                <div className="flex items-center gap-2 bg-muted px-3 py-1 rounded-full border border-dashed">
                                    <TrendingUp className="h-3.5 w-3.5 text-primary" />
                                    <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">De timer start nu</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </GameLayout>
        );
    }

    const protectionRatio = (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50) / 100;
    const excessRatio = 1 - protectionRatio;
    const returnsList = scenario?.marketConditions?.investmentReturns ? Object.values(scenario.marketConditions.investmentReturns) : [];
    const averageTotalReturn = returnsList.length > 0 ? returnsList.reduce((a, b) => a + b, 0) / returnsList.length : 0;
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
                                                {formatPercent(value)}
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
                                                <span className="text-[10px] text-muted-foreground italic">
                                                    ({gameState.fundSettings?.risicoBeleid[COHORT_KEY_MAP[cohort]] || 'neutraal'})
                                                </span>
                                            </div>
                                            <p className={cn("text-2xl font-bold", value >= 0 ? "text-primary" : "text-destructive")}>
                                                {formatPercent(value)}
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
                                        {formatPercent(averageTotalReturn)}
                                    </span>
                                </div>
                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                    <div className={cn("h-full", averageTotalReturn >= 0 ? "bg-primary" : "bg-destructive")} style={{ width: '100%' }} />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5">
                                    <JargonBuster term={GLOSSARY.Beschermingsrendement.title} definition={GLOSSARY.Beschermingsrendement.definition}>
                                        <span className="text-primary">Bescherming: {gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50}%</span>
                                    </JargonBuster>
                                    <p className={cn("text-2xl font-bold", totalProtectionReturn >= 0 ? "text-primary" : "text-destructive")}>{formatPercent(totalProtectionReturn)}</p>
                                </div>
                                <div className="p-4 rounded-xl border-2 border-accent/20 bg-accent/5">
                                    <JargonBuster term={GLOSSARY.Overrendement.title} definition={GLOSSARY.Overrendement.definition}>
                                        <span className="text-accent-foreground">Overrendement: {100 - (gameState.fundSettings?.financieleOpzet.beschermingsRendementPercentage || 50)}%</span>
                                    </JargonBuster>
                                    <p className={cn("text-2xl font-bold", totalExcessReturn >= 0 ? "text-accent-foreground" : "text-destructive")}>{formatPercent(totalExcessReturn)}</p>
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
                                <p className="text-2xl font-bold text-primary">€{formatWholeNumber(scenario.financialMetrics.totalPensionAssets)}M</p>
                            </div>
                            <div className="space-y-3 pt-2 border-t">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">Verwacht Pensioen (Gem.)</span>
                                {Object.entries(scenario.financialMetrics.averageExpectedPensionPerCohort).map(([cohort, value]) => {
                                    const prevValue = previousRoundData?.financialMetrics.averageExpectedPensionPerCohort[cohort as keyof typeof scenario.financialMetrics.averageExpectedPensionPerCohort];
                                    const change = prevValue ? value - prevValue : null;
                                    
                                    return (
                                        <div key={cohort} className="flex justify-between items-center text-sm">
                                            <span className="text-muted-foreground">{cohort}</span>
                                            <div className="flex items-center gap-2">
                                                {change !== null && change !== 0 && (
                                                    <span className={cn("text-[10px] font-bold", change >= 0 ? "text-green-600" : "text-destructive")}>
                                                        {change >= 0 ? '+' : ''}{formatWholeNumber(change)}
                                                    </span>
                                                )}
                                                <span className="font-semibold">€{formatWholeNumber(value)}</span>
                                            </div>
                                        </div>
                                    );
                                })}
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
                                {isReviewMode ? "Dit is wat u in deze ronde heeft besloten." : "Welke strategische keuze maakt u voor deze maand?"}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pb-4">
                             {isReviewMode ? (
                                <div className="p-4 rounded-md border bg-muted/30">
                                    <p className="text-sm italic">{gameState.history.find(h => h.round === currentRound && h.type === 'decision')?.description || "Geen actie ondernomen."}</p>
                                </div>
                             ) : (
                                <div className="flex flex-col space-y-2">
                                    {gameState.scenarioMode === 'Predefined' ? (
                                        <div className="space-y-2">
                                            {shuffledOptions.map((option, index) => {
                                                const isSelected = !!currentPredefinedDecision[option.title];
                                                const selectedCohorts = currentPredefinedDecision[option.title] || [];

                                                return (
                                                    <div 
                                                        key={index} 
                                                        className={cn(
                                                            "flex flex-col rounded-md border-2 p-3 transition-all shadow-sm",
                                                            isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                                                        )}
                                                    >
                                                        <div className="flex items-start space-x-3">
                                                            <Checkbox
                                                                id={`option-${index}`}
                                                                onCheckedChange={(checked) => handleOptionToggle(option.title, !!checked)}
                                                                checked={isSelected}
                                                                className="h-4 w-4 mt-1"
                                                            />
                                                            <div className="flex flex-col gap-1 flex-1 min-w-0">
                                                                <Label htmlFor={`option-${index}`} className="font-bold text-sm cursor-pointer leading-tight text-foreground">{option.title}</Label>
                                                                <p className="text-[12px] text-muted-foreground leading-relaxed">{option.description}</p>
                                                            </div>
                                                        </div>
                                                        
                                                        {isSelected && (
                                                            <div className="mt-3 pt-3 border-t flex flex-col gap-2 animate-in slide-in-from-top-2 duration-200">
                                                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Richt deze strategie op:</span>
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
                                            value={typeof gameState.pendingMonthlyDecision === 'string' ? gameState.pendingMonthlyDecision : ""}
                                            onChange={(e) => handleTextareaChangeInternal(e.target.value)}
                                            placeholder="Beschrijf hier uw communicatie actie(s) en de doelgroepen..." 
                                            rows={4}
                                        />
                                    )}
                                </div>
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
                        <div className="w-full space-y-4">
                            {hasActiveRegulatory && (
                                <Alert 
                                    variant="destructive" 
                                    className="animate-pulse bg-destructive/10 border-destructive/20 text-destructive cursor-pointer hover:bg-destructive/20 transition-colors"
                                    onClick={() => setLocalHideRegulatory(false)}
                                >
                                    <ShieldAlert className="h-4 w-4" />
                                    <AlertTitle className="font-bold underline">Interventie Vereist</AlertTitle>
                                    <AlertDescription>
                                        U moet eerst de vraag van de toezichthouder beantwoorden. Klik hier om direct naar de vraag te gaan.
                                    </AlertDescription>
                                </Alert>
                            )}
                            <ConsensusControl 
                                onAllApproved={handleNextRound} 
                                disabled={ 
                                    hasActiveRegulatory ||
                                    (gameState.scenarioMode === 'Predefined' && Object.keys(currentPredefinedDecision).length === 0) || 
                                    (gameState.scenarioMode === 'AI' && !gameState.pendingMonthlyDecision) 
                                }
                                disabledReason={disabledReason}
                            />
                        </div>
                    )}
                </div>
            </div>
        </GameLayout>
    )
}
