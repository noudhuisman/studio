
"use client"

import { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { useGame } from "@/contexts/GameContext";
import { evaluateAnswerAction } from "@/app/actions";
import { FundSettings } from "@/lib/types";
import { GameContext } from "@/ai/flows/handle-regulatory-interaction";
import { MAX_STRIKES } from "@/lib/game-state";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader } from "../ui/loader";
import { useToast } from "@/hooks/use-toast";
import { ThumbsDown, ThumbsUp, ShieldAlert, ArrowLeft, Landmark, ArrowRight, ShieldCheck, Check, Info, Calculator, TrendingUp, History, Quote } from "lucide-react";
import predefinedAnswers from '@/lib/predefined-regulatory-answers.json';
import { Checkbox } from "../ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import ConsensusControl from "../ConsensusControl";
import { cn } from "@/lib/utils";

const COHORTS = ['Jongeren', 'Middengroep', 'Ouderen'];

function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

const formatPercent = (val: number) => 
    new Intl.NumberFormat('nl-NL', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(val * 100) + '%';

const formatWholeNumber = (val: number) => 
    new Intl.NumberFormat('nl-NL').format(val);

const formSchema = z.object({
  answer: z.any().refine(val => {
    if (typeof val === 'string') return val.length > 0;
    if (typeof val === 'object' && val !== null) return Object.keys(val).length > 0;
    return false;
  }, "Een antwoord is vereist."),
});

const answerMap: Record<string, string[]> = predefinedAnswers;

export default function RegulatoryScreen() {
  const { gameState, answerRegulatoryQuestion, closeRegulatoryModal, updatePendingDecision, addHistoryEvent, setLocalHideRegulatory, setViewingIntervention } = useGame();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const { toast } = useToast();
  const isUpdatingFromSync = useRef(false);
  const lastQuestionTextRef = useRef<string | null>(null);

  const isFixedMode = gameState.scenarioMode === 'Predefined';

  const viewingEvent = gameState.viewingInterventionIndex !== null ? gameState.history[gameState.viewingInterventionIndex] : null;
  const isReviewMode = !!viewingEvent;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [showIntro, gameState.lastRegulatoryEvaluation]);

  const currentScenario = useMemo(() => {
    if (isReviewMode) return null;
    return gameState.monthlyReports.find(r => r.round === gameState.round);
  }, [gameState.monthlyReports, gameState.round, isReviewMode]);

  const previousScenario = useMemo(() => {
    if (isReviewMode) return null;
    return gameState.monthlyReports.find(r => r.round === gameState.round - 1);
  }, [gameState.monthlyReports, gameState.round, isReviewMode]);

  const assetChangePercentage = useMemo(() => {
    if (!currentScenario || !previousScenario) return null;
    const current = currentScenario.financialMetrics.totalPensionAssets;
    const previous = previousScenario.financialMetrics.totalPensionAssets;
    if (previous === 0) return 0;
    return ((current - previous) / previous);
  }, [currentScenario, previousScenario]);

  const averageTotalReturn = useMemo(() => {
    if (!currentScenario) return 0;
    const returnsList = Object.values(currentScenario.marketConditions.investmentReturns);
    return returnsList.reduce((a, b) => a + b, 0) / returnsList.length;
  }, [currentScenario]);

  const initialFormValue = useMemo(() => {
    if (isReviewMode) return viewingEvent?.answer || "Geen antwoord beschikbaar.";
    const current = gameState.pendingDecision;
    if (current !== undefined && current !== null) {
        if (!isFixedMode && typeof current === 'object') return "";
        if (isFixedMode && typeof current !== 'object') return {};
        return current;
    }
    return isFixedMode ? {} : "";
  }, [gameState.pendingDecision, isFixedMode, isReviewMode, viewingEvent]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { 
        answer: initialFormValue 
    },
  });

  const question = isReviewMode 
    ? { body: viewingEvent?.regulator || 'AFM', question: viewingEvent?.question || viewingEvent?.title || 'Vraag' }
    : gameState.activeRegulatoryQuestion;

  const evaluation = isReviewMode 
    ? { isSatisfactory: viewingEvent?.isSatisfactory ?? viewingEvent?.description.includes('Voldoende'), evaluationResult: viewingEvent?.evaluationResult || viewingEvent?.description }
    : gameState.lastRegulatoryEvaluation;

  const isChairperson = gameState.user?.uid === gameState.chairpersonId;

  useEffect(() => {
    if (isEvaluating || isReviewMode) return;

    if (gameState.pendingDecision !== undefined && gameState.pendingDecision !== null) {
        let sanitizedValue = gameState.pendingDecision;
        if (!isFixedMode && typeof sanitizedValue === 'object') {
            sanitizedValue = "";
        } else if (isFixedMode && typeof sanitizedValue !== 'object') {
            sanitizedValue = {};
        }

        const currentVal = JSON.stringify(form.getValues('answer'));
        const remoteVal = JSON.stringify(sanitizedValue);
        if (remoteVal !== currentVal) {
            isUpdatingFromSync.current = true;
            form.setValue('answer', sanitizedValue, { shouldValidate: true });
            setTimeout(() => { isUpdatingFromSync.current = false; }, 50);
        }
    }
  }, [gameState.pendingDecision, form, isEvaluating, isFixedMode, isReviewMode]);

  useEffect(() => {
    if (isReviewMode) return;
    if (question && question.question !== lastQuestionTextRef.current) {
        const isActuallyNewQuestion = lastQuestionTextRef.current !== null;
        lastQuestionTextRef.current = question.question;
        
        if (isActuallyNewQuestion && !gameState.pendingDecision) {
            setShowIntro(true);
            const initialVal = isFixedMode ? {} : "";
            form.reset({ answer: initialVal });
        } else {
            setShowIntro(false);
        }
        
        const options = answerMap[question.question];
        if (options && Array.isArray(options)) {
            setShuffledOptions(shuffleArray(options));
        } else {
            setShuffledOptions([]);
        }
    }
  }, [question, form, isFixedMode, isReviewMode, gameState.pendingDecision]);

  const currentAnswerValue = form.watch('answer');

  const handleTextareaChange = (val: string) => {
    if (isReviewMode) return;
    form.setValue('answer', val, { shouldValidate: true });
    if (!isUpdatingFromSync.current && !isEvaluating) {
        updatePendingDecision(val);
    }
  };

  const handleOptionToggle = (option: string, checked: boolean) => {
    if (isUpdatingFromSync.current || isEvaluating || isReviewMode) return;
    const current = (typeof currentAnswerValue === 'object' && currentAnswerValue !== null ? currentAnswerValue : {}) as Record<string, string[]>;
    const next = { ...current };
    if (checked) {
        next[option] = [...COHORTS];
    } else {
        delete next[option];
    }
    form.setValue('answer', next, { shouldValidate: true });
    updatePendingDecision(next);
  };

  const handleCohortToggle = (option: string, cohort: string) => {
    if (isUpdatingFromSync.current || isEvaluating || isReviewMode) return;
    const current = (typeof currentAnswerValue === 'object' && currentAnswerValue !== null ? currentAnswerValue : {}) as Record<string, string[]>;
    const existing = current[option] || [];
    if (!Array.isArray(existing)) return;

    const nextCohorts = existing.includes(cohort)
        ? existing.filter(c => c !== cohort)
        : [...existing, cohort];
    
    const next = { ...current };
    if (nextCohorts.length === 0) {
        delete next[option];
    } else {
        next[option] = nextCohorts;
    }
    form.setValue('answer', next, { shouldValidate: true });
    updatePendingDecision(next);
  };

  function buildGameContext(): GameContext | null {
    if (!gameState.fundSettings) return null;
    const settings: FundSettings = gameState.fundSettings;
    const lastReport = gameState.monthlyReports[gameState.monthlyReports.length - 1];

    return {
      currentRound: gameState.round,
      fundName: gameState.fundName,
      financialStatus: {
        investmentPerformance: lastReport?.marketConditions.generalMarketDevelopments || 'Stabiel',
        assetAllocation: `J: ${settings.risicoBeleid.jongeren}, M: ${settings.risicoBeleid.middelbare}, O: ${settings.risicoBeleid.ouderen}`,
        reservesLevel: settings.financieleOpzet.schommelingen,
        liabilitiesCoverage: settings.financieleOpzet.pensioenAmbitie,
        riskhouding: settings.financieleOpzet.ambitieTekst
      },
      communicationStrategy: {
        channelPreference: settings.communicatieBeleid.kanaal,
        guidanceLevel: settings.communicatieBeleid.begeleiding,
        personalizationLevel: settings.communicatieBeleid.personalisatie,
        recentCommunicationThemes: gameState.history.filter(h => h.type === 'decision').map(h => h.title)
      },
      environmentalFactors: {
          populationChanges: `Deelnemers: ${lastReport?.fundPopulation.totalParticipantsChange || 0}`,
          marketDevelopments: lastReport?.marketConditions.generalMarketDevelopments || 'Geen specifieke ontwikkelingen',
          interestRate: `Verandering: ${lastReport?.marketConditions.interestRateChange || 0}`,
          participantBehavior: lastReport?.participantBehavior.generalSentiment || 'Neutraal',
          warOrCrisis: lastReport?.marketConditions.generalMarketDevelopments.toLowerCase().includes('crisis') || false,
      },
      playerDecisionsSummary: gameState.history.filter(h => h.type === 'decision').map(h => `${h.title}: ${h.description}`)
    }
  }

  async function handleConsensusReached() {
    if (!question || isReviewMode) return;

    const context = buildGameContext();
    if (!context) {
        toast({variant: "destructive", title: "Fout", description: "Spelgegevens ontbreken."})
        return;
    }

    setIsEvaluating(true);
    let answerText = "";
    if (isFixedMode && shuffledOptions.length > 0) {
        const val = (typeof currentAnswerValue === 'object' && currentAnswerValue !== null ? currentAnswerValue : {}) as Record<string, string[]>;
        answerText = Object.entries(val)
            .map(([opt, cohorts]) => `${opt} (${Array.isArray(cohorts) ? cohorts.join(', ') : ''})`)
            .join('; ');
    } else {
        answerText = (currentAnswerValue as string) || "";
    }
    
    const result = await evaluateAnswerAction(question.body, context, question.question, answerText);
    
    if (result.success && result.data) {
        addHistoryEvent({
            title: `Toezicht: Beantwoording ${question.body}`,
            description: `Beoordeling: ${result.data.isSatisfactory ? 'Voldoende' : 'Onvoldoende'}. ${result.data.evaluationResult}`,
            type: 'regulatory',
            regulator: question.body,
            score: result.data.isSatisfactory ? 0 : -10,
            question: question.question,
            answer: answerText,
            isSatisfactory: result.data.isSatisfactory,
            evaluationResult: result.data.evaluationResult
        });
        answerRegulatoryQuestion(result.data.isSatisfactory, result.data.evaluationResult);
        setIsEvaluating(false);
    } else {
        toast({variant: "destructive", title: "AI Fout", description: result.error || "Kon antwoord niet beoordelen."});
        setIsEvaluating(false);
    }
  }

  const handleClose = () => {
    if (isEvaluating) return;
    if (isReviewMode) {
        setViewingIntervention(null);
    } else {
        closeRegulatoryModal();
    }
  };

  if (evaluation && !isReviewMode) {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-xl text-center shadow-2xl border-2">
                <CardHeader className="items-center pb-2 pt-6 border-b bg-muted/10">
                     <div className={`p-3 rounded-full mb-3 ${evaluation.isSatisfactory ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                        {evaluation.isSatisfactory ? <ThumbsUp size={32} /> : <ThumbsDown size={32} />}
                    </div>
                    <CardTitle className="font-black text-xl tracking-tight">Oordeel van de Toezichthouder</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-left px-6 py-6">
                    <Alert variant={evaluation.isSatisfactory ? "default" : "destructive"} className="border-2 py-3">
                        <AlertTitle className="font-bold text-sm mb-1">{evaluation.isSatisfactory ? "Voldoende" : "Onvoldoende"}</AlertTitle>
                        <AlertDescription className="text-sm leading-relaxed">
                            {evaluation.evaluationResult}
                        </AlertDescription>
                    </Alert>
                    {!evaluation.isSatisfactory && (
                        <div className="p-2 bg-destructive/5 border border-destructive/20 rounded-md text-center">
                            <p className="text-[10px] text-destructive font-black uppercase tracking-widest">Aantal aanwijzingen: {gameState.regulatoryStrikes} / {MAX_STRIKES}</p>
                        </div>
                    )}
                    <div className="flex flex-col sm:flex-row justify-center gap-2 pt-2">
                        {!isChairperson && (
                            <Button variant="outline" size="lg" onClick={() => setLocalHideRegulatory(true)} className="h-12 text-sm">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Terug naar Scenario
                            </Button>
                        )}
                        <Button size="lg" onClick={handleClose} className="h-12 px-10 font-bold shadow-lg text-sm">Verder</Button>
                    </div>
                </CardContent>
             </Card>
        </div>
    )
  }

  if (question) {
    if (showIntro && !isReviewMode) {
        return (
            <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
                <Card className="w-full max-w-2xl border-destructive border-2 shadow-2xl overflow-hidden">
                    <CardHeader className="bg-destructive/5 text-center py-10 border-b">
                        <div className="flex justify-center mb-4">
                            <div className="p-4 rounded-full bg-destructive/10 animate-pulse text-destructive">
                                <Landmark className="h-12 w-12" />
                            </div>
                        </div>
                        <CardDescription className="text-destructive font-black uppercase tracking-[0.2em] mb-2 text-[10px]">Toezicht: Interventie</CardDescription>
                        <CardTitle className="text-3xl md:text-4xl font-black tracking-tighter">Vraag van de {question.body}</CardTitle>
                        
                        <div className="mt-8 px-6 py-4 bg-white/80 rounded-xl border-2 border-destructive/20 shadow-inner relative">
                            <Quote className="absolute -top-3 left-4 h-6 w-6 text-destructive/20" />
                            <p className="text-base md:text-lg font-bold text-foreground leading-relaxed italic">
                                "{question.question}"
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 text-center space-y-8">
                        <p className="text-muted-foreground text-lg leading-relaxed font-medium">
                            De toezichthouder heeft signalen ontvangen en stelt een officiële vraag. Uw antwoord is bepalend voor de reputatie van het fonds.
                        </p>
                        <div className="flex flex-col sm:flex-row justify-center gap-3">
                            <Button variant="ghost" size="lg" onClick={() => setLocalHideRegulatory(true)} className="h-14 px-6 text-sm">
                                Dashboard bekijken
                            </Button>
                            <Button size="lg" variant="destructive" onClick={() => setShowIntro(false)} className="px-10 h-14 text-lg font-black shadow-2xl hover:scale-[1.02] transition-transform">
                                Beantwoord Vraag <ArrowRight className="ml-2 h-5 w-5" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
         <div className="flex items-center justify-center min-h-svh bg-background p-2 md:p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-4xl flex flex-col h-[94vh] shadow-2xl border-2 border-primary/20 overflow-hidden">
                <CardHeader className="shrink-0 bg-primary/5 border-b py-2 md:py-2.5 px-4 md:px-8">
                    {isReviewMode && (
                        <Alert className="border-amber-500 bg-amber-50 text-amber-900 mb-1.5 py-1">
                            <History className="h-3 w-3 text-amber-600" />
                            <AlertTitle className="font-bold text-[9px]">Review Modus: Interventie</AlertTitle>
                        </Alert>
                    )}
                    <div className="flex justify-between items-start gap-4 mb-1.5">
                        <div className="flex items-start gap-2 md:gap-3">
                            <ShieldAlert className="h-5 w-5 md:h-8 md:w-8 text-primary mt-0.5 shrink-0" />
                            <div className="space-y-0.5">
                                <CardTitle className="text-xs md:text-base font-bold leading-tight">Vraag van Toezichthouder: {question.body}</CardTitle>
                                <CardDescription className="text-[11px] md:text-sm font-semibold text-foreground leading-snug">{question.question}</CardDescription>
                            </div>
                        </div>
                        {!isReviewMode && (
                            <Button variant="ghost" size="sm" onClick={() => setLocalHideRegulatory(true)} className="shrink-0 h-6 text-[9px]">
                                <ArrowLeft className="mr-1 h-3 w-3" /> Dashboard
                            </Button>
                        )}
                    </div>

                    {!isReviewMode && currentScenario && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-2 p-1.5 md:p-2 bg-white/60 rounded-lg border border-primary/10 shadow-sm">
                            <div className="space-y-0">
                                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Situatie</div>
                                <p className="text-[10px] leading-tight text-foreground/90 line-clamp-1 italic font-medium">"{currentScenario.eventDescription}"</p>
                            </div>
                            <div className="space-y-0">
                                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Sentiment</div>
                                <p className="text-[10px] leading-tight text-foreground/90 line-clamp-1">{currentScenario.participantBehavior.generalSentiment}</p>
                            </div>
                            <div className="space-y-0 border-l pl-2 border-primary/10">
                                <div className="flex items-center gap-1 text-[9px] font-bold text-primary uppercase tracking-wider"><Calculator className="h-2 w-2" /> Vermogen</div>
                                <div className="flex items-center gap-1">
                                    <p className="text-[11px] font-bold text-primary">€{formatWholeNumber(currentScenario.financialMetrics.totalPensionAssets)}M</p>
                                    {assetChangePercentage !== null && (
                                        <span className={cn("text-[8px] font-bold px-0.5 rounded bg-background/50", assetChangePercentage >= 0 ? "text-green-600" : "text-destructive")}>
                                            {assetChangePercentage >= 0 ? '↑' : '↓'}{formatPercent(Math.abs(assetChangePercentage))}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-0 border-l pl-2 border-primary/10">
                                <div className="flex items-center gap-1 text-[9px] font-bold text-accent-foreground uppercase tracking-wider"><TrendingUp className="h-2 w-2" /> Rendement</div>
                                <p className={cn("text-[11px] font-bold", averageTotalReturn >= 0 ? "text-green-600" : "text-destructive")}>
                                    {formatPercent(averageTotalReturn)}
                                </p>
                            </div>
                        </div>
                    )}
                </CardHeader>
                <Form {...form}>
                    <div className="flex flex-col flex-grow overflow-hidden">
                        <CardContent className="flex-grow overflow-y-auto pt-2 md:pt-3 pb-2 px-4 md:px-8">
                           {isEvaluating ? (
                               <div className="h-full flex flex-col items-center justify-center space-y-4">
                                   <Loader text="Beoordeling wordt opgesteld..." />
                               </div>
                           ) : (
                               <div className="space-y-4">
                                   <FormField
                                        control={form.control}
                                        name="answer"
                                        render={({ field }) => (
                                        <FormItem className="flex flex-col h-full">
                                            <FormLabel className="font-bold text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5 shrink-0">
                                                {isReviewMode ? "Gegeven Antwoord" : "Gezamenlijk Antwoord"}
                                            </FormLabel>
                                            <FormControl>
                                                <div className="w-full">
                                                    {isReviewMode ? (
                                                        <div className="p-3 rounded-lg border bg-muted/30 shadow-inner">
                                                            <p className="text-xs italic text-foreground leading-relaxed">"{viewingEvent?.answer || "Geen antwoord geregistreerd."}"</p>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col space-y-2">
                                                            {isFixedMode && shuffledOptions.length > 0 ? (
                                                            <div className="space-y-1.5 pb-2">
                                                                {shuffledOptions.map((option, index) => {
                                                                    const selectedValue = (typeof currentAnswerValue === 'object' && currentAnswerValue !== null ? currentAnswerValue : {}) as Record<string, string[]>;
                                                                    const isSelected = !!selectedValue[option];
                                                                    const selectedCohorts = selectedValue[option] || [];

                                                                    return (
                                                                        <div 
                                                                            key={index} 
                                                                            className={cn(
                                                                                "flex flex-col rounded-lg border-2 p-2.5 transition-all shadow-sm",
                                                                                isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                                                                            )}
                                                                        >
                                                                            <div className="flex items-start space-x-2.5">
                                                                                <Checkbox
                                                                                    id={`option-${index}`}
                                                                                    onCheckedChange={(checked) => handleOptionToggle(option, !!checked)}
                                                                                    checked={isSelected}
                                                                                    className="h-3.5 w-3.5 mt-0.5"
                                                                                />
                                                                                <Label htmlFor={`option-${index}`} className="font-medium text-[12px] md:text-[13px] cursor-pointer leading-snug flex-1">
                                                                                    {option}
                                                                                </Label>
                                                                            </div>
                                                                            
                                                                            {isSelected && (
                                                                                <div className="mt-2 pt-2 border-t border-primary/10 flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-200">
                                                                                    <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Doelgroep:</span>
                                                                                    <div className="flex flex-wrap gap-1">
                                                                                        {COHORTS.map(cohort => (
                                                                                            <Button
                                                                                                key={cohort}
                                                                                                type="button"
                                                                                                variant={selectedCohorts.includes(cohort) ? "default" : "outline"}
                                                                                                size="sm"
                                                                                                className="h-5 text-[9px] px-2 font-bold rounded-full"
                                                                                                onClick={() => handleCohortToggle(option, cohort)}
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
                                                                <div className="w-full">
                                                                    <Textarea
                                                                        placeholder="Formuleer hier uw officiële reactie aan de toezichthouder..."
                                                                        className="min-h-[200px] md:min-h-[300px] text-sm rounded-lg shadow-inner bg-muted/5 p-3"
                                                                        {...field}
                                                                        value={typeof field.value === 'string' ? field.value : ""}
                                                                        onChange={(e) => handleTextareaChange(e.target.value)}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />

                                    {isReviewMode && evaluation && (
                                        <div className="space-y-2 pt-3 border-t">
                                            <Label className="font-bold text-[9px] md:text-[10px] uppercase tracking-widest text-muted-foreground">Oordeel</Label>
                                            <Alert variant={evaluation.isSatisfactory ? "default" : "destructive"} className="border-2 py-2 rounded-lg shadow-md">
                                                <div className="flex items-center gap-2 mb-0.5">
                                                    {evaluation.isSatisfactory ? <ThumbsUp size={14} className="text-primary" /> : <ThumbsDown size={14} className="text-destructive" />}
                                                    <AlertTitle className="font-bold text-xs mb-0">{evaluation.isSatisfactory ? "Voldoende" : "Onvoldoende"}</AlertTitle>
                                                </div>
                                                <AlertDescription className="mt-0.5 text-[11px] md:text-xs leading-relaxed">
                                                    {evaluation.evaluationResult}
                                                </AlertDescription>
                                            </Alert>
                                        </div>
                                    )}
                               </div>
                           )}
                        </CardContent>
                        
                        <div className="px-4 md:px-8 py-2 md:py-3 border-t bg-muted/5 shrink-0">
                            {isReviewMode ? (
                                <Button onClick={handleClose} className="w-full h-9 text-xs bg-amber-600 hover:bg-amber-700 font-bold rounded-lg shadow-lg">
                                    <History className="mr-2 h-3.5 w-3.5" /> Terug naar Actieve Ronde
                                </Button>
                            ) : (
                                !isEvaluating && (
                                    <ConsensusControl 
                                        onAllApproved={handleConsensusReached} 
                                        disabled={isEvaluating || (isFixedMode ? Object.keys(currentAnswerValue || {}).length === 0 : !currentAnswerValue)} 
                                    />
                                )
                            )}
                        </div>
                    </div>
                </Form>
             </Card>
        </div>
    )
  }

  return null;
}
