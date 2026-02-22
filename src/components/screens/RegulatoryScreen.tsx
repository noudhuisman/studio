"use client"

import { useState, useEffect } from "react";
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


const formSchema = z.object({
  answer: z.string().min(1, "Een antwoord is vereist."),
});

// Type assertion for the imported JSON
const answerMap: Record<string, string[]> = predefinedAnswers;

export default function RegulatoryScreen() {
  const { gameState, answerRegulatoryQuestion, closeRegulatoryModal } = useGame();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const { toast } = useToast();
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const formId = "regulatory-answer-form";

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { answer: "" },
  });

  const question = gameState.activeRegulatoryQuestion;
  const evaluation = gameState.lastRegulatoryEvaluation;

  const predefinedAnswerOptions = question ? answerMap[question.question] : undefined;

  const handleCheckboxChange = (option: string, checked: boolean) => {
    const newSelectedAnswers = checked
        ? [...selectedAnswers, option]
        : selectedAnswers.filter(item => item !== option);
    setSelectedAnswers(newSelectedAnswers);
    form.setValue('answer', newSelectedAnswers.join('; '));
    form.trigger('answer'); // Manually trigger validation
  }

  const resetLocalState = () => {
    setSelectedAnswers([]);
    form.reset();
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


  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!question) return;

    const context = buildGameContext();
    if (!context) {
        toast({variant: "destructive", title: "Fout", description: "Spelgegevens ontbreken."})
        return;
    }

    setIsEvaluating(true);
    const result = await evaluateAnswerAction(question.body, context, question.question, values.answer);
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
        <div className="flex items-center justify-center min-h-screen bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-2xl text-center">
                <CardHeader className="items-center">
                     <div className={`p-4 rounded-full mb-4 ${evaluation.isSatisfactory ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                        {evaluation.isSatisfactory ? <ThumbsUp size={48} /> : <ThumbsDown size={48} />}
                    </div>
                    <CardTitle className="font-semibold text-2xl">Beoordeling van de Toezichthouder</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <Alert variant={evaluation.isSatisfactory ? "default" : "destructive"} className="border-2 text-left">
                        <AlertTitle>{evaluation.isSatisfactory ? "Antwoord is Voldoende" : "Antwoord is Onvoldoende"}</AlertTitle>
                        <AlertDescription>
                            {evaluation.evaluationResult}
                        </AlertDescription>
                    </Alert>
                    {!evaluation.isSatisfactory && <p className="text-sm text-destructive font-semibold">U heeft nu {gameState.regulatoryStrikes} van de {MAX_STRIKES} aanwijzingen.</p>}
                    <Button onClick={handleClose}>Terug naar het spel</Button>
                </CardContent>
             </Card>
        </div>
    )
  }

  if (question) {
    return (
         <div className="flex items-center justify-center min-h-screen bg-background p-4 animate-in fade-in zoom-in-95 duration-500">
             <Card className="w-full max-w-3xl flex flex-col max-h-[90vh]">
                <CardHeader className="shrink-0">
                    <div className="flex items-start gap-4">
                        <ShieldAlert className="h-12 w-12 text-primary mt-1" />
                        <div>
                            <CardTitle className="text-xl font-bold">Vraag van Toezichthouder: {question.body}</CardTitle>
                            <CardDescription className="text-base pt-2">{question.question}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <Form {...form}>
                    <form id={formId} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-grow min-h-0">
                        <CardContent className="flex-grow overflow-y-auto pt-6">
                           <FormField
                                control={form.control}
                                name="answer"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-semibold">Uw Antwoord als Bestuur</FormLabel>
                                    <FormControl>
                                        {gameState.scenarioMode === 'Predefined' && predefinedAnswerOptions ? (
                                        <div className="space-y-3">
                                            {predefinedAnswerOptions.map((option, index) => (
                                                <FormItem key={index} className="flex items-start space-x-3 rounded-md border p-3 hover:bg-accent/50 transition-colors">
                                                    <FormControl>
                                                        <Checkbox
                                                            id={`option-${index}`}
                                                            onCheckedChange={(checked) => handleCheckboxChange(option, !!checked)}
                                                            checked={selectedAnswers.includes(option)}
                                                        />
                                                    </FormControl>
                                                    <FormLabel htmlFor={`option-${index}`} className="font-normal text-sm cursor-pointer">{option}</FormLabel>
                                                </FormItem>
                                            ))}
                                        </div>
                                        ) : (
                                            <Textarea
                                                placeholder="Formuleer hier uw officiële reactie aan de toezichthouder..."
                                                rows={6}
                                                {...field}
                                            />
                                        )}
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </CardContent>
                        <div className="p-6 border-t shrink-0">
                            <div className="flex justify-end">
                                 <Button type="submit" disabled={isEvaluating || !form.formState.isValid}>
                                    {isEvaluating && <Loader className="mr-2 h-4 w-4" />}
                                    Verstuur Antwoord
                                </Button>
                            </div>
                        </div>
                    </form>
                </Form>
             </Card>
        </div>
    )
  }

  return null;
}
