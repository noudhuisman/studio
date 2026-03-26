
"use client"

import React, { useEffect, useState, useRef, useMemo } from 'react';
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
import { AlertCircle, Lightbulb, History, FileText, ArrowRight, Plus, Minus, Info, ShieldAlert } from 'lucide-react';
import { Slider } from '../ui/slider';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { JargonBuster } from '../ui/jargon';
import { GLOSSARY } from '@/lib/glossary';
import ConsensusControl from '../ConsensusControl';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Textarea } from '../ui/textarea';

const formSchema = z.object({
  financieleOpzet: z.object({
    regeling: z.enum(['SPR', 'FPR'], { required_error: "Kies een regeling." }),
    premie: z.number({ required_error: "Stel een premiepercentage in."}).min(5, "Premie moet minimaal 5% zijn.").max(30, "Premie mag maximaal 30% zijn."),
    pensioenAmbitie: z.enum(['voorzichtig', 'neutraal', 'ambitieus'], { required_error: "Kies een ambitie." }),
    ambitieTekst: z.string().min(10, "Beschrijf uw ambitie in minimaal 10 tekens."),
    langlevenRisico: z.enum(['collectief', 'individueel'], { required_error: "Kies een aanpak voor langlevenrisico." }),
    schommelingen: z.enum(['gespreid', 'individueel'], { required_error: "Kies een aanpak voor schommelingen." }),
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

interface ControlSliderProps {
    value: number;
    onChange: (val: number) => void;
    min: number;
    max: number;
    step?: number;
    disabled?: boolean;
    suffix?: string;
}

function ControlSlider({ value, onChange, min, max, step = 1, disabled, suffix = "" }: ControlSliderProps) {
    return (
        <div className="flex items-center gap-4">
            <Button 
                type="button" 
                variant="outline" 
                size="icon" 
                className="h-8 w-8 shrink-0" 
                onClick={() => onChange(Math.max(min, value - step))}
                disabled={disabled || value <= min}
            >
                <Minus className="h-4 w-4" />
            </Button>
            <div className="flex-1 space-y-2">
                <Slider
                    min={min}
                    max={max}
                    step={step}
                    value={[value]}
                    onValueChange={(vals) => onChange(vals[0])}
                    disabled={disabled}
                />
            </div>
            <Button 
                type="button" 
                variant="outline" 
                size="icon" 
                className="h-8 w-8 shrink-0" 
                onClick={() => onChange(Math.min(max, value + step))}
                disabled={disabled || value >= max}
            >
                <Plus className="h-4 w-4" />
            </Button>
            <div className="w-12 text-right font-mono font-bold text-sm">
                {value}{suffix}
            </div>
        </div>
    );
}

export default function SetupScreen() {
  const { gameState, setFundSettings, updatePendingDecision } = useGame();
  const [initialReport, setInitialReport] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("financieel");
  const [showIntro, setShowIntro] = useState(true);
  const { toast } = useToast();
  const isUpdatingFromSync = useRef(false);

  const isReviewMode = gameState.viewingRound !== null;

  // Defensive check for pendingDecision to ensure it matches FundSettings shape and is not a string from a later round
  const validatedPendingDecision = useMemo(() => {
    const pd = gameState.pendingDecision;
    if (pd && typeof pd === 'object' && !Array.isArray(pd) && pd.financieleOpzet) {
        return pd;
    }
    return null;
  }, [gameState.pendingDecision]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: gameState.fundSettings || validatedPendingDecision || {
      financieleOpzet: {
        regeling: 'SPR',
        premie: 18,
        pensioenAmbitie: 'neutraal',
        ambitieTekst: "",
        langlevenRisico: 'collectief',
        schommelingen: 'gespreid',
        beschermingsRendementPercentage: 50,
      },
      risicoBeleid: {
        jongeren: 'neutraal',
        middelbare: 'neutraal',
        ouderen: 'neutraal',
      },
      communicatieBeleid: {
        kanaal: 'gemengd',
        begeleiding: 'basis',
        personalisatie: 'basis',
      },
    }
  });

  useEffect(() => {
    if (!showIntro) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [showIntro]);

  useEffect(() => {
    const sourceData = isReviewMode ? gameState.fundSettings : validatedPendingDecision;
    if (sourceData) {
        const currentValsStr = JSON.stringify(form.getValues());
        const remoteValsStr = JSON.stringify(sourceData);
        
        if (currentValsStr !== remoteValsStr) {
            isUpdatingFromSync.current = true;
            form.reset(sourceData);
            setTimeout(() => { isUpdatingFromSync.current = false; }, 100);
        }
    }
  }, [validatedPendingDecision, gameState.fundSettings, isReviewMode, form]);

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
        pensioenAmbitie: 'neutraal' as const,
        ambitieTekst: "Een stabiel en koopkrachtig pensioen door een evenwichtige verdeling van rendement en bescherming.",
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
      description: "Een gebalanceerd voorstel is voor u ingevuld."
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

  const disabledReason = useMemo(() => {
    if (form.formState.isValid) return undefined;
    if (isTabInvalid('financieel')) return "Check tabblad Financiële Opzet (min. 10 tekens ambitie)";
    if (isTabInvalid('risico')) return "Maak keuzes op tabblad Risicobeleid";
    if (isTabInvalid('communicatie')) return "Maak keuzes op tabblad Communicatie";
    return "Inrichting is nog incompleet";
  }, [form.formState.isValid, form.formState.errors]);

  if (showIntro && !isReviewMode) {
    return (
        <GameLayout title="Ronde 1: Voorbereiding" subtitle="U bent aangesteld als bestuur.">
            <div className="flex flex-col items-center py-4 md:py-6">
                <Card className="w-full max-w-2xl border-primary/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                    <CardHeader className="bg-primary/5 py-4 border-b text-center">
                        <div className="flex justify-center mb-2">
                            <div className="p-2 rounded-full bg-primary/10 text-primary">
                                <FileText className="h-8 w-8" />
                            </div>
                        </div>
                        <CardDescription className="text-primary font-black uppercase tracking-[0.2em] text-[10px] mb-1">Ronde 1: Opdracht</CardDescription>
                        <CardTitle className="text-xl md:text-2xl font-black tracking-tight">Opdrachtaanvaarding Sociale Partners</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6 pb-6 space-y-4 text-sm text-muted-foreground leading-relaxed px-6 md:px-10">
                        <p className="font-bold text-foreground">Aan het bestuur van Pensioenfonds voor de koekebakkers,</p>
                        <p>Middels dit schrijven verzoeken wij u de pensioenregeling voor de sector uit te voeren conform de nieuwe Wet Toekomst Pensioenen. De doelstelling is het realiseren van een adequaat en toekomstbestendig pensioen voor alle deelnemers.</p>
                        <p>Wij verwachten van het bestuur dat er een zorgvuldige en transparante afweging wordt gemaakt bij het inrichten van de regeling. De focus dient te liggen op een evenwichtige risicoverdeling en duidelijke communicatie.</p>
                        <p className="italic">Met vriendelijke groet,<br /><span className="font-bold text-foreground">De Sociale Partners</span></p>
                        
                        <div className="flex justify-center pt-4">
                            <Button size="lg" onClick={() => setShowIntro(false)} className="w-full md:w-auto px-10 h-12 text-lg font-black shadow-xl hover:scale-[1.02] transition-transform">
                                Start met Inrichten <ArrowRight className="ml-2 h-5 w-5" />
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
                    <CardDescription>Maak hier de fundamentele keuzes voor de financiële structuur van het fonds.</CardDescription>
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
                                        <FormDescription>Voordeel: Risico's (zoals beleggings- en langlevenrisico) worden collectief gedeeld. Dit zorgt voor meer stabiliteit. Nadeel: Minder individuele keuzevrijheid voor de deelnemer.</FormDescription>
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
                                        <FormDescription>Voordeel: Deelnemers hebben meer eigen keuzes, bv. over beleggingsprofiel. Nadeel: Deelnemers dragen meer individueel risico, wat kan leiden tot grotere schommelingen.</FormDescription>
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
                            <FormLabel className="text-base font-semibold">Premiepercentage</FormLabel>
                            <FormControl>
                                <ControlSlider 
                                    min={5} 
                                    max={30} 
                                    value={field.value || 18} 
                                    onChange={field.onChange} 
                                    suffix="%" 
                                    disabled={isReviewMode} 
                                />
                            </FormControl>
                            <FormDescription>
                            Kies het premiepercentage van de pensioengrondslag. Voordeel van hoog: snellere vermogensopbouw. Nadeel: hogere lasten voor werkgever en werknemer.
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
                            <JargonBuster term="Doelstelling Renteafdekking" definition="Bepaalt welk deel van het rendement gereserveerd wordt om de pensioenuitkering te beschermen tegen schommelingen in de marktrente. Het overrendement is het positieve verschil tussen het werkelijke rendement en wat nodig is for deze bescherming.">
                                <FormLabel className="text-base font-semibold">Doelstelling Renteafdekking (%)</FormLabel>
                            </JargonBuster>
                            <FormControl>
                                <ControlSlider 
                                    min={0} 
                                    max={100} 
                                    step={5}
                                    value={field.value || 50} 
                                    onChange={field.onChange} 
                                    suffix="%" 
                                    disabled={isReviewMode} 
                                />
                            </FormControl>
                            <FormDescription>
                            Bepaal hoeveel % van de verplichtingen beschermd moet worden tegen renteschommelingen. Een hogere afdekking biedt meer stabiliteit, maar beperkt het potentieel voor overrendement.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <div className="space-y-6 pt-6 border-t">
                        <JargonBuster term="Pensioenambitie" definition={GLOSSARY.Pensioendoelstelling.definition}>
                            <h3 className="text-base font-semibold">Pensioenambitie</h3>
                        </JargonBuster>

                        <FormField control={form.control} name="financieleOpzet.ambitieTekst" render={({ field }) => (
                            <FormItem className="space-y-2">
                                <FormLabel className="text-sm font-semibold">Wat is in een zin de ambitie van het pensioenfonds voor de deelnemers?</FormLabel>
                                <FormControl>
                                    <Textarea 
                                        {...field} 
                                        placeholder="Bijv: Wij streven naar een stabiel en inflatiebestendig pensioen door collectieve risicodeling en duurzaam rendement."
                                        disabled={isReviewMode}
                                        className="resize-none h-20"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}/>

                        <FormField control={form.control} name="financieleOpzet.pensioenAmbitie" render={({ field }) => (
                            <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-semibold">Kies het ambitieniveau</FormLabel>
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
                                            <FormDescription>Balans tussen zekerheid en rendement. Middelweg in risicoprofiel.</FormDescription>
                                        </div>
                                    </FormItem>
                                    <FormItem className={cn(
                                        "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                        isReviewMode && "cursor-default opacity-80"
                                    )}>
                                        <FormControl><RadioGroupItem value="ambitieus" /></FormControl>
                                        <div className="space-y-1">
                                            <FormLabel className="font-semibold cursor-pointer">Ambitieus</FormLabel>
                                            <FormDescription>Focus op een hoog verwacht pensioen door meer beleggingsrisico te nemen.</FormDescription>
                                        </div>
                                    </FormItem>
                                </RadioGroup>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}/>
                    </div>

                    <FormField control={form.control} name="financieleOpzet.langlevenRisico" render={({ field }) => (
                        <FormItem className="space-y-3 pt-6 border-t">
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
                                        <FormDescription>Het delen van het langlevenrisico via de <strong>solidariteitsreserve</strong> en daarmee het collectief. Voordeel: Bescherming voor alle deelnemers; niemand heeft 'pech' bei een lang leven.</FormDescription>
                                    </div>
                            </FormItem>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="individueel" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Individueel Dragen</FormLabel>
                                        <FormDescription>Voordeel: Potentieel hogere startuitkering. Nadeel: Het risico op een tekort bei een langer leven ligt volledig bei het individu.</FormDescription>
                                    </div>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="financieleOpzet.schommelingen" render={({ field }) => (
                        <FormItem className="space-y-3 pt-6 border-t">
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
                                        <FormDescription>Zorgt for een stabielere uitkering. 
                                            <span className="block mt-1 text-destructive font-semibold text-[10px] flex items-center gap-1 uppercase">
                                                <Info className="h-3 w-3" /> Attentie AFM: Risico op een te rooskleurig beeld voor de deelnemer.
                                            </span>
                                        </FormDescription>
                                    </div>
                            </FormItem>
                            <FormItem className={cn(
                                "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                isReviewMode && "cursor-default opacity-80"
                            )}>
                                    <FormControl><RadioGroupItem value="individueel" /></FormControl>
                                    <div className="space-y-1">
                                        <FormLabel className="font-semibold cursor-pointer">Direct Verwerken</FormLabel>
                                        <FormDescription>Profiteer direct volledig van meevallers, maar voel ook direct de pijn van tegenvallers.</FormDescription>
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
                                                <FormDescription>Basisoverzicht op portaal.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="basis" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Basis</FormLabel>
                                                <FormDescription>Standaard rekentools en keuzehulpen.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="veel" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Veel</FormLabel>
                                                <FormDescription>Proactieve workshops en webinars.</FormDescription>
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
                                                <FormDescription>Standaard communicatie voor iedereen.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="basis" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Basis</FormLabel>
                                                <FormDescription>Segmentatie op basis van leeftijdscohorten.</FormDescription>
                                            </div>
                                        </FormItem>
                                        <FormItem className={cn(
                                            "flex items-start space-x-3 space-y-0 rounded-md border p-4 transition-colors hover:bg-muted/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary",
                                            isReviewMode && "cursor-default opacity-80"
                                        )}>
                                            <FormControl><RadioGroupItem value="veel" /></FormControl>
                                            <div className="space-y-1">
                                                <FormLabel className="font-semibold cursor-pointer">Veel</FormLabel>
                                                <FormDescription>Individuele benadering en persoonlijke check-ups.</FormDescription>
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
                                    <div className="space-y-4">
                                        {!form.formState.isValid && (
                                            <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive py-2 animate-in fade-in slide-in-from-bottom-1 duration-300">
                                                <ShieldAlert className="h-4 w-4" />
                                                <AlertTitle className="text-xs font-bold uppercase tracking-wider">Inrichting Incompleet</AlertTitle>
                                                <AlertDescription className="text-[11px] leading-snug">
                                                    U kunt pas akkoord geven als alle verplichte velden op <strong>alle drie de tabbladen</strong> (Financieel, Risico, Communicatie) zijn ingevuld. Check ook of de ambitie-zin minimaal 10 tekens lang is.
                                                </AlertDescription>
                                            </Alert>
                                        )}
                                        <ConsensusControl 
                                            onAllApproved={onAllApproved} 
                                            disabled={!form.formState.isValid} 
                                            disabledReason={disabledReason}
                                        />
                                    </div>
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
