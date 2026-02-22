"use client"

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { useGame } from "@/contexts/GameContext";
import { evaluateAnswerAction } from "@/app/actions";
import { FundSettings } from "@/lib/types";
import { GameContext } from "@/ai/flows/handle-regulatory-interaction";
import { MAX_STRIKES } from "@/lib/game-state";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader } from "./ui/loader";
import { useToast } from "@/hooks/use-toast";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import predefinedAnswers from '@/lib/predefined-regulatory-answers.json';
import { Checkbox } from "./ui/checkbox";


const formSchema = z.object({
  answer: z.string().min(1, "Een antwoord is vereist."),
});

// Type assertion for the imported JSON
const answerMap: Record<string, string[]> = predefinedAnswers;

export function RegulatoryModal() {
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

  const isOpen = !!question || !!evaluation;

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
    if (isOpen) {
        resetLocalState();
    }
  }, [isOpen, question]);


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

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        {question && (
          <>
            <DialogHeader className="flex-shrink-0">
              <DialogTitle className="font-semibold text-xl">Vraag van Toezichthouder: {question.body}</DialogTitle>
              <DialogDescription className="text-base pt-2">{question.question}</DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto min-h-0 py-4 -mx-6 px-6">
              <Form {...form}>
                <form id={formId} onSubmit={form.handleSubmit(onSubmit)} className="space-y-2">
                  <FormField
                    control={form.control}
                    name="answer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Uw Antwoord als Bestuur</FormLabel>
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
                                          <FormLabel htmlFor={`option-${index}`} className="font-normal text-sm">{option}</FormLabel>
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
                </form>
              </Form>
            </div>
            
            <DialogFooter className="flex-shrink-0 pt-4 border-t">
              <Button type="submit" form={formId} disabled={isEvaluating || !form.formState.isValid}>
                {isEvaluating && <Loader className="mr-2 h-4 w-4" />}
                Verstuur Antwoord
              </Button>
            </DialogFooter>
          </>
        )}
        {evaluation && (
            <div className="space-y-4">
                <DialogHeader>
                    <DialogTitle className="font-semibold text-xl">Beoordeling van de Toezichthouder</DialogTitle>
                </DialogHeader>
                <Alert variant={evaluation.isSatisfactory ? "default" : "destructive"} className="border-2">
                    {evaluation.isSatisfactory ? <ThumbsUp className="h-4 w-4"/> : <ThumbsDown className="h-4 w-4"/>}
                    <AlertTitle>{evaluation.isSatisfactory ? "Antwoord is Voldoende" : "Antwoord is Onvoldoende"}</AlertTitle>
                    <AlertDescription>
                        {evaluation.evaluationResult}
                    </AlertDescription>
                </Alert>
                {!evaluation.isSatisfactory && <p className="text-sm text-destructive font-semibold">U heeft nu {gameState.regulatoryStrikes} van de {MAX_STRIKES} aanwijzingen.</p>}
                 <DialogFooter>
                    <Button onClick={handleClose}>Sluiten</Button>
                </DialogFooter>
            </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
