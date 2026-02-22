'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';

// Import the raw JSON data
import scenariosData from '@/lib/predefined-scenarios.json';
import riskReportsData from '@/lib/predefined-risk-reports.json';
import regulatoryAnswersData from '@/lib/predefined-regulatory-answers.json';

// Type assertion for the imported JSON
const answerMap: Record<string, string[]> = regulatoryAnswersData;

function AdminPage() {
  const { toast } = useToast();

  const [scenarioTexts, setScenarioTexts] = useState<string[]>(scenariosData.map(s => JSON.stringify(s, null, 2)));
  const [localRiskReports, setLocalRiskReports] = useState(riskReportsData);
  const [localAnswers, setLocalAnswers] = useState(answerMap);

  const getScenarioTitle = (text: string) => {
    try {
        return JSON.parse(text).eventDescription || "Ongeldig scenario";
    } catch {
        return "Ongeldig scenario (JSON-fout)";
    }
  }

  const handleGenericSave = (content: string, name: string) => {
    try {
      // Validate that the final string is valid JSON
      JSON.parse(content);
      toast({
        title: `${name} Opgeslagen (Simulatie)`,
        description: 'De wijzigingen zijn gevalideerd, maar niet permanent opgeslagen in deze demo-omgeving.',
      });
      console.log(`Simulating save for ${name}:`, content);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: `Fout in ${name}`,
        description: 'De inhoud is geen geldige JSON. Wijzigingen niet opgeslagen.',
      });
    }
  };

  const handleSaveScenarios = () => {
    try {
        // First, ensure all individual text blocks are valid JSON
        scenarioTexts.forEach((text) => {
            JSON.parse(text);
        });
        // Then, construct the final array string for validation
        const finalJsonString = `[${scenarioTexts.join(',')}]`;
        handleGenericSave(finalJsonString, 'Scenario\'s');
    } catch (e) {
        toast({
            variant: 'destructive',
            title: 'Fout in Scenario\'s',
            description: 'Eén of meer scenario\'s bevatten ongeldige JSON. Controleer de invoer.',
        });
    }
  }

  const handleScenarioTextChange = (index: number, value: string) => {
    const newTexts = [...scenarioTexts];
    newTexts[index] = value;
    setScenarioTexts(newTexts);
  };
  
  const handleRiskReportChange = (index: number, value: string) => {
    const updatedReports = [...localRiskReports];
    updatedReports[index].report = value;
    setLocalRiskReports(updatedReports);
  };
  
  const handleAnswerChange = (question: string, answerIndex: number, value: string) => {
      const updatedAnswers = { ...localAnswers };
      updatedAnswers[question][answerIndex] = value;
      setLocalAnswers(updatedAnswers);
  };


  return (
    <div className="container mx-auto p-4 md:p-6 bg-background min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Content Editor (voor Ontwikkeling)</h1>
          <p className="text-muted-foreground">Pas hier de vaste scenario's, vragen en antwoorden aan.</p>
        </div>
        <Button asChild>
            <Link href="/">Terug naar het Spel</Link>
        </Button>
      </div>

      <Alert variant="destructive" className="mb-6 border-amber-500 text-amber-700 [&>svg]:text-amber-700">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Let op: Alleen voor Ontwikkeling</AlertTitle>
        <AlertDescription>
          Deze pagina is bedoeld voor het aanpassen van de spelinhoud tijdens de ontwikkeling. Wijzigingen worden hier niet permanent opgeslagen. Om de JSON-bestanden echt aan te passen, moet u de bestanden in `src/lib/` direct in de code-editor wijzigen.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Vaste Maandelijkse Scenario's</CardTitle>
            <CardDescription>
              Pas de inhoud aan van <code>predefined-scenarios.json</code>. Elk item hieronder is een scenario. Open een item om de JSON-data ervan aan te passen.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <Accordion type="single" collapsible className="w-full">
                {scenarioTexts.map((scenarioText, index) => (
                    <AccordionItem value={`scenario-${index}`} key={index}>
                        <AccordionTrigger>{`Scenario ${index + 1}: ${getScenarioTitle(scenarioText)}`}</AccordionTrigger>
                        <AccordionContent>
                             <Textarea
                                value={scenarioText}
                                onChange={(e) => handleScenarioTextChange(index, e.target.value)}
                                rows={20}
                                className="font-mono text-xs bg-muted/30"
                             />
                        </AccordionContent>
                    </AccordionItem>
                ))}
             </Accordion>
            <Button onClick={handleSaveScenarios} className="mt-4">
              Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vaste Antwoorden Toezichthouders</CardTitle>
            <CardDescription>
              Pas de inhoud aan van <code>predefined-regulatory-answers.json</code>. Open een vraag om de 5 multiple-choice antwoordopties te zien en aan te passen.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
                {Object.entries(localAnswers).map(([question, answers], index) => (
                    <AccordionItem value={`answer-${index}`} key={index}>
                        <AccordionTrigger>{question}</AccordionTrigger>
                        <AccordionContent className="space-y-4 pt-4">
                           {answers.map((answer, ansIndex) => (
                               <div key={ansIndex} className="space-y-1">
                                   <Label htmlFor={`ans-${index}-${ansIndex}`} className="text-xs font-semibold">Antwoordoptie {ansIndex + 1}</Label>
                                   <Textarea
                                        id={`ans-${index}-${ansIndex}`}
                                        value={answer}
                                        onChange={(e) => handleAnswerChange(question, ansIndex, e.target.value)}
                                        rows={3}
                                        className="text-sm bg-muted/30"
                                   />
                               </div>
                           ))}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
            <Button onClick={() => handleGenericSave(JSON.stringify(localAnswers, null, 2), 'Antwoorden')} className="mt-4">
               Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Vaste Risicorapporten</CardTitle>
            <CardDescription>
                Pas de inhoud aan van <code>predefined-risk-reports.json</code>. Dit zijn de rapporten over de risicohouding in ronde 1 (in Markdown formaat).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
                {localRiskReports.map((report, index) => (
                     <AccordionItem value={`report-${index}`} key={index}>
                        <AccordionTrigger>{`Rapport Variant ${index + 1}`}</AccordionTrigger>
                        <AccordionContent className="pt-4">
                            <Textarea
                                value={report.report}
                                onChange={(e) => handleRiskReportChange(index, e.target.value)}
                                rows={15}
                                className="text-sm bg-muted/30"
                            />
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
            <Button onClick={() => handleGenericSave(JSON.stringify(localRiskReports, null, 2), 'Risicorapporten')} className="mt-4">
               Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default AdminPage;
