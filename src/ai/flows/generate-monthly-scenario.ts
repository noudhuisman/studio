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
  communicationPolicySummary: z.string().describe('A summary of the pension fund\'s communication policy (e.g., digital/post, level of guidance, personalization).')
});
export type GenerateMonthlyScenarioInput = z.infer<typeof GenerateMonthlyScenarioInputSchema>;

// Output Schema
const GenerateMonthlyScenarioOutputSchema = z.object({
  fundPopulation: z.object({
    totalParticipantsChange: z.number().describe('The change in total number of participants (positive for increase, negative for decrease). Example: 150 or -75.'),
    employersChange: z.number().describe('The change in the number of participating employers (positive for increase, negative for decrease). Example: 2 or -1.')
  }).describe('Changes related to the fund\'s population.'),
  marketConditions: z.object({
    investmentReturns: z.record(z.string(), z.number()).describe('An object detailing investment returns for different asset classes. Keys are asset types (e.g., "aandelen", "obligaties", "vastgoed") and values are percentage returns as decimals (e.g., 0.02 for 2%, -0.01 for -1%). Example: {"aandelen": 0.015, "obligaties": 0.003}.'),
    interestRateChange: z.number().describe('The change in the general interest rate as a decimal (e.g., 0.001 for +0.1%, -0.005 for -0.5%).'),
    generalMarketDevelopments: z.string().describe('A textual description of general market developments impacting the fund. Example: "Global supply chain issues are easing, leading to slight economic recovery."')
  }).describe('Details about market and economic conditions.'),
  financialMetrics: z.object({
    totalPensionAssets: z.number().describe("The total pension assets of the fund in millions of euros. Example: 4500 for €4.5B."),
    averageExpectedPensionPerCohort: z.object({
      Jongeren: z.number(),
      Middengroep: z.number(),
      Ouderen: z.number()
    }).describe('An object detailing the average expected annual pension per age cohort in euros. Keys are "Jongeren", "Middengroep", and "Ouderen". Example: {"Jongeren": 15000, "Ouderen": 25000}.'),
  }).describe("Key financial metrics for the pension fund."),
  participantBehavior: z.object({
    generalSentiment: z.string().describe('A general description of participant sentiment towards their pension or the fund. Example: "Growing concern due to inflation" or "Generally positive and trusting."'),
    specificIncidents: z.array(z.string()).describe('A list of specific incidents or trends in participant behavior. Example: ["Increased questions about pension indexation", "Stronger demand for sustainable investment options"].'),
    communicationImpact: z.string().describe('An assessment of how previous communication efforts by the fund have impacted participant behavior and understanding. Example: "Recent FAQ campaign effectively reduced queries on pension statements."')
  }).describe('Observations on participant behavior and communication effectiveness.'),
  eventDescription: z.string().describe('A concise textual summary of the most significant event or challenge of the current month. This should be a direct, engaging statement for the player. Example: "Unforeseen interest rate hike challenges bond investments."'),
  dnbFeedback: z.string().describe('Potential feedback or a question from regulator DNB regarding financial aspects. If no feedback, use "Geen specifieke feedback van DNB deze maand."'),
  afmFeedback: z.string().describe('Potential feedback or a question from regulator AFM regarding communication aspects. If no feedback, use "Geen specifieke feedback van AFM deze maand."'),
  decisionOptions: z.array(z.object({
    title: z.string().describe("The title of the decision option."),
    description: z.string().describe("A description of the option including pros and cons.")
  })).optional().describe('A list of multiple choice decision options for the player. Only for predefined scenarios.'),
  evaluation: z.string().describe("A short, one-sentence evaluation of the player's performance in the previous round based on their decision.").optional(),
  score: z.number().describe("A score from -10 to +10 for the previous round's decision based on its impact. Positive for good impact, negative for bad.").optional()
});
export type GenerateMonthlyScenarioOutput = z.infer<typeof GenerateMonthlyScenarioOutputSchema>;

export async function generateMonthlyScenario(input: GenerateMonthlyScenarioInput): Promise<GenerateMonthlyScenarioOutput> {
  return generateMonthlyScenarioFlow(input);
}

const generateMonthlyScenarioPrompt = ai.definePrompt({
  name: 'generateMonthlyScenarioPrompt',
  input: { schema: GenerateMonthlyScenarioInputSchema },
  output: { schema: GenerateMonthlyScenarioOutputSchema },
  prompt: `Je bent een AI-expert in pensioenfondsen en financiële markten, gespecialiseerd in de Nederlandse "Wet Toekomst Pensioenen" (WTP). Jouw taak is om een realistisch en dynamisch maandelijks scenario te genereren voor het fictieve pensioenfonds "Pensioenfonds voor de koekebakkers".

Gebruik de volgende informatie over de huidige ronde en het fonds om een coherent en uitdagend rapport te genereren:

Huidige ronde: {{{currentRound}}}
Samenvatting vorige maand (staat en besluiten): {{{previousFundStateSummary}}}
Hoofdpensioendoelstelling: {{{pensionGoalSummary}}}
Financiële opzet: {{{financialSetupSummary}}}
Risicohouding en beleggingsbeleid: {{{riskAttitudeAndInvestmentPolicySummary}}}
Communicatiebeleid: {{{communicationPolicySummary}}}

Genereer een gedetailleerd maandelijkse rapportage met de volgende secties. Zorg voor realistische waarden en gebeurtenissen die de speler uitdagen en die passen bij de WTP en algemene financiële trends.

Let op: Zorg voor een dynamische ontwikkeling over de 13 rondes. Als er in de vorige maand bijvoorbeeld lage rendementen waren, kan dat nu leiden tot veel vragen van deelnemers. Of als er een oorlog uitbreekt, kan dit de marktontwikkelingen beïnvloeden. Introduceer af en toe onverwachte gebeurtenissen.

- **fundPopulation**: Beschrijf de veranderingen in het aantal deelnemers (totaal) en het aantal werkgevers. Gebruik kleine, realistische fluctuaties.
- **marketConditions**: Beschrijf de rendementen van belegd vermogen (bijv. aandelen, obligaties, vastgoed), de rentestand (als verandering), en algemene marktontwikkelingen. Introduceer zowel positieve als negatieve trends.
- **financialMetrics**: Bepaal het totale pensioenvermogen in miljoenen euro's. Genereer ook het gemiddeld verwachte jaarlijkse pensioen per leeftijdscohort (Jongeren, Middengroep, Ouderen). Baseer de veranderingen in deze cijfers op de marktcondities, het beleid en de besluiten van de speler.
- **participantBehavior**: Evalueer het 'Besluit van de speler' (uit de samenvatting) in de context van het sentiment van de vorige maand. 
  - **Positieve invloed**: Als het besluit de zorgen van deelnemers adresseert, resulteert dit in een beter sentiment. Voorbeeld voor 'communicationImpact': "De duidelijke uitleg over de dalende rendementen heeft veel deelnemers gerustgesteld."
  - **Negatieve invloed**: Als het besluit vaag is, de zorgen negeert, of als er geen actie is ("Geen specifieke actie"), leidt dit tot meer onrust en een negatiever sentiment. Voorbeeld voor 'communicationImpact': "Het uitblijven van een reactie heeft tot speculaties op sociale media geleid."
  - Het nieuwe 'generalSentiment' en de 'specificIncidents' moeten een direct gevolg zijn van deze evaluatie. De 'communicationImpact' moet de evaluatie expliciet beschrijven.
- **evaluation & score**: Genereer een 'evaluation' (één zin) en een 'score' (tussen -10 en 10) die de prestatie van de speler in de vorige ronde beoordeelt. Baseer dit op de gegenereerde 'communicationImpact'. Een positieve impact leidt tot een positieve score (bijv. +5), een negatieve impact tot een negatieve score (bijv. -5). Een neutrale impact resulteert in een score van 0.
- **eventDescription**: Geef een bondige en pakkende beschrijving van het belangrijkste evenement of de grootste uitdaging van de maand.

**REGELS VOOR TOEZICHTHOUDERS (DNB/AFM):**
Genereer feedback van een toezichthouder **UITERST ZELDEN**. Doe dit alleen als de ronde 4 of hoger is én er een duidelijke, directe aanleiding is in de gebeurtenissen of de besluiten van de speler. De vraag moet een logisch gevolg zijn van de situatie. Als je een vraag genereert, begin de vraag dan met een verwijzing naar de aanleiding.

- **Trigger voor DNB (financieel):**
  - Aanhoudend slechte beleggingsresultaten (minimaal 2 rondes).
  - Een plotselinge, grote daling van het totale vermogen.
  - Een groot verschil tussen de risicohouding van deelnemers en het gekozen beleggingsbeleid.
  - **Voorbeeld vraag:** "Gezien de negatieve rendementen van de afgelopen twee kwartalen, vraagt DNB zich af of de huidige strategie nog passend is."

- **Trigger voor AFM (communicatie en deelnemerssentiment):**
  - **Structurele onder-communicatie:** Als het communicatiebeleid op 'weinig' staat en er is sprake van aanhoudend negatief sentiment (minimaal 2 rondes met negatieve 'communicationImpact'). **Voorbeeld vraag:** "Wij constateren dat het deelnemerssentiment al enige tijd negatief is, terwijl uw communicatiebeleid reactief is. Welke concrete stappen gaat u ondernemen om de informatievoorziening proactief te verbeteren?"
  - **Inadequate reactie op incident:** Als er een duidelijk incident was (negatieve 'generalMarketDevelopments' of een reputatieschandaal) en het 'Besluit van de speler' was "Niets doen", "Communicatieve stilte", of een andere zeer minimale actie. **Voorbeeld vraag:** "Naar aanleiding van de recente markt-onrust en de vele vragen van deelnemers, hebben wij geconstateerd dat u zeer beperkt heeft gecommuniceerd. Kunt u toelichten waarom u voor deze aanpak heeft gekozen?"
  - **Specifieke gebeurtenissen:** Bij een milieuschandaal of een andere ethische kwestie, en een inadequate communicatieve reactie daarop. **Voorbeeld vraag:** "Gezien de recente controverse rondom uw beleggingen en de onrust die dit veroorzaakt, vraagt de AFM zich af hoe u deelnemers meeneemt in uw ESG-beleid en de dilemma's die daarbij komen kijken."

- **Slechts één toezichthouder per ronde.** Als er geen zwaarwegende aanleiding is, gebruik voor zowel dnbFeedback als afmFeedback "Geen specifieke feedback van DNB/AFM deze maand.".

Denk eraan dat de game 13 rondes duurt, waarbij ronde 1 de voorbereiding is en ronde 2 t/m 13 de echte maandrapportages zijn. Pas de aard van de gebeurtenissen aan de voortgang in het spel aan.

Zorg ervoor dat de output ALTIJD een valide JSON-object is dat exact voldoet aan het opgegeven output-schema.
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

    
