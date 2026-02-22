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

// The schema was a string, let's make it an object for more robust JSON generation.
const InitialFundSetupReportOutputSchema = z.object({
  report: z.string().describe("A realistic 'uitvraag risicohouding deelnemers' report in Markdown format."),
});
export type InitialFundSetupReportOutput = z.infer<typeof InitialFundSetupReportOutputSchema>;

// This exported function should still return a plain string for the component.
export async function generateInitialFundSetupReport(
  input: InitialFundSetupReportInput
): Promise<string> {
  const result = await generateInitialFundSetupReportFlow(input);
  return result.report;
}

const reportPrompt = ai.definePrompt({
  name: 'initialFundSetupReportPrompt',
  input: {schema: InitialFundSetupReportInputSchema},
  // We'll tell the prompt to structure its output.
  output: {schema: InitialFundSetupReportOutputSchema},
  prompt: `Je bent een AI-assistent voor het spel Pensioenfonds Sim. Genereer een beknopt en versimpeld rapport over de risicohouding van de deelnemers van 'Pensioenfonds voor de koekebakkers'. Dit rapport is input voor het spel en moet de speler helpen bij het maken van keuzes.

Het rapport moet de volgende onderdelen bevatten, met duidelijke koppen (gebruik markdown ##):

## Samenvatting Risicohouding
Beschrijf in één of twee zinnen de algemene risicopreferentie van de totale groep deelnemers.

## Risicohouding per Leeftijdsgroep
- **Jongeren (20-35):** Beschrijf hun risicopreferentie.
- **Middengroep (36-55):** Beschrijf hun risicopreferentie.
- **Ouderen (56+):** Beschrijf hun risicopreferentie.

## Bereidheid tot Delen van Risico's
Beschrijf kort de algemene bereidheid van de deelnemers om risico's zoals het langlevenrisico en beleggingsrisico's collectief te delen.

## Kennis en Betrokkenheid
Beschrijf het algemene kennisniveau van de deelnemers over pensioen en financiële risico's. Geef ook aan hoe betrokken ze zijn.

Houd de tekst kort, duidelijk en to-the-point, geschikt voor een spelomgeving. Vermijd jargon en complexe analyses.`
});

const generateInitialFundSetupReportFlow = ai.defineFlow(
  {
    name: 'generateInitialFundSetupReportFlow',
    inputSchema: InitialFundSetupReportInputSchema,
    outputSchema: InitialFundSetupReportOutputSchema,
  },
  async input => {
    // Using structured output is more reliable.
    const { output } = await reportPrompt(input);
    if (!output) {
      throw new Error('AI did not generate a report.');
    }
    return output;
  }
);
