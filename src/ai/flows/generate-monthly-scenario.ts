'use server';
/**
 * @fileOverview A Genkit flow for generating monthly environmental factors for the Pensioenfonds Sim game.
 *
 * - generateMonthlyScenario - A function that generates a monthly report with new environmental factors, market conditions, and participant behavior.
 * - GenerateMonthlyScenarioInput - The input type for the generateMonthlyScenario function.
 * - GenerateMonthlyScenarioOutput - The return type for the generateMonthlyScenario function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Input Schema
const GenerateMonthlyScenarioInputSchema = z.object({
  currentRound: z.number().describe('The current round number (1-13).'),
  previousFundStateSummary: z.string().describe('A summary of the pension fund\'s state and decisions from the previous month. This helps the AI generate contextually relevant scenarios.'),
  pensionGoalSummary: z.string().describe('A summary of the pension fund\'s main goal.'),
  financialSetupSummary: z.string().describe('A summary of the pension fund\'s financial setup (e.g., SPR/FPR, premium height, long-term risk management).'),
  riskAttitudeAndInvestmentPolicySummary: z.string().describe('A summary of the pension fund\'s risk attitude and investment policy, including age-cohort specific strategies.'),
  communicationPolicySummary: z.string().describe('A summary of the pension fund\'s communication policy (e.g., digital/post, level of guidance, personalization).'),
  askedQuestions: z.array(z.string()).optional().describe('List of regulatory questions already asked in this session to avoid duplicates.')
});
export type GenerateMonthlyScenarioInput = z.infer<typeof GenerateMonthlyScenarioInputSchema>;

// Output Schema
const GenerateMonthlyScenarioOutputSchema = z.object({
  fundPopulation: z.object({
    totalParticipantsChange: z.number().describe('The change in total number of participants (positive for increase, negative for decrease).'),
    employersChange: z.number().describe('The change in the number of participating employers.')
  }).describe('Changes related to the fund\'s population.'),
  marketConditions: z.object({
    investmentReturns: z.record(z.string(), z.number()).describe('Investment returns for different asset classes.'),
    interestRateChange: z.number().describe('The change in the general interest rate as a decimal.'),
    generalMarketDevelopments: z.string().describe('A textual description of general market developments impacting the fund.')
  }).describe('Details about market and economic conditions.'),
  financialMetrics: z.object({
    totalPensionAssets: z.number().describe("The total pension assets of the fund in millions of euros."),
    averageExpectedPensionPerCohort: z.object({
      Jongeren: z.number(),
      Middengroep: z.number(),
      Ouderen: z.number()
    }).describe('Average expected annual pension per age cohort.'),
  }).describe("Key financial metrics for the pension fund."),
  participantBehavior: z.object({
    generalSentiment: z.string().describe('A rich, descriptive summary of current participant sentiment. Mention specific age groups if relevant.'),
    specificIncidents: z.array(z.string()).describe('List of specific incidents, trends, or anecdotal feedback from participants.'),
    communicationImpact: z.string().describe('Detailed assessment of how previous communication efforts were received by participants.')
  }).describe('Observations on participant behavior and communication effectiveness.'),
  eventDescription: z.string().describe('Concise textual summary of the most significant event of the current month.'),
  dnbFeedback: z.string().describe('Potential feedback or a question from regulator DNB regarding financial aspects.'),
  afmFeedback: z.string().describe('Potential feedback or a question from regulator AFM regarding communication aspects.'),
  decisionOptions: z.array(z.object({
    title: z.string().describe("The title of the decision option."),
    description: z.string().describe("A description of the option including pros and cons.")
  })).optional().describe('List of decision options for the player.'),
  evaluation: z.string().describe("Short, powerful evaluation of the player's performance in the previous round based on the 'previousFundStateSummary'.").optional(),
  afmScore: z.number().describe("Score from -10 to +10 for the previous round's decision from AFM perspective (communication/sentiment).").optional(),
  dnbScore: z.number().describe("Score from -10 to +10 for the previous round's decision from DNB perspective (financial stability/risk).").optional()
});
export type GenerateMonthlyScenarioOutput = z.infer<typeof GenerateMonthlyScenarioOutputSchema>;

export async function generateMonthlyScenario(input: GenerateMonthlyScenarioInput): Promise<GenerateMonthlyScenarioOutput> {
  return generateMonthlyScenarioFlow(input);
}

const generateMonthlyScenarioPrompt = ai.definePrompt({
  name: 'generateMonthlyScenarioPrompt',
  input: { schema: GenerateMonthlyScenarioInputSchema },
  output: { schema: GenerateMonthlyScenarioOutputSchema },
  prompt: `Je bent een AI-expert in pensioenfondsen en financiële markten, gespecialiseerd in de Nederlandse "Wet Toekomst Pensioenen" (WTP). Jouw taak is om een realistisch en dynamisch maandelijks scenario te genereren voor "Pensioenfonds voor de koekebakkers".

Huidige ronde: {{{currentRound}}}
Samenvatting vorige maand en BESLUIT: {{{previousFundStateSummary}}}
Hoofdpensioendoelstelling: {{{pensionGoalSummary}}}
Financiële opzet: {{{financialSetupSummary}}}
Risicohouding en beleggingsbeleid: {{{riskAttitudeAndInvestmentPolicySummary}}}
Communicatiebeleid: {{{communicationPolicySummary}}}

**CRUCIAAL: EVALUATIE VORIG BESLUIT (Vanaf Ronde 3)**
Als de huidige ronde 3 of hoger is, MOET je een 'evaluation', 'afmScore' en 'dnbScore' genereren.
- Analyseer het besluit van de speler in 'previousFundStateSummary'. 
- Geef een korte, scherpe evaluatie van de impact van dat specifieke besluit op het fonds en de deelnemers. Wees eerlijk en kritisch waar nodig. Dit is een leer-app!
- 'afmScore' (-10 tot +10): Impact op deelnemersvertrouwen en communicatie.
- 'dnbScore' (-10 tot +10): Impact op financiële stabiliteit en risicobeheer.

**VOORKOM DUPLICATIE:**
Onderstaande vragen zijn al eerder gesteld door de toezichthouders in deze sessie. Stel NOOIT dezelfde vraag nog een keer. Varieer je feedback en vragen zodat het spel uitdagend blijft.
{{#each askedQuestions}}
- {{this}}
{{/each}}

**REGELS VOOR BESLUITOPTIES:**
- Gebruik NOOIT getallen (zoals 1., 2., 3.) aan het begin van de titels.

**OPDRACHT VOOR DEELNEMERSGEDRAG:**
Besteed extra veel aandacht aan 'participantBehavior'. Maak de beschrijvingen levendig en menselijk. 
- Hoe voelen de koekebakkers zich deze maand? 
- Wat zeggen ze op hun interne 'koekebakkers-forum'?
- Maak een duidelijk onderscheid tussen hoe jongeren en ouderen reageren.

**REGELS VOOR TOEZICHTHOUDERS (DNB/AFM):**
Genereer feedback/vragen UITERST ZELDEN (max 1 per ronde, vanaf ronde 4).
Slechts één toezichthouder per ronde krijgt feedbackruimte. Gebruik anders "Geen specifieke feedback van DNB/AFM deze maand."
`
});

const generateMonthlyScenarioFlow = ai.defineFlow(
  {
    name: 'generateMonthlyScenarioFlow',
    inputSchema: GenerateMonthlyScenarioInputSchema,
    outputSchema: GenerateMonthlyScenarioOutputSchema,
  },
  async (input) => {
    const { output } = await generateMonthlyScenarioPrompt(input);
    if (!output) {
      throw new Error('Failed to generate monthly scenario output.');
    }
    return output;
  }
);
