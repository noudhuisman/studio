'use server';
/**
 * @fileOverview This file implements a Genkit flow to generate a realistic
 * 'uitvraag risicohouding deelnemers' report for a pension fund.
 *
 * - generateInitialFundSetupReport - A function that triggers the generation of the report.
 * - InitialFundSetupReportInput - The input type for the function (currently empty).
 * - InitialFundSetupReportOutput - The return type for the function (the generated report string).
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InitialFundSetupReportInputSchema = z.object({});
export type InitialFundSetupReportInput = z.infer<typeof InitialFundSetupReportInputSchema>;

const InitialFundSetupReportOutputSchema = z
  .string()
  .describe("A realistic 'uitvraag risicohouding deelnemers' report.");
export type InitialFundSetupReportOutput = z.infer<typeof InitialFundSetupReportOutputSchema>;

export async function generateInitialFundSetupReport(
  input: InitialFundSetupReportInput
): Promise<InitialFundSetupReportOutput> {
  return generateInitialFundSetupReportFlow(input);
}

const reportPrompt = ai.definePrompt({
  name: 'initialFundSetupReportPrompt',
  input: {schema: InitialFundSetupReportInputSchema},
  output: {schema: InitialFundSetupReportOutputSchema},
  prompt: `Je bent een expert in pensioencommunicatie en risicoprofilering. Genereer een realistisch, gedetailleerd en professioneel 'uitvraag risicohouding deelnemers' rapport voor een fictief pensioenfonds genaamd 'Pensioenfonds voor de koekebakkers'. Dit rapport moet dienen als leidraad voor het vaststellen van een beleggingsbeleid per leeftijdscohort en andere initiële instellingen van het fonds.

Neem de volgende elementen op in het rapport:

1.  **Titel en introductie:** Een pakkende titel en een korte introductie die het doel en het belang van het rapport schetst, gericht op het bestuur van het pensioenfonds.
2.  **Methodologie samenvatting:** Een fictieve samenvatting van de gehanteerde methodologie voor de risicohouding uitvraag (bijv. op basis van een representatieve steekproef van deelnemers, online enquêtes, scenario-analyses, focusgroepen). Benoem kort de belangrijkste instrumenten of benaderingen.
3.  **Belangrijkste bevindingen en conclusies per deelnemerssegment:**
    *   **Jongere deelnemers (bijv. 20-35 jaar):** Wat is hun algemene risicobereidheid, hun focus (bijv. vermogensopbouw, flexibiliteit), en hun kennisniveau over pensioenen?
    *   **Middelbare deelnemers (bijv. 36-55 jaar):** Hoe is hun risicobereidheid in verhouding tot hun levensfase (bijv. gezin, carrièrepiek), hun behoeften (bijv. woning, kinderen), en hun aandacht voor pensioen?
    *   **Oudere deelnemers (bijv. 56-pensioenleeftijd):** Wat is hun risicotolerantie, hun prioriteiten (bijv. zekerheid, inkomen na pensioen), en hun zorgen (bijv. langlevenrisico)?
    *   Vergelijk en contrasteer de bevindingen tussen de groepen.
4.  **Aanbevelingen voor Beleggingsbeleid per Leeftijdscohort:**
    *   **Algemene principes:** Leidende principes voor de beleggingsstrategie die aansluiten bij de algemene risicohouding van de deelnemers.
    *   **Specifieke aanbevelingen per leeftijdscohort:** Gedetailleerde suggesties voor een passende beleggingsmix (bijv. percentage aandelen, obligaties, vastgoed, alternatieve beleggingen) en een bijbehorend risicoprofiel (bijv. zeer defensief, defensief, neutraal, offensief, zeer offensief) voor elke hierboven genoemde deelnemersgroep.
    *   **Beheer van langlevenrisico:** Hoe kan de beleggingsstrategie rekening houden met het risico op langer leven en de impact daarvan op de pensioenuitkeringen?
    *   **Omgang met schommelingen:** Advies over hoe om te gaan met marktvolatiliteit en de reactie daarop in het beleggingsbeleid.
5.  **Overwegingen voor Communicatiebeleid (gerelateerd aan risico):**
    *   Hoe kan het fonds de risicohouding en beleggingskeuzes duidelijk communiceren naar de verschillende deelnemersgroepen? Welke kanalen en boodschappen zijn effectief?
6.  **Afsluiting:** Een korte samenvatting en oproep tot actie voor het pensioenfondsbestuur.

Zorg voor een professionele toon en structuur met duidelijke koppen en subkoppen. Het rapport moet overtuigend zijn en voldoende concrete aanknopingspunten bieden voor beleidsbepaling.`
});

const generateInitialFundSetupReportFlow = ai.defineFlow(
  {
    name: 'generateInitialFundSetupReportFlow',
    inputSchema: InitialFundSetupReportInputSchema,
    outputSchema: InitialFundSetupReportOutputSchema,
  },
  async input => {
    const {output} = await reportPrompt(input);
    return output!;
  }
);
