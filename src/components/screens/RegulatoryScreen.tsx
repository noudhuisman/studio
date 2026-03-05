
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
import { ThumbsDown, ThumbsUp, ShieldAlert, ArrowLeft, Landmark, ArrowRight, ShieldCheck } from "lucide-react";
import predefinedAnswers from '@/lib/predefined-regulatory-answers.json';
import { Checkbox } from "../ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import ConsensusControl from "../ConsensusControl";

const formSchema = z.object({
  answer: z.string().min(1, "Een antwoord is vereist."),
});

const answerMap: Record<string, string[]> = predefinedAnswers;

export default function RegulatoryScreen() {
  const { gameState, answerRegulatoryQuestion, closeRegulatoryModal, updatePendingDecision, addHistoryEvent, setLocalHideRegulatory } = useGame();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const { toast } = useToast();
  const isUpdatingFromSync = useRef(false);
  const lastQuestionRef = useRef<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { 
        answer: typeof gameState.pendingDecision === 'string' ? gameState.pendingDecision : "" 
    },
  });

  const question = gameState.activeRegulatoryQuestion;
  const evaluation = gameState.lastRegulatoryEvaluation;
  const predefinedAnswerOptions = question ? answerMap[question.question] : undefined;
  const isChairperson = gameState.user?.uid === gameState.chairpersonId;

  // Sync shared state FROM server to local form
  useEffect(() => {
    if (isEvaluating) return;

    if (gameState.pendingDecision !== undefined && gameState.pendingDecision !== null) {
        const currentVal = form.getValues('answer');
        if (typeof gameState.pendingDecision === 'string' && gameState.pendingDecision !== currentVal) {
            isUpdatingFromSync.current = true;
            form.setValue('answer', gameState.pendingDecision, { shouldValidate: true });
            setTimeout(() => { isUpdatingFromSync.current = false; }, 50);
        }
    } else if (gameState.pendingDecision === null && form.getValues('answer') !== "") {
        form.setValue('answer', "", { shouldValidate: true });
    }
  }, [gameState.pendingDecision, form, isEvaluating]);

  // Reset form and intro when question changes
  useEffect(() => {
    if (question && question.question !== lastQuestionRef.current) {
        lastQuestionRef.current = question.question;
        setShowIntro(true); // Show splash for new question
        const initialVal = typeof gameState.pendingDecision === 'string' ? gameState.pendingDecision : "";
        form.reset({ answer: initialVal });
    }
  }, [question, form, gameState.pendingDecision]);

  const currentAnswerValue = form.watch('answer');
  const selectedAnswers = useMemo(() => {
    if (typeof currentAnswerValue === 'string' && currentAnswerValue) {
        return currentAnswerValue.split('; ');
    }
    return [];
  }, [currentAnswerValue]);

  const handleTextareaChange = (val: string) => {
    form.setValue('answer', val, { shouldValidate: true });
    if (!isUpdatingFromSync.current && !isEvaluating) {
        updatePendingDecision(val);
    }
  };

  const handleCheckboxChange = (option: string, checked: boolean) => {
    if (isUpdatingFromSync.current || isEvaluating) return;

    const currentSelection = (typeof currentAnswerValue === 'string' && currentAnswerValue) ? currentAnswerValue.split('; ') : [];
    
    const newSelection = checked
        ? [...currentSelection, option]
        : currentSelection.filter(item => item !== option);
    
    const answerString = newSelection.join('; ');
    
    form.setValue('answer', answerString, { shouldValidate: true });
    updatePendingDecision(answerString);
  }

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
        liabilitiesCoverage: settings.financieleOpzet.pensioenDoelstelling,
        riskhouding: `Een ${settings.financieleOpzet.pensioenDoelstelling} doelstelling.`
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
    if (!question) return;

    const context = buildGameContext();
    if (!context) {
        toast({variant: "destructive", title: "Fout", description: "Spelgegevens ontbreken."})
        return;
    }

    setIsEvaluating(true);
    const answerText = form.getValues('answer');
    
    const result = await evaluateAnswerAction(question.body, context, question.question, answerText);
    
    if (result.success && result.data) {
        addHistoryEvent({
            title: `Toezicht: Beantwoording ${question.body}`,
            description: `Beoordeling: ${result.data.isSatisfactory ? 'Voldoende' : 'Onvoldoende'}. ${result.data.evaluationResult}`,
            type: 'regulatory',
            regulator: question.body,
            score: result.data.isSatisfactory ? 0 : -25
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
    closeRegulatoryModal();
  };

  if (evaluation) {
    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-2xl text-center shadow-2xl">
                <CardHeader className="items-center">
                     <div className={`p-4 rounded-full mb-4 ${evaluation.isSatisfactory ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                        {evaluation.isSatisfactory ? <ThumbsUp size={48} /> : <ThumbsDown size={48} />}
                    </div>
                    <CardTitle className="font-semibold text-2xl">Beoordeling van de Toezichthouder</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 text-left">
                    <Alert variant={evaluation.isSatisfactory ? "default" : "destructive"} className="border-2">
                        <AlertTitle className="font-bold">{evaluation.isSatisfactory ? "Antwoord is Voldoende" : "Antwoord is Onvoldoende"}</AlertTitle>
                        <AlertDescription className="mt-2 text-base leading-relaxed">
                            {evaluation.evaluationResult}
                        </AlertDescription>
                    </Alert>
                    {!evaluation.isSatisfactory && (
                        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                            <p className="text-sm text-destructive font-bold">U heeft nu {gameState.regulatoryStrikes} van de {MAX_STRIKES} aanwijzingen.</p>
                        </div>
                    )}
                    <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4">
                        {!isChairperson && (
                            <Button variant="outline" onClick={() => setLocalHideRegulatory(true)}>
                                <ArrowLeft className="mr-2 h-4 w-4" /> Terug naar Scenario
                            </Button>
                        )}
                        <Button size="lg" onClick={handleClose}>Terug naar het spel</Button>
                    </div>
                </CardContent>
             </Card>
        </div>
    )
  }

  if (question) {
    if (showIntro) {
        return (
            <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
                <Card className="w-full max-w-3xl border-destructive border-2 shadow-2xl overflow-hidden">
                    <CardHeader className="bg-destructive/5 text-center py-12">
                        <div className="flex justify-center mb-6">
                            <div className="p-6 rounded-full bg-destructive/10 animate-pulse">
                                <Landmark className="h-16 w-16 text-destructive" />
                            </div>
                        </div>
                        <CardDescription className="text-destructive font-bold uppercase tracking-[0.2em] mb-2">Toezicht: Interventie</CardDescription>
                        <CardTitle className="text-4xl font-bold">Vraag van de {question.body}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-10 text-center space-y-8">
                        <p className="text-muted-foreground text-lg leading-relaxed">
                            De toezichthouder heeft signalen ontvangen en stelt een officiële vraag aan het bestuur van <strong>{gameState.fundName}</strong>. 
                            Uw antwoord is bepalend voor uw reputatie en de stabiliteit van het fonds.
                        </p>
                        <div className="flex flex-col sm:flex-row justify-center gap-4">
                            {!isChairperson && (
                                <Button variant="ghost" onClick={() => setLocalHideRegulatory(true)}>
                                    Even wachten
                                </Button>
                            )}
                            <Button size="lg" variant="destructive" onClick={() => setShowIntro(false)} className="px-12 h-16 text-xl font-bold">
                                Bekijk Vraag en Beantwoord <ArrowRight className="ml-2 h-6 w-6" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
         <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-4xl flex flex-col h-[85vh] shadow-2xl border-2 border-primary/20">
                <CardHeader className="shrink-0 bg-primary/5 border-b py-4">
                    <div className="flex justify-between items-start gap-4">
                        <div className="flex items-start gap-4">
                            <ShieldAlert className="h-10 w-10 text-primary mt-1 shrink-0" />
                            <div>
                                <CardTitle className="text-lg font-bold">Vraag van Toezichthouder: {question.body}</CardTitle>
                                <CardDescription className="text-sm pt-1 font-medium text-foreground leading-snug">{question.question}</CardDescription>
                            </div>
                        </div>
                        {!isChairperson && (
                            <Button variant="ghost" size="sm" onClick={() => setLocalHideRegulatory(true)} className="shrink-0">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Terug naar Scenario
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <Form {...form}>
                    <form className="flex flex-col flex-grow overflow-hidden">
                        <CardContent className="flex-grow overflow-y-auto pt-4 pb-2">
                           {isEvaluating ? (
                               <div className="h-full flex flex-col items-center justify-center space-y-4">
                                   <Loader text="Het antwoord wordt beoordeeld door de toezichthouder..." />
                               </div>
                           ) : (
                               <FormField
                                    control={form.control}
                                    name="answer"
                                    render={({ field }) => (
                                    <FormItem className="h-full flex flex-col">
                                        <FormLabel className="font-bold text-sm mb-2 shrink-0">Uw Gezamenlijke Antwoord</FormLabel>
                                        <FormControl className="flex-grow">
                                            {gameState.scenarioMode === 'Predefined' && predefinedAnswerOptions ? (
                                            <div className="space-y-2 overflow-y-auto">
                                                {predefinedAnswerOptions.map((option, index) => (
                                                    <FormItem key={index} className="flex items-start space-x-3 space-y-0 rounded-md border p-3 hover:bg-accent/50 transition-colors cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                                                        <FormControl>
                                                            <Checkbox
                                                                id={`option-${index}`}
                                                                onCheckedChange={(checked) => handleCheckboxChange(option, !!checked)}
                                                                checked={selectedAnswers.includes(option)}
                                                            />
                                                        </FormControl>
                                                        <FormLabel htmlFor={`option-${index}`} className="font-normal text-xs cursor-pointer leading-relaxed">{option}</FormLabel>
                                                    </FormItem>
                                                ))}
                                            </div>
                                            ) : (
                                                <Textarea
                                                    placeholder="Formuleer hier uw officiële reactie aan de toezichthouder..."
                                                    className="flex-grow min-h-[300px] text-sm resize-none"
                                                    {...field}
                                                    onChange={(e) => handleTextareaChange(e.target.value)}
                                                />
                                            )}
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                           )}
                        </CardContent>
                        {!isEvaluating && (
                            <div className="px-6 py-4 border-t bg-muted/5 shrink-0">
                                <ConsensusControl 
                                    onAllApproved={handleConsensusReached} 
                                    disabled={isEvaluating || !form.formState.isValid} 
                                />
                            </div>
                        )}
                    </form>
                </Form>
             </Card>
        </div>
    )
  }

  return null;
}
