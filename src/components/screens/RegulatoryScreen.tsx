
"use client"

import { useState, useEffect, useRef } from "react";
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
import { ThumbsDown, ThumbsUp, ShieldAlert } from "lucide-react";
import predefinedAnswers from '@/lib/predefined-regulatory-answers.json';
import { Checkbox } from "../ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import ConsensusControl from "../ConsensusControl";


const formSchema = z.object({
  answer: z.string().min(1, "Een antwoord is vereist."),
});

const answerMap: Record<string, string[]> = predefinedAnswers;

export default function RegulatoryScreen() {
  const { gameState, answerRegulatoryQuestion, closeRegulatoryModal, updatePendingDecision } = useGame();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const { toast } = useToast();
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const isResettingLocal = useRef(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { answer: "" },
  });

  const question = gameState.activeRegulatoryQuestion;
  const evaluation = gameState.lastRegulatoryEvaluation;

  const predefinedAnswerOptions = question ? answerMap[question.question] : undefined;

  // Sync with team
  useEffect(() => {
    const subscription = form.watch((value) => {
        if (!isResettingLocal.current && value.answer !== gameState.pendingDecision) {
            updatePendingDecision(value.answer);
        }
    });
    return () => subscription.unsubscribe();
  }, [form.watch, updatePendingDecision, gameState.pendingDecision]);

  useEffect(() => {
    if (gameState.pendingDecision && typeof gameState.pendingDecision === 'string') {
        if (gameState.pendingDecision !== form.getValues('answer')) {
            isResettingLocal.current = true;
            form.setValue('answer', gameState.pendingDecision);
            if (predefinedAnswerOptions) {
                setSelectedAnswers(gameState.pendingDecision.split('; '));
            }
            setTimeout(() => { isResettingLocal.current = false; }, 50);
        }
    }
  }, [gameState.pendingDecision, form, predefinedAnswerOptions]);

  const handleCheckboxChange = (option: string, checked: boolean) => {
    const newSelectedAnswers = checked
        ? [...selectedAnswers, option]
        : selectedAnswers.filter(item => item !== option);
    setSelectedAnswers(newSelectedAnswers);
    form.setValue('answer', newSelectedAnswers.join('; '));
    form.trigger('answer');
  }

  const resetLocalState = () => {
    setSelectedAnswers([]);
    form.reset({ answer: "" });
  }

  useEffect(() => {
    if (question) {
        resetLocalState();
    }
  }, [question]);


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
    const result = await evaluateAnswerAction(question.body, context, question.question, form.getValues('answer'));
    setIsEvaluating(false);

    if (result.success && result.data) {
        answerRegulatoryQuestion(result.data.isSatisfactory, result.data.evaluationResult);
    } else {
        toast({variant: "destructive", title: "AI Fout", description: result.error});
    }
    resetLocalState();
  }

  const handleClose = () => {
    if (isEvaluating) return;
    closeRegulatoryModal();
    resetLocalState();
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
                            <p className="text-sm text-destructive font-bold">U heeft nu {gameState.regulatoryStrikes} van de {3} aanwijzingen.</p>
                        </div>
                    )}
                    <div className="flex justify-center pt-4">
                        <Button size="lg" onClick={handleClose}>Terug naar het spel</Button>
                    </div>
                </CardContent>
             </Card>
        </div>
    )
  }

  if (question) {
    return (
         <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-3xl flex flex-col max-h-[90vh] shadow-2xl border-2 border-primary/20">
                <CardHeader className="shrink-0 bg-primary/5 border-b">
                    <div className="flex items-start gap-4">
                        <ShieldAlert className="h-12 w-12 text-primary mt-1" />
                        <div>
                            <CardTitle className="text-xl font-bold">Vraag van Toezichthouder: {question.body}</CardTitle>
                            <CardDescription className="text-base pt-2 font-medium text-foreground">{question.question}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <Form {...form}>
                    <form className="flex flex-col flex-grow min-h-0">
                        <CardContent className="flex-grow overflow-y-auto pt-6 pb-0">
                           <FormField
                                control={form.control}
                                name="answer"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-bold text-base">Uw Gezamenlijke Antwoord</FormLabel>
                                    <FormControl>
                                        {gameState.scenarioMode === 'Predefined' && predefinedAnswerOptions ? (
                                        <div className="space-y-3">
                                            {predefinedAnswerOptions.map((option, index) => (
                                                <FormItem key={index} className="flex items-start space-x-3 rounded-md border p-4 hover:bg-accent/50 transition-colors cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                                                    <FormControl>
                                                        <Checkbox
                                                            id={`option-${index}`}
                                                            onCheckedChange={(checked) => handleCheckboxChange(option, !!checked)}
                                                            checked={selectedAnswers.includes(option)}
                                                        />
                                                    </FormControl>
                                                    <FormLabel htmlFor={`option-${index}`} className="font-normal text-sm cursor-pointer leading-relaxed">{option}</FormLabel>
                                                </FormItem>
                                            ))}
                                        </div>
                                        ) : (
                                            <Textarea
                                                placeholder="Formuleer hier uw officiële reactie aan de toezichthouder..."
                                                className="min-h-[200px] text-base"
                                                {...field}
                                            />
                                        )}
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </CardContent>
                        <div className="p-6 border-t bg-muted/10 shrink-0 mt-6">
                            <ConsensusControl 
                                onAllApproved={handleConsensusReached} 
                                disabled={isEvaluating || !form.formState.isValid} 
                            />
                        </div>
                    </form>
                </Form>
             </Card>
        </div>
    )
  }

  return null;
}
