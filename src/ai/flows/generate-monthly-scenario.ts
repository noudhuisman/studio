
'use server';
/**
 * @fileOverview A Genkit flow for generating monthly environmental factors for the Pensioenfonds Sim game.
 *
 * - generateMonthlyScenario - A function that generates a monthly report with new environmental factors, market conditions, and participant behavior.
 * - GenerateMonthlyScenarioInput - The input type for the generateMonthlyScenario function.
 * - GenerateMonthlyScenarioOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Input Schema
const GenerateMonthlyScenarioInputSchema = z.object({
  currentRound: z.number().describe('The current round number (1-13).'),
  previousFundStateSummary: z.string().describe('A summary of the pension fund\'s state and decisions from the previous month.'),
  pensionGoalSummary: z.string().describe('A summary of the pension fund\'s main goal.'),
  financialSetupSummary: z.string().describe('A summary of the pension fund\'s financial setup.'),
  riskAttitudeAndInvestmentPolicySummary: z.string().describe('A summary of the pension fund\'s risk attitude and investment policy, including age-cohort specific strategies.'),
  communicationPolicySummary: z.string().describe('A summary of the pension fund\'s communication policy.'),
  askedQuestions: z.array(z.string()).optional().describe('List of regulatory questions already asked in this session.')
});
export type GenerateMonthlyScenarioInput = z.infer<typeof GenerateMonthlyScenarioInputSchema>;

// Output Schema
const GenerateMonthlyScenarioOutputSchema = z.object({
  fundPopulation: z.object({
    totalParticipantsChange: z.number().describe('The change in total number of participants.'),
    employersChange: z.number().describe('The change in the number of participating employers.')
  }),
  marketConditions: z.object({
    investmentReturns: z.record(z.string(), z.number()).describe('Investment returns for different asset classes. Expressed as decimals (e.g., 0.015 for 1.5%).'),
    interestRateChange: z.number().describe('The change in the general interest rate.'),
    generalMarketDevelopments: z.string().describe('A textual description of general market developments.')
  }),
  financialMetrics: z.object({
    totalPensionAssets: z.number().describe("Total pension assets in millions of euros."),
    averageExpectedPensionPerCohort: z.object({
      Jongeren: z.number(),
      Middengroep: z.number(),
      Ouderen: z.number()
    })
  }),
  participantBehavior: z.object({
    generalSentiment: z.string().describe('A rich, descriptive summary of current participant sentiment.'),
    specificIncidents: z.array(z.string()),
    communicationImpact: z.string().describe('Assessment of how the SPECIFIC previous decision (in previousFundStateSummary) was received by participants.')
  }),
  eventDescription: z.string().describe('Concise textual summary of the most significant event of the current month.'),
  dnbFeedback: z.string().describe('Potential feedback or a question from regulator DNB. If it is a question, end with a question mark (?).'),
  afmFeedback: z.string().describe('Potential feedback or a question from regulator AFM. If it is a question, end with a question mark (?).'),
  decisionOptions: z.array(z.object({
    title: z.string(),
    description: z.string()
  })).optional(),
  participantFeedback: z.string().describe("Evaluation of the previous round's decision from the perspective of participants and employers. MUST be dynamic and descriptive based on the decision.").optional(),
  regulatorFeedback: z.string().describe("Evaluation of the previous round's decision from the perspective of regulators (AFM/DNB). MUST be professional and provide clear rationale.").optional(),
  afmScore: z.number().describe("Score from -10 to +10 for AFM perspective based on the previous decision.").optional(),
  dnbScore: z.number().describe("Score from -10 to +10 for DNB perspective based on the previous decision.").optional()
});
export type GenerateMonthlyScenarioOutput = z.infer<typeof GenerateMonthlyScenarioOutputSchema>;

export async function generateMonthlyScenario(input: GenerateMonthlyScenarioInput): Promise<GenerateMonthlyScenarioOutput> {
  return generateMonthlyScenarioFlow(input);
}

const generateMonthlyScenarioPrompt = ai.definePrompt({
  name: 'generateMonthlyScenarioPrompt',
  input: { schema: GenerateMonthlyScenarioInputSchema },
  output: { schema: GenerateMonthlyScenarioOutputSchema },
  prompt: `Je bent een AI-expert in pensioenfondsen en de Nederlandse "Wet Toekomst Pensioenen" (WTP). Genereer een scenario voor "Pensioenfonds voor de koekebakkers".

Huidige ronde: {{{currentRound}}}
Samenvatting vorige maand en BESLUIT: {{{previousFundStateSummary}}}
Hoofdpensioendoelstelling: {{{pensionGoalSummary}}}
Financiële opzet: {{{financialSetupSummary}}}
Risicohouding en beleggingsbeleid: {{{riskAttitudeAndInvestmentPolicySummary}}}
Communicatiebeleid: {{{communicationPolicySummary}}}

**OPDRACHT VOOR RENDEMENTEN (INVESTMENT RETURNS):**
Genereer realistische MAANDELIJKSE rendementen voor 'aandelen', 'obligaties' en 'vastgoed'. 
- Normaal bereik: tussen de -0.02 (-2%) en +0.02 (+2%).
- Extreme gebeurtenissen (alleen als het scenario daar aanleiding toe geeft): maximaal -0.05 (-5%) of +0.05 (+5%).
- Zorg dat de rendementen logisch passen bij de 'generalMarketDevelopments' die je beschrijft.

**CRUCIAAL: EVALUATIE VORIG BESLUIT (Vanaf Ronde 3)**
Als de huidige ronde 3 of hoger is, MOET je 'participantFeedback' EN 'communicationImpact' SPECIFIEK baseren op het BESLUIT in 'previousFundStateSummary'.

**WEEG DE BALANS IN COMMUNICATIE:**
- **Passiviteit:** Als het bestuur "Niets doet" of zwijgt bij grote marktveranderingen, reageer dan negatief (AFM score: -4).
- **Proportioneel:** Heldere uitleg bij relevante events wordt zeer gewaardeerd (AFM score: +4, DNB score: +2).
- **OVERKILL (Informatie-overload):** Als het bestuur buitensporig veel doet (bv. meerdere webinars + video's + campagnes tegelijk), of extreem dure kanalen kiest zonder noodzaak, reageer dan NEGATIEF.
    - 'participantFeedback': Deelnemers zijn geïrriteerd door de spam en verward door de overdaad aan info. "Ik wil gewoon bakken," klinkt het.
    - 'afmScore': Lager (-2) vanwege verwarring.
    - 'dnbScore': Lager (-4) vanwege onvoldoende oog voor uitvoeringskosten/efficiency.

**INTERVENTIES (Vragen DNB/AFM):**
Stel pas kritische vragen (eindigend met een vraagteken ?) vanaf ronde 4.
STRIKT: Maximaal 2 vragen per toezichthouder (AFM/DNB) per spelsessie. In totaal dus maximaal 4 vragen.
Check onderstaande 'askedQuestions' om te zien hoeveel er al gesteld zijn.
Stel gemiddeld om de 3-4 rondes een vraag. 

**VOORKOM DUPLICATIE:**
Onderstaande vragen zijn al eerder gesteld. Stel NOOIT dezelfde vraag nog een keer of geef dezelfde feedback.
{{#each askedQuestions}}
- {{this}}
{{/each}}

**OPDRACHT VOOR DEELNEMERSGEDRAG:**
Maak 'participantBehavior' levendig. Gebruik termen als het 'Koekebakkers-forum'. Maak onderscheid tussen jongeren en ouderen.`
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
