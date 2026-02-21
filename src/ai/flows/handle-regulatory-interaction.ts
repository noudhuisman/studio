'use server';
/**
 * @fileOverview A Genkit flow that evaluates player answers to regulatory questions.
 *
 * - handleRegulatoryInteraction - A function that handles the answer evaluation process.
 * - HandleRegulatoryInteractionInput - The input type for the function.
 * - HandleRegulatoryInteractionOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const RegulatoryBodySchema = z.enum(['DNB', 'AFM']).describe('The regulatory body posing the question or evaluating the answer.');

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
  regulatoryBody: RegulatoryBodySchema,
  gameContext: GameContextSchema,
  question: z.string().describe('The question asked by the regulator.'),
  playerAnswer: z.string().describe('The player\'s answer to the regulatory question.'),
});
export type HandleRegulatoryInteractionInput = z.infer<typeof HandleRegulatoryInteractionInputSchema>;

const HandleRegulatoryInteractionOutputSchema = z.object({
  evaluationResult: z.string().describe('A textual evaluation of the player\'s answer.'),
  isSatisfactory: z.boolean().describe('True if the player\'s answer is deemed satisfactory by the regulator, false otherwise.'),
});
export type HandleRegulatoryInteractionOutput = z.infer<typeof HandleRegulatoryInteractionOutputSchema>;


export async function handleRegulatoryInteraction(
  input: HandleRegulatoryInteractionInput
): Promise<HandleRegulatoryInteractionOutput> {
  return handleRegulatoryInteractionFlow(input);
}

// Prompt for evaluating player answers
const evaluatePlayerAnswerPrompt = ai.definePrompt({
  name: 'evaluatePlayerAnswerPrompt',
  input: { schema: HandleRegulatoryInteractionInputSchema },
  output: { schema: HandleRegulatoryInteractionOutputSchema },
  prompt: `Evalueer het antwoord van de speler op de vraag van de toezichthouder ({{{regulatoryBody}}}).

**Vraag:** {{{question}}}

**Antwoord speler:** {{{playerAnswer}}}

**Context:**
- Recente marktontwikkelingen: {{{gameContext.environmentalFactors.marketDevelopments}}}
- Sentiment deelnemers: {{{gameContext.environmentalFactors.participantBehavior}}}

Beoordeel het antwoord. Is het bevredigend ('isSatisfactory': true) of niet ('isSatisfactory': false)? Geef een korte onderbouwing in 'evaluationResult'. Focus op de rol van de toezichthouder: DNB let op financiële soliditeit, AFM op heldere communicatie.`
});


const handleRegulatoryInteractionFlow = ai.defineFlow(
  {
    name: 'handleRegulatoryInteractionFlow',
    inputSchema: HandleRegulatoryInteractionInputSchema,
    outputSchema: HandleRegulatoryInteractionOutputSchema,
  },
  async (input) => {
    const { output } = await evaluatePlayerAnswerPrompt(input);
    if (!output) {
        throw new Error('Failed to evaluate player answer.');
    }
    return output;
  }
);
