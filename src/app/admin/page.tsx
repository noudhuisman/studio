'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import Link from 'next/link';

// Import the raw JSON data
import scenarios from '@/lib/predefined-scenarios.json';
import riskReports from '@/lib/predefined-risk-reports.json';
import regulatoryAnswers from '@/lib/predefined-regulatory-answers.json';

function AdminPage() {
  const { toast } = useToast();

  const [scenariosText, setScenariosText] = useState(JSON.stringify(scenarios, null, 2));
  const [riskReportsText, setRiskReportsText] = useState(JSON.stringify(riskReports, null, 2));
  const [answersText, setAnswersText] = useState(JSON.stringify(regulatoryAnswers, null, 2));

  const handleSave = (content: string, name: string) => {
    try {
      JSON.parse(content);
      // In a real application, you would send this content to a server endpoint to save the file.
      // For this demo, we'll just show a success message.
      toast({
        title: `${name} Opgeslagen (Simulatie)`,
        description: 'De wijzigingen zijn gevalideerd, maar niet permanent opgeslagen in deze demo-omgeving.',
      });
      console.log(`Simulating save for ${name}:`, JSON.parse(content));
    } catch (error) {
      toast({
        variant: 'destructive',
        title: `Fout in ${name}`,
        description: 'De inhoud is geen geldige JSON. Wijzigingen niet opgeslagen.',
      });
    }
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
              Pas de inhoud aan van <code>predefined-scenarios.json</code>. Dit zijn de scenario's die worden gebruikt in de 'Vast Scenario'-modus.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={scenariosText}
              onChange={(e) => setScenariosText(e.target.value)}
              rows={20}
              className="font-mono text-xs bg-muted/30"
            />
            <Button onClick={() => handleSave(scenariosText, 'Scenario\'s')} className="mt-4">
              Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vaste Antwoorden Toezichthouders</CardTitle>
            <CardDescription>
              Pas de inhoud aan van <code>predefined-regulatory-answers.json</code>. Dit zijn de multiple-choice-opties voor vragen van DNB/AFM.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={answersText}
              onChange={(e) => setAnswersText(e.target.value)}
              rows={20}
              className="font-mono text-xs bg-muted/30"
            />
            <Button onClick={() => handleSave(answersText, 'Antwoorden')} className="mt-4">
               Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Vaste Risicorapporten</CardTitle>
            <CardDescription>
                Pas de inhoud aan van <code>predefined-risk-reports.json</code>. Dit zijn de rapporten over de risicohouding in ronde 1.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={riskReportsText}
              onChange={(e) => setRiskReportsText(e.target.value)}
              rows={20}
              className="font-mono text-xs bg-muted/30"
            />
            <Button onClick={() => handleSave(riskReportsText, 'Risicorapporten')} className="mt-4">
               Valideer & Sla Op (Simulatie)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default AdminPage;
