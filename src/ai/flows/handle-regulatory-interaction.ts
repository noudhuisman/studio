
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
  playerDecisionsSummary: z.array(z.string()).describe('A summary of key player decisions made so far, AND the current provisional intention for the month.'),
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
  prompt: `Je bent een expert van de Nederlandse toezichthouder (DNB of AFM) en beoordeelt een officieel antwoord van een pensioenfondsbestuur. Wees streng, eerlijk en baseer je oordeel puur op de verstrekte context.

**BELANGRIJK: VOORLOPIGE INTENTIE**
Kijk in 'playerDecisionsSummary' naar de "VOORLOPIGE INTENTIE VOOR DEZE MAAND". Dit is wat het bestuur van plan is te doen in de huidige ronde. Betrek deze intentie expliciet in je beoordeling van hun antwoord op jouw vraag. Vinden ze een goede balans tussen hun maandelijkse keuzes en hun antwoord aan jou?

**TAAK:** Evalueer het antwoord van de speler op de vraag van de toezichthouder ({{{regulatoryBody}}}).

**VRAAG VAN TOEZICHTHOUDER:**
"{{{question}}}"

**ANTWOORD VAN SPELER:**
"{{{playerAnswer}}}"

**VOLLEDIGE SPELCONTEXT:**
- **Ronde:** {{{gameContext.currentRound}}}
- **Financiële Status:** Prestaties: {{{gameContext.financialStatus.investmentPerformance}}}, Reserves: {{{gameContext.financialStatus.reservesLevel}}}.
- **Communicatiestrategie:** De speler koos voor '{{{gameContext.communicationStrategy.guidanceLevel}}}' begeleiding via '{{{game-context.communicationStrategy.channelPreference}}}' kanalen.
- **Recente Besluiten & Intenties:** {{{gameContext.playerDecisionsSummary}}}
- **Recente Gebeurtenissen:** Markt: {{{gameContext.environmentalFactors.marketDevelopments}}}, Sentiment: {{{gameContext.environmentalFactors.participantBehavior}}}.

**BEOORDELINGSINSTRUCTIES:**
Beoordeel het antwoord op basis van de rol van de toezichthouder:
- **DNB** focust op financiële soliditeit, risicobeheer en of het bestuur 'in control' is.
- **AFM** focust op duidelijke, eerlijke, tijdige en niet-misleidende communicatie naar deelnemers. Is de communicatie proportioneel aan de ernst van de situatie? Wordt er adequaat gereageerd op het sentiment en de zorgen van deelnemers?

Een **voldoende** antwoord is concreet, toont eigenaarschap, is proactief en pakt de kern van de zorg van de toezichthouder aan.
Een **onvoldoende** antwoord is vaag, ontwijkend, reactief, of schuift verantwoordelijkheid af.

**OUTPUT:**
Geef aan of het antwoord bevredigend is ('isSatisfactory': true) of niet ('isSatisfactory': false). Geef in 'evaluationResult' een duidelijke, educatieve onderbouwing. Leg uit **waarom** het antwoord (on)voldoende is, door het te spiegelen aan de beoordelingsinstructies (concreet, proactief, etc.) en de spelcontext. Wees specifiek en help de speler te leren van zijn/haar antwoord.`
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
