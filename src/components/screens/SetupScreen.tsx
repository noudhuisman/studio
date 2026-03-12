
"use client"

import React, { useEffect, useState, useRef } from 'react';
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
import { AlertCircle, Lightbulb, History, FileText, ArrowRight } from 'lucide-react';
import { Slider } from '../ui/slider';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';
import ConsensusControl from '../ConsensusControl';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

const formSchema = z.object({
  financieleOpzet: z.object({
    regeling: z.enum(['SPR', 'FPR'], { required_error: "Kies een regeling." }),
    premie: z.number({ required_error: "Stel een premiepercentage in."}).min(5, "Premie moet minimaal 5% zijn.").max(30, "Premie mag maximaal 30% zijn."),
    pensioenDoelstelling: z.enum(['voorzichtig', 'neutraal', 'ambitieus'], { required_error: "Kies een doelstelling." }),
    langlevenRisico: z.enum(['collectief', 'individueel'], { required_error: "Kies een aanpak for langlevenrisico." }),
    schommelingen: z.enum(['gespreid', 'individueel'], { required_error: "Kies een aanpak for schommelingen." }),
    beschermingsRendementPercentage: z.number().min(0).max(100),
  }),
  risicoBeleid: z.object({
    jongeren: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
    middelbare: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
    ouderen: z.enum(['zeer defensief', 'defensief', 'neutraal', 'offensief', 'zeer offensief'], { required_error: "Kies een risicoprofiel." }),
  }),
  communicatieBeleid: z.object({
    kanaal: z.enum(['digitaal', 'post', 'gemengd'], { required_error: "Kies een communicatiekanaal." }),
    begeleiding: z.enum(['weinig', 'basis', 'veel'], { required_error: "Kies een niveau van begeleiding." }),
    personalisatie: z.enum(['weinig', 'basis', 'veel'], { required_error: "Kies een mate van personalisatie." }),
  }),
});

export default function SetupScreen() {
  const { gameState, setFundSettings, updatePendingDecision, setViewingRound } = useGame();
  const [initialReport, setInitialReport] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("financieel");
  const [showIntro, setShowIntro] = useState(true);
  const { toast } = useToast();
  const isUpdatingFromSync = useRef(false);

  const isReviewMode = gameState.viewingRound !== null;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: gameState.fundSettings || gameState.pendingDecision || {
      financieleOpzet: {
        premie: 18,
        beschermingsRendementPercentage: 50,
      }
    }
  });

  // Ensure page is at the top when switching from intro to setup
  useEffect(() => {
    if (!showIntro) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [showIntro]);

  // Sync from Global state (Review Mode uses fundSettings, Active Mode uses pendingDecision)
  useEffect(() => {
    const sourceData = isReviewMode ? gameState.fundSettings : gameState.pendingDecision;
    if (sourceData) {
        const currentValsStr = JSON.stringify(form.getValues());
        const remoteValsStr = JSON.stringify(sourceData);
        
        if (currentValsStr !== remoteValsStr) {
            isUpdatingFromSync.current = true;
            form.reset(sourceData);
            setTimeout(() => { isUpdatingFromSync.current = false; }, 100);
        }
    }
  }, [gameState.pendingDecision, gameState.fundSettings, isReviewMode, form]);

  // Sync to server only in Active Mode
  useEffect(() => {
    if (isReviewMode) return;
    const subscription = form.watch((value) => {
        if (!isUpdatingFromSync.current) {
            const currentGlobal = JSON.stringify(gameState.pendingDecision);
            const currentLocal = JSON.stringify(value);
            if (currentGlobal !== currentLocal) {
                updatePendingDecision(value);
            }
        }
    });
    return () => subscription.unsubscribe();
  }, [form.watch, updatePendingDecision, gameState.pendingDecision, isReviewMode]);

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

  function onAllApproved() {
    if (isReviewMode) return;
    setFundSettings(form.getValues());
  }

  const handleSuggest = () => {
    const suggested = {
      financieleOpzet: {
        regeling: 'SPR' as const,
        premie: 18,
        pensioenDoelstelling: 'neutraal' as const,
        langlevenRisico: 'collectief' as const,
        schommelingen: 'gespreid' as const,
        beschermingsRendementPercentage: 60,
      },
      risicoBeleid: {
        jongeren: 'offensief' as const,
        middelbare: 'neutraal' as const,
        ouderen: 'defensief' as const,
      },
      communicatieBeleid: {
        kanaal: 'gemengd' as const,
        begeleiding: 'basis' as const,
        personalisatie: 'basis' as const,
      },
    };
    isUpdatingFromSync.current = true;
    form.reset(suggested);
    updatePendingDecision(suggested);
    setTimeout(() => { isUpdatingFromSync.current = false; }, 100);
    
    toast({
      title: "Voorstel geladen",
      description: "Een gebalanceerd voorstel is for u ingevuld. U kunt dit nog naar wens aanpassen."
    });
  };

  const isTabInvalid = (tabName: keyof z.infer<typeof formSchema>) => {
    const errors = form.formState.errors[tabName];
    return !!errors;
  }

  const renderTabTrigger = (value: string, label: string) => (
    <TabsTrigger value={value} className="relative data-[state=active]:shadow-sm text-xs sm:text-sm px-2 sm:px-3">
      {label}
      {(isTabInvalid(value as any)) && <AlertCircle className="absolute -top-1 -right-1 h-4 w-4 text-destructive" />}
    </TabsTrigger>
  );

  if (showIntro && !isReviewMode) {
    return (
        <GameLayout title="Ronde 1: Voorbereiding" subtitle="U bent aangesteld als bestuur.">
            <div className="flex flex-col items-center py-4 md:py-12">
                <Card className="w-full max-w-3xl border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                    <CardHeader className="bg-primary/5 pb-8 border-b text-center">
                        <div className="flex justify-center mb-4">
                            <div className="p-3 rounded-full bg-primary/10 text-primary">
                                <FileText className="h-10 w-10" />
                            </div>
                        </div>
                        <CardDescription className="text-primary font-black uppercase tracking-[0.25em] text-xs mb-2">Ronde 1: Opdracht</CardDescription>
                        <CardTitle className="text-3xl font-black tracking-tight">Opdrachtaanvaarding Sociale Partners</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-10 pb-10 space-y-6 text-base text-muted-foreground leading-relaxed px-8 md:px-12">
                        <p className="font-bold text-foreground">Aan het bestuur van Pensioenfonds voor de koekebakkers,</p>
                        <p>Middels dit schrijven verzoeken wij u de pensioenregeling voor de sector uit te voeren conform de nieuwe Wet Toekomst Pensioenen. De doelstelling is het realiseren van een adequaat en toekomstbestendig pensioen voor alle deelnemers.</p>
                        <p>Wij verwachten van het bestuur dat er een zorgvuldige en transparante afweging wordt gemaakt bij het inrichten van de regeling. De focus dient te liggen op een evenwichtige risicoverdeling en duidelijke communicatie.</p>
                        <p>Uw opdracht omvat het vaststellen van de financiële opzet, het bepalen van een passend beleggingsbeleid en het inrichten van een effectief communicatiebeleid.</p>
                        <p className="italic">Met vriendelijke groet,<br /><span className="font-bold text-foreground">De Sociale Partners</span></p>
                        
                        <div className="flex justify-center pt-8">
                            <Button size="lg" onClick={() => setShowIntro(false)} className="w-full md:w-auto px-12 h-16 text-xl font-black shadow-xl hover:scale-[1.02] transition-transform">
                                Start met Inrichten <ArrowRight className="ml-2 h-6 w-6" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </GameLayout>
    );
  }

  return (
    <GameLayout title="Ronde 1: Voorbereiding" subtitle="Stel de fundering van het pensioenfonds vast.">
      <div className="space-y-6">
        {isReviewMode && (
            <Alert className="border-amber-500 bg-amber-50 text-amber-900">
                <History className="h-4 w-4 text-amber-600" />
                <AlertTitle className="font-bold">Review Modus: Ronde 1</AlertTitle>
                <AlertDescription>U bekijkt de initiële inrichting van het fonds. Aanpassingen zijn niet mogelijk.</AlertDescription>
            </Alert>
        )}

        {!isReviewMode && (
            <div className="flex justify-end mb-4">
                <Button variant="outline" onClick={handleSuggest}>
                <Lightbulb className="mr-2 h-4 w-4" />
                Doe een voorstel
                </Button>
            </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full animate-in fade-in duration-500">
            <TabsList className="grid w-full grid-cols-3 h-auto md:h-10">
            {renderTabTrigger("financieel", "Financiële Opzet")}
            {renderTabTrigger("risico", "Risicobeleid")}
            {renderTabTrigger("communicatie", "Communicatie")}
            </TabsList>
            <Form {...form}>
            <form>
                <TabsContent value="financieel">
                <Card>
                    <CardHeader>
                    <CardTitle className="text-lg font-semibold">Financiële Opzet</CardTitle>
                    <CardDescription>Maak hier de fundamentele keuzes for de financiële structuur van het fonds.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                    <FormField control={form.control} name="financieleOpzet.regeling" render={({ field }) => (
                        <FormItem className="space-y-3">
                        <JargonBuster term={GLOSSARY.Regeling.title} definition={GLOSSARY.Regeling.definition}>
                            <FormLabel className="text-base font-semibold">Solidaire (SPR) of Flexibele (FPR) Premieregeling?</FormLabel>
                        </JargonBuster>
                        <FormControl>
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl>
                                        <RadioGroupItem value="SPR" />
                                    </FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Solidaire Premieregeling (SPR)</FormLabel>
                                        <FormDescription>Voordeel: Risico's (zoals beleggings- en langlevenrisico) worden collectief gedeeld. Dit zorgt for meer stabiliteit. Nadeel: Minder individuele keuzevrijheid for de deelnemer.</FormDescription>
                                    </div>
                            </FormItem>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl>
                                        <RadioGroupItem value="FPR" />
                                    </FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Flexibele Premieregeling (FPR)</FormLabel>
                                        <FormDescription>Voordeel: Deelnemers hebben meer eigen keuzes, bv. over beleggingsprofiel. Nadeel: Deelnemers dragen meer individueel risico, wat kan leiden tot grotere schommelingen in het pensioenresultaat.</FormDescription>
                                    </div>
                            </FormItem>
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
                            <FormLabel className="text-base font-semibold">Premiepercentage ({field.value || '...'}%)</FormLabel>
                            <FormControl>
                            <Slider
                                min={5}
                                max={30}
                                step={1}
                                value={field.value !== undefined ? [field.value] : [18]}
                                onValueChange={(value) => field.onChange(value[0])}
                                className={cn(field.value === undefined && "opacity-50")}
                                disabled={isReviewMode}
                            />
                            </FormControl>
                            <FormDescription>
                            Kies het premiepercentage van de pensioengrondslag. Voordeel van hoog: snellere vermogensopbouw. Nadeel: hogere lasten for werkgever en werknemer.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    
                    <FormField
                        control={form.control}
                        name="financieleOpzet.beschermingsRendementPercentage"
                        render={({ field }) => (
                        <FormItem className="space-y-3">
                            <JargonBuster term={GLOSSARY.Rendementverdeling.title} definition={GLOSSARY.Rendementverdeling.definition}>
                            <FormLabel className="text-base font-semibold">Verdeling Totaalrendement</FormLabel>
                            </JargonBuster>
                            <div className="flex items-center justify-between text-xs font-semibold mb-1">
                                <JargonBuster term={GLOSSARY.Beschermingsrendement.title} definition={GLOSSARY.Beschermingsrendement.definition}>
                                    <span className="text-primary">Bescherming: {field.value}%</span>
                                </JargonBuster>
                                <JargonBuster term={GLOSSARY.Overrendement.title} definition={GLOSSARY.Overrendement.definition}>
                                    <span className="text-accent-foreground">Overrendement: {100 - (field.value || 0)}%</span>
                                </JargonBuster>
                            </div>
                            <FormControl>
                            <Slider
                                min={0}
                                max={100}
                                step={5}
                                value={[field.value || 50]}
                                onValueChange={(value) => field.onChange(value[0])}
                                disabled={isReviewMode}
                            />
                            </FormControl>
                            <FormDescription>
                            Bepaal hoeveel van het rendement wordt gebruikt for bescherming van de uitkering (stabiliteit) versus overrendement (potentieel for indexatie).
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField control={form.control} name="financieleOpzet.pensioenDoelstelling" render={({ field }) => (
                        <FormItem className="space-y-3">
                        <JargonBuster term={GLOSSARY.Pensioendoelstelling.title} definition={GLOSSARY.Pensioendoelstelling.definition}>
                            <FormLabel className="text-base font-semibold">Pensioendoelstelling</FormLabel>
                        </JargonBuster>
                        <FormControl>
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                                <FormItem className={cn(
                                    "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                    isReviewMode && "cursor-default opacity-80"
                                )}>
                                    <FormControl><RadioGroupItem value="voorzichtig" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Voorzichtig</FormLabel>
                                        <FormDescription>Hoge mate van zekerheid. Nadeel: Laag verwacht rendement, beperkte kans op een hoger pensioen.</FormDescription>
                                    </div>
                                </FormItem>
                                <FormItem className={cn(
                                    "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                    isReviewMode && "cursor-default opacity-80"
                                )}>
                                    <FormControl><RadioGroupItem value="neutraal" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Neutraal</FormLabel>
                                        <FormDescription>Balans tussen zekerheid en rendement. Nadeel: Geen maximale zekerheid, maar ook geen maximaal rendementspotentieel.</FormDescription>
                                    </div>
                                </FormItem>
                                <FormItem className={cn(
                                    "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                    isReviewMode && "cursor-default opacity-80"
                                )}>
                                    <FormControl><RadioGroupItem value="ambitieus" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Ambitieus</FormLabel>
                                        <FormDescription>Voordeel: Hoger verwacht pensioen door meer beleggingsrisico. Nadeel: Minder zekerheid en grotere kans op schommelingen.</FormDescription>
                                    </div>
                                </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="financieleOpzet.langlevenRisico" render={({ field }) => (
                        <FormItem className="space-y-3">
                        <JargonBuster term={GLOSSARY.Langlevenrisico.title} definition={GLOSSARY.Langlevenrisico.definition}>
                            <FormLabel className="text-base font-semibold">Aanpak Langlevenrisico</FormLabel>
                        </JargonBuster>
                        <FormControl>
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="collectief" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Collectief Delen</FormLabel>
                                        <FormDescription>Voordeel: Bescherming for alle deelnemers; niemand heeft 'pech' bij een lang leven. Zorgt for solidariteit en voorspelbaarheid. Nadeel: Individuen die korter leven, dragen bij aan de uitkering van langlevenden.</FormDescription>
                                    </div>
                            </FormItem>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="individueel" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Individueel Dragen</FormLabel>
                                        <FormDescription>Voordeel: Potentieel hogere startuitkering. Deelnemers die korter leven 'subsidiëren' others niet. Nadeel: Uitkering kan lager worden als de levensverwachting stijgt; het risico ligt volledig bij de individu.</FormDescription>
                                    </div>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="financieleOpzet.schommelingen" render={({ field }) => (
                        <FormItem className="space-y-3">
                        <JargonBuster term={GLOSSARY.Schommelingen.title} definition={GLOSSARY.Schommelingen.definition}>
                            <FormLabel className="text-base font-semibold">Aanpak Schommelingen (Uitkeringsfase)</FormLabel>
                        </JargonBuster>
                        <FormControl>
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="gespreid" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Spreiden over Tijd</FormLabel>
                                        <FormDescription>Voordeel: Zorgt for een veel stabielere en voorspelbare pensioenuitkering. Beschermt tegen plotselinge marktdalingen. Nadeel: Meevallers worden ook uitgesmeerd; de uitkering stijgt minder snel bij een plotselinge marktstijging.</FormDescription>
                                    </div>
                            </FormItem>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="individueel" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Direct Verwerken</FormLabel>
                                        <FormDescription>Voordeel: U profiteert direct en volledig van beleggingsmeevallers via een hogere uitkering. Nadeel: U voelt ook direct de pijn van tegenvallers; de uitkering kan fors dalen.</FormDescription>
                                    </div>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <div className="flex justify-end mt-4">
                        <Button type="button" onClick={() => setActiveTab('risico')}>Volgende Stap</Button>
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
                            <JargonBuster term={GLOSSARY.Risicohouding.title} definition={GLOSSARY.Risicohouding.definition}>
                            <h3 className="text-base font-semibold">Analyse Risicohouding</h3>
                            </JargonBuster>
                            {isLoading && <Loader text={gameState.scenarioMode === 'AI' ? "AI-rapport wordt gegenereerd..." : "Rapport wordt geladen..."} />}
                            {error && <p className="text-destructive">{error}</p>}
                            {initialReport && <div className="p-4 border rounded-lg bg-background/50 max-h-[60vh] overflow-y-auto"><MarkdownReport content={initialReport} /></div>}
                        </div>
                        <div className="space-y-8">
                            <JargonBuster term={GLOSSARY.Risicobeleid.title} definition={GLOSSARY.Risicobeleid.definition}>
                            <h3 className="text-base font-semibold">Beleggingsmix per Leeftijdscohort</h3>
                            </JargonBuster>
                            <FormField control={form.control} name="risicoBeleid.jongeren" render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormLabel>Jongere deelnemers (20-35 jaar)</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-wrap gap-x-4 gap-y-2" disabled={isReviewMode}>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal cursor-pointer">Neutraal</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Offensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Offensief</FormLabel></FormItem>
                                    </RadioGroup>
                                    <FormDescription>Een hoger risico kan op lange termijn meer rendement opleveren, maar kent ook grotere schommelingen.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name="risicoBeleid.middelbare" render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormLabel>Middelbare deelnemers (36-55 jaar)</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-wrap gap-x-4 gap-y-2" disabled={isReviewMode}>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal cursor-pointer">Neutraal</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Offensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Offensief</FormLabel></FormItem>
                                    </RadioGroup>
                                    <FormDescription>Een gebalanceerde aanpak tussen groei en het beschermen van het opgebouwde vermogen.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name="risicoBeleid.ouderen" render={({ field }) => (
                            <FormItem className="space-y-3">
                                    <FormLabel>Oudere deelnemers (56+ jaar)</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-wrap gap-x-4 gap-y-2" disabled={isReviewMode}>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="defensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Defensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="neutraal" /></FormControl><FormLabel className="font-normal cursor-pointer">Neutraal</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Offensief</FormLabel></FormItem>
                                        <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><RadioGroupItem value="zeer offensief" /></FormControl><FormLabel className="font-normal cursor-pointer">Zeer Offensief</FormLabel></FormItem>
                                    </RadioGroup>
                                    <FormDescription>Prioriteit ligt bij het behouden van vermogen en het zekerstellen van een stabiele uitkering.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <div className="flex justify-end mt-4">
                                <Button type="button" onClick={() => setActiveTab('communicatie')}>Volgende Stap</Button>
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
                            <FormItem className="space-y-3">
                                    <FormLabel className="text-base font-semibold">Primair Communicatiekanaal</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="post" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Post</FormLabel>
                                                <FormDescription>Bereikt iedereen, ook niet-digitale deelnemers.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="gemengd" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Gemengd</FormLabel>
                                                <FormDescription>Goede balans tussen bereik en kosten.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="digitaal" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Digitaal</FormLabel>
                                                <FormDescription>Lage kosten, snel en interactief.</FormDescription>
                                            </div>
                                        </FormItem>
                                    </RadioGroup>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name="communicatieBeleid.begeleiding" render={({ field }) => (
                            <FormItem className="space-y-3">
                                    <FormLabel className="text-base font-semibold">Mate van begeleiding</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="weinig" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Weinig</FormLabel>
                                                <FormDescription>Reactief, basisinformatie op website/portaal.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="basis" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Basis</FormLabel>
                                                <FormDescription>Enkele standaard rekentools en keuzehulpen.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="veel" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Veel</FormLabel>
                                                <FormDescription>Proactieve begeleiding, workshops en webinars.</FormDescription>
                                            </div>
                                        </FormItem>
                                    </RadioGroup>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            <FormField control={form.control} name="communicatieBeleid.personalisatie" render={({ field }) => (
                            <FormItem className="space-y-3">
                                    <FormLabel className="text-base font-semibold">Mate van personalisatie</FormLabel>
                                    <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2" disabled={isReviewMode}>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="weinig" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Weinig</FormLabel>
                                                <FormDescription>Segmentatie op leeftijdscategorie.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="basis" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Basis</FormLabel>
                                                <FormDescription>Informatie afgestemd op risicoprofiel en vermogen.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="veel" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Veel</FormLabel>
                                                <FormDescription>Communicatie gebaseerd op portaalgedrag.</FormDescription>
                                            </div>
                                        </FormItem>
                                    </RadioGroup>
                                    <FormMessage />
                                </FormItem>
                            )}/>
                            
                            <div className="mt-6">
                                {isReviewMode ? (
                                    <Button type="button" onClick={() => setViewingRound(null)} className="w-full bg-amber-600 hover:bg-amber-700">
                                        <History className="mr-2 h-4 w-4" /> Terug naar Actieve Ronde
                                    </Button>
                                ) : (
                                    <ConsensusControl 
                                        onAllApproved={onAllApproved} 
                                        disabled={!form.formState.isValid} 
                                    />
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </form>
            </Form>
        </Tabs>
      </div>
    </GameLayout>
  );
}
