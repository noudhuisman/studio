'use server';
/**
 * @fileOverview A Genkit flow that simulates regulatory interaction by generating questions from DNB or AFM
 * and evaluating player answers.
 *
 * - handleRegulatoryInteraction - A function that handles the regulatory interaction process.
 * - HandleRegulatoryInteractionInput - The input type for the handleRegulatoryInteraction function.
 * - HandleRegulatoryInteractionOutput - The return type for the handleRegulatoryInteraction function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Enums for regulatory body and interaction type
const RegulatoryBodySchema = z.enum(['DNB', 'AFM']).describe('The regulatory body posing the question or evaluating the answer.');
const InteractionTypeSchema = z.enum(['generateQuestion', 'evaluateAnswer']).describe('The type of regulatory interaction requested.');

// Schema for game context, providing necessary information for the AI
const GameContextSchema = z.object({
  currentRound: z.number().describe('The current game round (month).'),
  fundName: z.string().describe('The name of the pension fund.'),
  financialStatus: z.object({
    investmentPerformance: z.string().describe('Summary of the fund\'s investment performance (e.g., "low returns", "stable growth").'),
    assetAllocation: z.string().describe('Current asset allocation (e.g., "60% equities, 40% bonds").'),
    reservesLevel: z.string().describe('Current level of financial reserves (e.g., "sufficient", "critical").'),
    liabilitiesCoverage: z.string().describe('Status of liabilities coverage (e.g., "fully covered", "underfunded").'),
    riskhouding: z.string().describe('Summary of the fund\'s risk appetite and investment policy.'),
  }).describe('The financial status of the pension fund.'),
  communicationStrategy: z.object({
    channelPreference: z.string().describe('Preferred communication channels (e.g., "digital-first", "mixed").'),
    guidanceLevel: z.string().describe('Level of guidance provided to participants/employers (e.g., "high-touch", "minimal").'),
    personalizationLevel: z.string().describe('Level of communication personalization (e.g., "highly personalized", "standardized").'),
    recentCommunicationThemes: z.array(z.string()).describe('List of recent communication themes or topics.'),
  }).describe('The communication strategy of the pension fund.'),
  environmentalFactors: z.object({
    populationChanges: z.string().describe('Changes in fund participant population (e.g., "increase in younger participants", "aging workforce").'),
    marketDevelopments: z.string().describe('Summary of current market developments (e.g., "economic slowdown", "tech boom").'),
    interestRate: z.string().describe('Current interest rate environment (e.g., "rising", "stable low").'),
    participantBehavior: z.string().describe('Summary of recent participant behavior or sentiment (e.g., "increased queries", "green investing sentiment").'),
    warOrCrisis: z.boolean().describe('Indicates if there is an ongoing war or crisis.'),
  }).describe('Current external environmental factors affecting the fund.'),
  playerDecisionsSummary: z.array(z.string()).describe('A summary of key player decisions made so far, relevant to regulatory scrutiny.'),
});
export type GameContext = z.infer<typeof GameContextSchema>;


const HandleRegulatoryInteractionInputSchema = z.object({
  interactionType: InteractionTypeSchema,
  regulatoryBody: RegulatoryBodySchema,
  gameContext: GameContextSchema,
  question: z.string().optional().describe('The question asked by the regulator, required when evaluating an answer.'),
  playerAnswer: z.string().optional().describe('The player\'s answer to the regulatory question, required when evaluating an answer.'),
});
export type HandleRegulatoryInteractionInput = z.infer<typeof HandleRegulatoryInteractionInputSchema>;

const GenerateQuestionOutputSchema = z.object({
  questionText: z.string().describe('The generated question text from the regulatory body.'),
  regulatoryBody: RegulatoryBodySchema,
});
export type GenerateQuestionOutput = z.infer<typeof GenerateQuestionOutputSchema>;

const EvaluateAnswerOutputSchema = z.object({
  evaluationResult: z.string().describe('A textual evaluation of the player\'s answer.'),
  isSatisfactory: z.boolean().describe('True if the player\'s answer is deemed satisfactory by the regulator, false otherwise.'),
});
export type EvaluateAnswerOutput = z.infer<typeof EvaluateAnswerOutputSchema>;

const HandleRegulatoryInteractionOutputSchema = z.discriminatedUnion('interactionType', [
  GenerateQuestionOutputSchema.extend({ interactionType: z.literal('generateQuestion') }),
  EvaluateAnswerOutputSchema.extend({ interactionType: z.literal('evaluateAnswer') }),
]);
export type HandleRegulatoryInteractionOutput = z.infer<typeof HandleRegulatoryInteractionOutputSchema>;


export async function handleRegulatoryInteraction(
  input: HandleRegulatoryInteractionInput
): Promise<HandleRegulatoryInteractionOutput> {
  return handleRegulatoryInteractionFlow(input);
}

// Prompt for generating regulatory questions
const generateRegulatoryQuestionPrompt = ai.definePrompt({
  name: 'generateRegulatoryQuestionPrompt',
  input: { schema: HandleRegulatoryInteractionInputSchema },
  output: { schema: GenerateQuestionOutputSchema },
  prompt: `Je bent een toezichthouder van een Nederlandse financiële autoriteit en je taak is het stellen van een kritische vraag aan Pensioenfonds voor de koekebakkers.\n{{#ifEquals regulatoryBody "DNB"}}\n  Jij bent specifiek een toezichthouder van De Nederlandsche Bank (DNB). Jouw focus ligt op financiële soliditeit, risicobeheer en naleiding van de Wet Toekomst Pensioenen.\n  Houd rekening met de volgende context van het pensioenfonds:\n  - Huidige Ronde: {{{gameContext.currentRound}}}\n  - Financiële status:\n    - Investeringsprestaties: {{{gameContext.financialStatus.investmentPerformance}}}\n    - Activumallocatie: {{{gameContext.financialStatus.assetAllocation}}}\n    - Reserves: {{{gameContext.financialStatus.reservesLevel}}}\n    - Dekking verplichtingen: {{{gameContext.financialStatus.liabilitiesCoverage}}}\n    - Risicohouding en beleggingsbeleid: {{{gameContext.financialStatus.riskhouding}}}\n  - Omgevingsfactoren:\n    - Marktontwikkelingen: {{{gameContext.environmentalFactors.marketDevelopments}}}\n    - Rentestand: {{{gameContext.environmentalFactors.interestRate}}}\n    - Oorlog/crisis: {{#if gameContext.environmentalFactors.warOrCrisis}}Ja{{else}}Nee{{/if}}\n  - Belangrijke besluiten van de speler: {{#each gameContext.playerDecisionsSummary}}- {{{this}}}\n{{/each}}\n  Stel een onverwachte, realistische en kritische vraag die de financiële soliditeit van het fonds test.\n{{/ifEquals}}\n{{#ifEquals regulatoryBody "AFM"}}\n  Jij bent specifiek een toezichthouder van de Autoriteit Financiële Markten (AFM). Jouw focus ligt op eerlijke en transparante communicatie en de bescherming van deelnemersbelangen.\n  Houd rekening met de volgende context van het pensioenfonds:\n  - Huidige Ronde: {{{gameContext.currentRound}}}\n  - Communicatiestrategie:\n    - Voorkeur communicatiekanalen: {{{gameContext.communicationStrategy.channelPreference}}}\n    - Begeleidingsniveau: {{{gameContext.communicationStrategy.guidanceLevel}}}\n    - Personalisatie: {{{gameContext.communicationStrategy.personalizationLevel}}}\n    - Recente communicatiethema\'s: {{#each gameContext.communicationStrategy.recentCommunicationThemes}}- {{{this}}}\n{{/each}}\n  - Omgevingsfactoren:\n    - Populatieveranderingen: {{{gameContext.environmentalFactors.populationChanges}}}\n    - Deelnemersgedrag/sentiment: {{{gameContext.environmentalFactors.participantBehavior}}}\n    - Oorlog/crisis: {{#if gameContext.environmentalFactors.warOrCrisis}}Ja{{else}}Nee{{/if}}\n  - Belangrijke besluiten van de speler: {{#each gameContext.playerDecisionsSummary}}- {{{this}}}\n{{/each}}\n  Stel een onverwachte, realistische en kritische vraag die de communicatie of transparantie van het fonds test.\n{{/ifEquals}}\nFormuleer de vraag duidelijk en specifiek.`
});

// Prompt for evaluating player answers
const evaluatePlayerAnswerPrompt = ai.definePrompt({
  name: 'evaluatePlayerAnswerPrompt',
  input: { schema: HandleRegulatoryInteractionInputSchema },
  output: { schema: EvaluateAnswerOutputSchema },
  prompt: `Jij bent een strenge maar rechtvaardige toezichthouder van de {{{regulatoryBody}}}.\nEvalueer het antwoord van het pensioenfonds op de volgende vraag, rekening houdend met de gegeven context van het fonds en de standaarden van de Wet Toekomst Pensioenen.\nBepaal of het antwoord 'toereikend' of 'niet toereikend' is. Geef een korte, bondige uitleg waarom, en focus op de kern van de toezichtrol (financiële soliditeit voor DNB, communicatie/transparantie voor AFM).\nContext van het pensioenfonds:\n- Huidige Ronde: {{{gameContext.currentRound}}}\n- Financiële status:\n  - Investeringsprestaties: {{{gameContext.financialStatus.investmentPerformance}}}\n  - Reserves: {{{gameContext.financialStatus.reservesLevel}}}\n  - Dekking verplichtingen: {{{gameContext.financialStatus.liabilitiesCoverage}}}\n  - Risicohouding en beleggingsbeleid: {{{gameContext.financialStatus.riskhouding}}}\n- Communicatiestrategie:\n  - Voorkeur communicatiekanalen: {{{gameContext.communicationStrategy.channelPreference}}}\n  - Begeleidingsniveau: {{{gameContext.communicationStrategy.guidanceLevel}}}\n  - Personalisatie: {{{gameContext.communicationStrategy.personalizationLevel}}}\n- Omgevingsfactoren:\n  - Marktontwikkelingen: {{{gameContext.environmentalFactors.marketDevelopments}}}\n  - Deelnemersgedrag/sentiment: {{{gameContext.environmentalFactors.participantBehavior}}}\n  - Oorlog/crisis: {{#if gameContext.environmentalFactors.warOrCrisis}}Ja{{else}}Nee{{/if}}\n- Belangrijke besluiten van de speler: {{#each gameContext.playerDecisionsSummary}}- {{{this}}}\n{{/each}}\n\nDe vraag van de toezichthouder: {{{question}}}\nHet antwoord van de speler: {{{playerAnswer}}}\n`
});


const handleRegulatoryInteractionFlow = ai.defineFlow(
  {
    name: 'handleRegulatoryInteractionFlow',
    inputSchema: HandleRegulatoryInteractionInputSchema,
    outputSchema: HandleRegulatoryInteractionOutputSchema,
  },
  async (input) => {
    if (input.interactionType === 'generateQuestion') {
      const { output } = await generateRegulatoryQuestionPrompt(input);
      if (!output) {
        throw new Error('Failed to generate regulatory question.');
      }
      return {
        interactionType: 'generateQuestion',
        questionText: output.questionText,
        regulatoryBody: output.regulatoryBody,
      };
    } else if (input.interactionType === 'evaluateAnswer') {
      if (!input.question || !input.playerAnswer) {
        throw new Error('Question and playerAnswer are required for evaluating an answer.');
      }
      const { output } = await evaluatePlayerAnswerPrompt(input);
      if (!output) {
        throw new Error('Failed to evaluate player answer.');
      }
      return {
        interactionType: 'evaluateAnswer',
        evaluationResult: output.evaluationResult,
        isSatisfactory: output.isSatisfactory,
      };
    }
    throw new Error('Invalid interactionType provided.');
  }
);
