"use server";

import { generateInitialFundSetupReport } from '@/ai/flows/generate-initial-fund-setup-report';
import { generateMonthlyScenario, type GenerateMonthlyScenarioInput } from '@/ai/flows/generate-monthly-scenario';
import { handleRegulatoryInteraction, type HandleRegulatoryInteractionInput, type GameContext } from '@/ai/flows/handle-regulatory-interaction';

export async function getInitialReportAction() {
  try {
    const report = await generateInitialFundSetupReport({});
    return { success: true, data: report };
  } catch (error) {
    console.error("Error generating initial report:", error);
    return { success: false, error: "Kon het initiële rapport niet genereren." };
  }
}

export async function getMonthlyScenarioAction(input: GenerateMonthlyScenarioInput) {
    try {
        const scenario = await generateMonthlyScenario(input);
        return { success: true, data: scenario };
    } catch (error) {
        console.error("Error generating monthly scenario:", error);
        return { success: false, error: "Kon het maandelijkse scenario niet genereren." };
    }
}

export async function evaluateAnswerAction(
    regulatoryBody: 'DNB' | 'AFM',
    gameContext: GameContext,
    question: string,
    playerAnswer: string
) {
    try {
        const input: HandleRegulatoryInteractionInput = {
            interactionType: 'evaluateAnswer',
            regulatoryBody,
            gameContext,
            question,
            playerAnswer,
        };
        const result = await handleRegulatoryInteraction(input);
        
        if (result.interactionType === 'evaluateAnswer') {
            return { success: true, data: { isSatisfactory: result.isSatisfactory, evaluationResult: result.evaluationResult } };
        }
        throw new Error("Unexpected response from AI flow");

    } catch (error) {
        console.error("Error evaluating answer:", error);
        return { success: false, error: "Kon het antwoord niet beoordelen." };
    }
}
