"use client"

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useGame } from '@/contexts/GameContext';
import { getInitialReportAction } from '@/app/actions';
import { GameLayout } from '../GameLayout';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '../ui/form';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Loader } from '../ui/loader';
import { MarkdownReport } from '../MarkdownReport';
import { AlertCircle } from 'lucide-react';
import { Slider } from '../ui/slider';

const formSchema = z.object({
  financieleOpzet: z.object({
    regeling: z.enum(['SPR', 'FPR'], { required_error: "Kies een regeling." }),
    premie: z.number({ required_error: "Stel een premiepercentage in."}).min(5, "Premie moet minimaal 5% zijn.").max(30, "Premie mag maximaal 30% zijn."),
    pensioenDoelstelling: z.enum(['ambitieus', 'neutraal', 'voorzichtig'], { required_error: "Kies een doelstelling." }),
    langlevenRisico: z.enum(['collectief', 'individueel'], { required_error: "Kies een aanpak voor langlevenrisico." }),
    schommelingen: z.enum(['gespreid', 'individueel'], { required_error: "Kies een aanpak voor schommelingen." }),
  }),
  risicoBeleid: z.object({
    jongeren: z.enum(['zeer offensief', 'offensief', 'neutraal'], { required_error: "Kies een risicoprofiel." }),
    middelbare: z.enum(['offensief', 'neutraal', 'defensief'], { required_error: "Kies een risicoprofiel." }),
    ouderen: z.enum(['neutraal', 'defensief', 'zeer defensief'], { required_error: "Kies een risicoprofiel." }),
  }),
  communicatieBeleid: z.object({
    kanaal: z.enum(['digitaal', 'post', 'gemengd'], { required_error: "Kies een communicatiekanaal." }),
    begeleiding: z.enum(['veel', 'weinig'], { required_error: "Kies een niveau van begeleiding." }),
    personalisatie: z.enum(['veel', 'weinig'], { required_error: "Kies een mate van personalisatie." }),
  }),
});

export default function SetupScreen() {
  const { gameState, setFundSettings } = useGame();
  const [initialReport, setInitialReport] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("opdracht");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      financieleOpzet: {
        regeling: 'SPR',
        premie: 18,
        pensioenDoelstelling: 'neutraal',
        langlevenRisico: 'collectief',
        schommelingen: 'gespreid',
      },
      risicoBeleid: {
        jongeren: 'offensief',
        middelbare: 'neutraal',
        ouderen: 'defensief',
      },
      communicatieBeleid: {
        kanaal: 'digitaal',
        begeleiding: 'weinig',
        personalisatie: 'weinig',
      },
    },
  });

  useEffect(() => {
    async function fetchReport() {
      const result = await getInitialReportAction(gameState.scenarioMode);
      if (result.success) {
        setInitialReport(result.data);
      } else {
        setError(result.error);
      }
      setIsLoading(false);
    }
    fetchReport();
  }, [gameState.scenarioMode]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    setFundSettings(values);
  }

  const isTabInvalid = (tabName: keyof z.infer<typeof formSchema> | 'opdracht') => {
    if (tabName === 'opdracht') return false;
    const errors = form.formState.errors[tabName];
    return !!errors;
  }

  const renderTabTrigger = (value: string, label: string) => (
    <TabsTrigger value={value} className="relative">
      {label}
      {(isTabInvalid(value as any)) && <AlertCircle className="absolute -top-1 -right-1 h-4 w-4 text-destructive" />}
    </TabsTrigger>
  );

  return (
    <GameLayout title="Ronde 1: Voorbereiding" subtitle="Stel de fundering van het pensioenfonds vast.">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          {renderTabTrigger("opdracht", "Opdracht")}
          {renderTabTrigger("financieel", "Financiële Opzet")}
          {renderTabTrigger("risico", "Risicobeleid")}
          {renderTabTrigger("communicatie", "Communicatie")}
        </TabsList>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <TabsContent value="opdracht">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Opdrachtaanvaarding Sociale Partners</CardTitle>
                  <CardDescription>Dit is de formele opdracht voor het komende jaar.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-muted-foreground">
                  <p>Aan het bestuur van Pensioenfonds voor de koekebakkers,</p>
                  <p>Middels dit schrijven verzoeken wij u, als sociale partners, de pensioenregeling voor de sector uit te voeren conform de nieuwe Wet Toekomst Pensioenen. De doelstelling is het realiseren van een adequaat en toekomstbestendig pensioen voor alle deelnemers.</p>
                  <p>Wij verwachten van het bestuur dat er een zorgvuldige en transparante afweging wordt gemaakt bij het inrichten van de regeling. De focus dient te liggen op een evenwichtige risicoverdeling, duidelijke communicatie en een kostenefficiënte uitvoering.</p>
                  <p>Uw opdracht omvat het vaststellen van de financiële opzet, het bepalen van een passend beleggingsbeleid gebaseerd op de risicohouding van de deelnemerspopulatie, en het inrichten van een effectief communicatiebeleid.</p>
                  <p>Wij hebben vertrouwen in uw expertise en zien de uitwerking van de plannen met belangstelling tegemoet.</p>
                  <p>Met vriendelijke groet,<br />De Sociale Partners</p>
                  <div className="flex justify-end pt-4">
                    <Button onClick={() => setActiveTab('financieel')}>Start met Inrichten</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="financieel">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Financiële Opzet</CardTitle>
                  <CardDescription>Maak hier de fundamentele keuzes voor de financiële structuur van het fonds.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  <FormField control={form.control} name="financieleOpzet.regeling" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel>Solidaire (SPR) of Flexibele (FPR) Premieregeling?</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                          <FormItem><FormControl><RadioGroupItem value="SPR" /></FormControl><FormLabel className="font-normal pl-2">SPR</FormLabel></FormItem>
                          <FormItem><FormControl><RadioGroupItem value="FPR" /></FormControl><FormLabel className="font-normal pl-2">FPR</FormLabel></FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>SPR biedt meer collectiviteit en risicodeling, FPR geeft meer individuele keuzevrijheid.</FormDescription>
                       <FormMessage />
                    </FormItem>
                  )}/>
                   <FormField
                    control={form.control}
                    name="financieleOpzet.premie"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Premiepercentage ({field.value}%)</FormLabel>
                        <FormControl>
                          <Slider
                            min={5}
                            max={30}
                            step={1}
                            value={[field.value]}
                            onValueChange={(value) => field.onChange(value[0])}
                          />
                        </FormControl>
                        <FormDescription>
                          Kies het premiepercentage van de pensioengrondslag (tussen 5% en de wettelijke max. van 30%).
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField control={form.control} name="financieleOpzet.pensioenDoelstelling" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel>Pensioendoelstelling</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                           <FormItem><FormControl><RadioGroupItem value="ambitieus" /></FormControl><FormLabel className="font-normal pl-2">Ambitieus</FormLabel></FormItem>
                           <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                           <FormItem><FormControl><RadioGroupItem value="voorzichtig" /></FormControl><FormLabel className="font-normal pl-2">Voorzichtig</FormLabel></FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>Een ambitieuze doelstelling vereist meer risico, een voorzichtige doelstelling biedt meer zekerheid.</FormDescription>
                       <FormMessage />
                    </FormItem>
                  )}/>
                   <FormField control={form.control} name="financieleOpzet.langlevenRisico" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel>Aanpak Langlevenrisico</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                           <FormItem><FormControl><RadioGroupItem value="collectief" /></FormControl><FormLabel className="font-normal pl-2">Collectief delen</FormLabel></FormItem>
                           <FormItem><FormControl><RadioGroupItem value="individueel" /></FormControl><FormLabel className="font-normal pl-2">Individueel dragen</FormLabel></FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>Bij collectief delen wordt het risico van ouder worden dan verwacht gedeeld. Bij individueel dragen is uw uitkering lager als u (en anderen) ouder wordt dan verwacht.</FormDescription>
                       <FormMessage />
                    </FormItem>
                  )}/>
                  <FormField control={form.control} name="financieleOpzet.schommelingen" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel>Aanpak Schommelingen in de uitkeringsfase</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                           <FormItem><FormControl><RadioGroupItem value="gespreid" /></FormControl><FormLabel className="font-normal pl-2">Spreiden over tijd</FormLabel></FormItem>
                           <FormItem><FormControl><RadioGroupItem value="individueel" /></FormControl><FormLabel className="font-normal pl-2">Direct verwerken</FormLabel></FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>Spreiden leidt tot een stabielere uitkering. Direct verwerken betekent dat uw uitkering jaarlijks meer kan schommelen, zowel omhoog als omlaag.</FormDescription>
                       <FormMessage />
                    </FormItem>
                  )}/>
                  <div className="flex justify-end mt-4">
                    <Button onClick={() => setActiveTab('risico')}>Volgende Stap</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="risico">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Risicohouding & Beleggingsbeleid</CardTitle>
                  <CardDescription>Bepaal het beleggingsbeleid op basis van de risicohouding van de deelnemers.</CardDescription>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <h3 className="text-base font-semibold">Analyse Risicohouding</h3>
                        {isLoading && <Loader text={gameState.scenarioMode === 'AI' ? "AI-rapport wordt gegenereerd..." : "Rapport wordt geladen..."} />}
                        {error && <p className="text-destructive">{error}</p>}
                        {initialReport && <div className="p-4 border rounded-lg bg-background/50 max-h-[60vh] overflow-y-auto"><MarkdownReport content={initialReport} /></div>}
                    </div>
                    <div className="space-y-8">
                        <h3 className="text-base font-semibold">Beleggingsmix per Leeftijdscohort</h3>
                        <FormField control={form.control} name="risicoBeleid.jongeren" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Jongere deelnemers (20-35 jaar)</FormLabel>
                                 <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal pl-2">Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Een hoger risico kan op lange termijn meer rendement opleveren, maar kent ook grotere schommelingen.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="risicoBeleid.middelbare" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Middelbare deelnemers (36-55 jaar)</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal pl-2">Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal pl-2">Defensief</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Een gebalanceerde aanpak tussen groei en het beschermen van het opgebouwde vermogen.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="risicoBeleid.ouderen" render={({ field }) => (
                           <FormItem>
                                <FormLabel>Oudere deelnemers (56+ jaar)</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal pl-2">Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Defensief</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Prioriteit ligt bij het behouden van vermogen en het zekerstellen van een stabiele uitkering.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                         <div className="flex justify-end mt-4">
                            <Button onClick={() => setActiveTab('communicatie')}>Volgende Stap</Button>
                        </div>
                    </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="communicatie">
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold">Communicatiebeleid</CardTitle>
                        <CardDescription>Hoe communiceert het fonds met deelnemers en werkgevers? De keuzes beïnvloeden de kosten per deelnemer.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                         <FormField control={form.control} name="communicatieBeleid.kanaal" render={({ field }) => (
                           <FormItem>
                                <FormLabel>Primair Communicatiekanaal</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="digitaal" /></FormControl><FormLabel className="font-normal pl-2">Digitaal (€1 p.d. p.j.)</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="gemengd" /></FormControl><FormLabel className="font-normal pl-2">Gemengd (€3 p.d. p.j.)</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="post" /></FormControl><FormLabel className="font-normal pl-2">Post (€5 p.d. p.j.)</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>De kanaalkeuze heeft invloed op de kosten en het bereik van uw communicatie.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="communicatieBeleid.begeleiding" render={({ field }) => (
                           <FormItem>
                                <FormLabel>Mate van begeleiding</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="weinig" /></FormControl><FormLabel className="font-normal pl-2">Basis (+€2 p.d. p.j.)</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="veel" /></FormControl><FormLabel className="font-normal pl-2">Uitgebreid (+€10 p.d. p.j.)</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>De mate van proactieve hulp en tools die u aanbiedt. Meer begeleiding kan leiden tot betere keuzes door deelnemers.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="communicatieBeleid.personalisatie" render={({ field }) => (
                           <FormItem>
                                <FormLabel>Mate van personalisatie</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                                    <FormItem><FormControl><RadioGroupItem value="weinig" /></FormControl><FormLabel className="font-normal pl-2">Standaard (+€1 p.d. p.j.)</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="veel" /></FormControl><FormLabel className="font-normal pl-2">Gepersonaliseerd (+€8 p.d. p.j.)</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Communicatie op maat verhoogt de relevantie en betrokkenheid, maar ook de kosten.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <div className="flex justify-end pt-8">
                          <Button type="submit">
                            Instellingen Afronden en Starten
                          </Button>
                        </div>
                    </CardContent>
                 </Card>
            </TabsContent>
          </form>
        </Form>
      </Tabs>
    </GameLayout>
  );
}
