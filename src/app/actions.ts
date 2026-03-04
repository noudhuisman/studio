
"use server";

import { generateInitialFundSetupReport } from '@/ai/flows/generate-initial-fund-setup-report';
import { generateMonthlyScenario, type GenerateMonthlyScenarioInput } from '@/ai/flows/generate-monthly-scenario';
import { handleRegulatoryInteraction, type HandleRegulatoryInteractionInput, type GameContext } from '@/ai/flows/handle-regulatory-interaction';
import { ScenarioMode } from '@/lib/types';
import { getRandomRiskReport } from '@/lib/risk-reports';

export async function getInitialReportAction(mode: ScenarioMode) {
  try {
    if (mode === 'Predefined') {
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
        const report = getRandomRiskReport();
        return { success: true, data: report };
    }
    const report = await generateInitialFundSetupReport({});
    return { success: true, data: report };
  } catch (error) {
    console.error("Error generating initial report:", error);
    if (mode === 'AI') {
      return { success: false, error: "De AI kon het rapport niet genereren. Controleer de AI-configuratie of probeer het later opnieuw." };
    }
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
            regulatoryBody,
            gameContext,
            question,
            playerAnswer,
        };
        const result = await handleRegulatoryInteraction(input);
        
        return { success: true, data: result };

    } catch (error) {
        console.error("Error evaluating answer:", error);
        return { success: false, error: "Kon het antwoord niet beoordelen." };
    }
}

/**
 * Notifies all team members that a new round has started.
 */
export async function notifyTeamOfNewRoundAction(emails: string[], roundNumber: number) {
    console.log(`[MOCK EMAIL] Versturen naar: ${emails.join(', ')}`);
    console.log(`[MOCK EMAIL] Onderwerp: Ronde ${roundNumber} is gestart in Pensioenfonds Sim!`);
    console.log(`[MOCK EMAIL] Inhoud: Beste bestuurder, een nieuwe maand is aangebroken. De timer van 5 minuten loopt nu. Log direct in om mee te beslissen.`);
    
    // In een productie-omgeving zou hier Resend of SendGrid worden aangeroepen.
    return { success: true };
}
