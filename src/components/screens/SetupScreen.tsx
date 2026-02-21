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
    pensioenDoelstelling: z.enum(['zeer voorzichtig', 'voorzichtig', 'neutraal', 'ambitieus', 'zeer ambitieus'], { required_error: "Kies een doelstelling." }),
    langlevenRisico: z.enum(['collectief', 'individueel'], { required_error: "Kies een aanpak voor langlevenrisico." }),
    schommelingen: z.enum(['gespreid', 'individueel'], { required_error: "Kies een aanpak voor schommelingen." }),
  }),
  risicoBeleid: z.object({
    jongeren: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
    middelbare: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
    ouderen: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
  }),
  communicatieBeleid: z.object({
    kanaal: z.enum(['digitaal', 'post', 'gemengd'], { required_error: "Kies een communicatiekanaal." }),
    begeleiding: z.enum(['geen', 'weinig', 'basis', 'veel', 'zeer veel'], { required_error: "Kies een niveau van begeleiding." }),
    personalisatie: z.enum(['geen', 'weinig', 'basis', 'veel', 'zeer veel'], { required_error: "Kies een mate van personalisatie." }),
  }),
});

const RadioCard = ({ value, label, description, children }: { value: string, label: string, description: string, children: React.ReactNode }) => (
    <FormItem>
        <div className="flex items-center space-x-2">
            <FormControl>{children}</FormControl>
            <FormLabel htmlFor={value} className="font-semibold flex-1 cursor-pointer">{label}</FormLabel>
        </div>
        <FormDescription className="pl-6">{description}</FormDescription>
    </FormItem>
);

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
        begeleiding: 'basis',
        personalisatie: 'basis',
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
                      <FormLabel className="text-base font-semibold">Solidaire (SPR) of Flexibele (FPR) Premieregeling?</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                           <RadioCard value="SPR" label="Solidaire Premieregeling (SPR)" description="Voordeel: Risico's (zoals beleggings- en langlevenrisico) worden collectief gedeeld. Dit zorgt voor meer stabiliteit. Nadeel: Minder individuele keuzevrijheid voor de deelnemer.">
                                <RadioGroupItem value="SPR" id="SPR" />
                           </RadioCard>
                           <RadioCard value="FPR" label="Flexibele Premieregeling (FPR)" description="Voordeel: Deelnemers hebben meer eigen keuzes, bv. over beleggingsprofiel. Nadeel: Deelnemers dragen meer individueel risico, wat kan leiden tot grotere schommelingen in het pensioenresultaat.">
                                <RadioGroupItem value="FPR" id="FPR" />
                           </RadioCard>
                        </RadioGroup>
                      </FormControl>
                       <FormMessage />
                    </FormItem>
                  )}/>
                   <FormField
                    control={form.control}
                    name="financieleOpzet.premie"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="text-base font-semibold">Premiepercentage ({field.value}%)</FormLabel>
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
                          Kies het premiepercentage van de pensioengrondslag. Voordeel van hoog: snellere vermogensopbouw. Nadeel: hogere lasten voor werkgever en werknemer.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField control={form.control} name="financieleOpzet.pensioenDoelstelling" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Pensioendoelstelling</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                            <RadioCard value="zeer voorzichtig" label="1. Zeer Voorzichtig" description="Voordeel: Maximale zekerheid en een zeer stabiele uitkering. Nadeel: Zeer laag verwacht pensioenresultaat. Potentiële koopkrachtdaling door inflatie.">
                                <RadioGroupItem value="zeer voorzichtig" id="pd-1" />
                            </RadioCard>
                            <RadioCard value="voorzichtig" label="2. Voorzichtig" description="Voordeel: Hoge mate van zekerheid. Nadeel: Laag verwacht rendement, beperkte kans op een hoger pensioen.">
                                <RadioGroupItem value="voorzichtig" id="pd-2" />
                            </RadioCard>
                             <RadioCard value="neutraal" label="3. Neutraal" description="Voordeel: Balans tussen zekerheid en rendement. Nadeel: Geen maximale zekerheid, maar ook geen maximaal rendementspotentieel.">
                                <RadioGroupItem value="neutraal" id="pd-3" />
                            </RadioCard>
                             <RadioCard value="ambitieus" label="4. Ambitieus" description="Voordeel: Hoger verwacht pensioen door meer beleggingsrisico. Nadeel: Minder zekerheid en grotere kans op schommelingen.">
                                <RadioGroupItem value="ambitieus" id="pd-4" />
                            </RadioCard>
                            <RadioCard value="zeer ambitieus" label="5. Zeer Ambitieus" description="Voordeel: Maximaal potentieel rendement. Nadeel: Zeer hoge onzekerheid en kans op forse tegenvallers.">
                                <RadioGroupItem value="zeer ambitieus" id="pd-5" />
                            </RadioCard>
                        </RadioGroup>
                      </FormControl>
                       <FormMessage />
                    </FormItem>
                  )}/>
                   <FormField control={form.control} name="financieleOpzet.langlevenRisico" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Aanpak Langlevenrisico</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                           <RadioCard value="collectief" label="Collectief Delen" description="Voordeel: Bescherming voor alle deelnemers; niemand heeft 'pech' bij een lang leven. Zorgt voor solidariteit en voorspelbaarheid. Nadeel: Individuen die korter leven, dragen bij aan de uitkering van langlevenden.">
                                <RadioGroupItem value="collectief" id="ll-1" />
                           </RadioCard>
                           <RadioCard value="individueel" label="Individueel Dragen" description="Voordeel: Potentieel hogere startuitkering. Deelnemers die korter leven 'subsidiëren' anderen niet. Nadeel: Uitkering kan lager worden als de levensverwachting stijgt; het risico ligt volledig bij de individu.">
                                <RadioGroupItem value="individueel" id="ll-2" />
                           </RadioCard>
                        </RadioGroup>
                      </FormControl>
                       <FormMessage />
                    </FormItem>
                  )}/>
                  <FormField control={form.control} name="financieleOpzet.schommelingen" render={({ field }) => (
                     <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Aanpak Schommelingen (Uitkeringsfase)</FormLabel>
                      <FormControl>
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                           <RadioCard value="gespreid" label="Spreiden over Tijd" description="Voordeel: Zorgt voor een veel stabielere en voorspelbare pensioenuitkering. Beschermt tegen plotselinge marktdalingen. Nadeel: Meevallers worden ook uitgesmeerd; de uitkering stijgt minder snel bij een plotselinge marktstijging.">
                                <RadioGroupItem value="gespreid" id="sc-1" />
                           </RadioCard>
                           <RadioCard value="individueel" label="Direct Verwerken" description="Voordeel: U profiteert direct en volledig van beleggingsmeevallers via een hogere uitkering. Nadeel: U voelt ook direct de pijn van tegenvallers; de uitkering kan fors dalen.">
                                <RadioGroupItem value="individueel" id="sc-2" />
                           </RadioCard>
                        </RadioGroup>
                      </FormControl>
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
                                 <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-x-4 gap-y-2">
                                    <FormItem><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal pl-2">Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal pl-2">Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Offensief</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Een hoger risico kan op lange termijn meer rendement opleveren, maar kent ook grotere schommelingen.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="risicoBeleid.middelbare" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Middelbare deelnemers (36-55 jaar)</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-x-4 gap-y-2">
                                    <FormItem><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal pl-2">Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal pl-2">Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Offensief</FormLabel></FormItem>
                                </RadioGroup>
                                <FormDescription>Een gebalanceerde aanpak tussen groei en het beschermen van het opgebouwde vermogen.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="risicoBeleid.ouderen" render={({ field }) => (
                           <FormItem>
                                <FormLabel>Oudere deelnemers (56+ jaar)</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-x-4 gap-y-2">
                                    <FormItem><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal pl-2">Defensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal pl-2">Neutraal</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal pl-2">Offensief</FormLabel></FormItem>
                                    <FormItem><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal pl-2">Zeer Offensief</FormLabel></FormItem>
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
                                <FormLabel className="text-base font-semibold">Primair Communicatiekanaal</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                                    <RadioCard value="post" label="Post" description="Voordeel: Bereikt iedereen, ook niet-digitale deelnemers. Nadeel: Hoge kosten (€5 p.d.p.j.), traag en niet interactief.">
                                        <RadioGroupItem value="post" id="ch-1" />
                                    </RadioCard>
                                     <RadioCard value="gemengd" label="Gemengd" description="Voordeel: Goede balans tussen bereik en kosten. Nadeel: Complexer beheer (€3 p.d.p.j.).">
                                        <RadioGroupItem value="gemengd" id="ch-2" />
                                    </RadioCard>
                                    <RadioCard value="digitaal" label="Digitaal" description="Voordeel: Lage kosten (€1 p.d.p.j.), snel en interactief. Nadeel: Bereikt mogelijk niet alle (oudere) deelnemers.">
                                        <RadioGroupItem value="digitaal" id="ch-3" />
                                    </RadioCard>
                                </RadioGroup>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="communicatieBeleid.begeleiding" render={({ field }) => (
                           <FormItem>
                                <FormLabel className="text-base font-semibold">Mate van begeleiding</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                                     <RadioCard value="geen" label="1. Geen" description="Minimaal, alleen wettelijk verplicht. Voordeel: Laagste kosten (+€0). Nadeel: Deelnemers staan er alleen voor, kans op suboptimale keuzes.">
                                        <RadioGroupItem value="geen" id="bg-1" />
                                    </RadioCard>
                                    <RadioCard value="weinig" label="2. Weinig" description="Reactief, basisinformatie op website/portaal. Voordeel: Lage kosten (+€2). Nadeel: Weinig proactieve hulp.">
                                        <RadioGroupItem value="weinig" id="bg-2" />
                                    </RadioCard>
                                    <RadioCard value="basis" label="3. Basis" description="Enkele standaard rekentools en keuzehulpen. Voordeel: Goede balans kosten/baten (+€5). Nadeel: Niet voor elke situatie een oplossing.">
                                        <RadioGroupItem value="basis" id="bg-3" />
                                    </RadioCard>
                                    <RadioCard value="veel" label="4. Veel" description="Proactieve begeleiding, workshops en webinars. Voordeel: Deelnemers worden goed ondersteund. Nadeel: Hogere kosten (+€10).">
                                        <RadioGroupItem value="veel" id="bg-4" />
                                    </RadioCard>
                                    <RadioCard value="zeer veel" label="5. Zeer veel" description="Inclusief toegang tot persoonlijk advies. Voordeel: Maximale ondersteuning. Nadeel: Zeer hoge kosten (+€25).">
                                        <RadioGroupItem value="zeer veel" id="bg-5" />
                                    </RadioCard>
                                </RadioGroup>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="communicatieBeleid.personalisatie" render={({ field }) => (
                           <FormItem>
                                <FormLabel className="text-base font-semibold">Mate van personalisatie</FormLabel>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-2">
                                     <RadioCard value="geen" label="1. Geen" description="Iedereen ontvangt exact dezelfde, generieke informatie. Voordeel: Laagste kosten (+€0). Nadeel: Lage relevantie en betrokkenheid.">
                                        <RadioGroupItem value="geen" id="ps-1" />
                                    </RadioCard>
                                     <RadioCard value="weinig" label="2. Weinig" description="Segmentatie op leeftijdscategorie. Voordeel: Iets relevanter, lage extra kosten (+€1). Nadeel: Nog steeds erg algemeen.">
                                        <RadioGroupItem value="weinig" id="ps-2" />
                                    </RadioCard>
                                    <RadioCard value="basis" label="3. Basis" description="Informatie afgestemd op risicoprofiel en opgebouwd vermogen. Voordeel: Goede balans tussen relevantie en kosten (+€4). Nadeel: Mist diepere context.">
                                        <RadioGroupItem value="basis" id="ps-3" />
                                    </RadioCard>
                                    <RadioCard value="veel" label="4. Veel" description="Communicatie gebaseerd op portaalgedrag en levensgebeurtenissen. Voordeel: Zeer relevant en 'to-the-point'. Nadeel: Hogere kosten en complexiteit (+€8).">
                                        <RadioGroupItem value="veel" id="ps-4" />
                                    </RadioCard>
                                    <RadioCard value="zeer veel" label="5. Zeer veel" description="Hyper-personalisatie met individuele projecties en scenario's. Voordeel: Maximale impact. Nadeel: Zeer kostbaar en technisch complex (+€15).">
                                        <RadioGroupItem value="zeer veel" id="ps-5" />
                                    </RadioCard>
                                </RadioGroup>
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
