
"use client"

import React, { useState, useMemo, useEffect } from 'react';
import { useGame } from '@/contexts/GameContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { AlertTriangle, Check, LayoutGrid, ArrowLeft } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';
import ConsensusControl from '../ConsensusControl';
import { cn } from '@/lib/utils';
import { GameLayout } from '../GameLayout';

const crisisDecisionOptions = [
    {
        title: "Communicatieve stilte",
        description: "We doen niets en wachten tot de storm overwaait. Voordeel: Geen paniek zaaien, geen speculatie voeden. Nadeel: Kan worden gezien als passief en onverantwoordelijk, wat leidt tot onrust en wantrouwen."
    },
    {
        title: "Intern memo aan medewerkers",
        description: "We sturen een korte, geruststellende notitie naar onze eigen medewerkers en het bestuur. Voordeel: Houdt interne stakeholders op de lijn. Nadeel: Lekt gegarandeerd uit en dekt de externe communicatiebehoefte niet."
    },
    {
        title: "Reactief statement voor pers en website",
        description: "We bereiden een verklaring voor die we publiceren als de media ons benadert. Voordeel: We hebben een antwoord klaar, maar zoeken niet de schijnwerpers op. Nadeel: We laten de regie over aan anderen; het frame kan al negatief zijn."
    },
    {
        title: "Proactieve persverklaring en online update",
        description: "We sturen een persbericht uit, updaten de website en social media met een duidelijke boodschap. Voordeel: We nemen de regie, tonen leiderschap en managen de informatiestroom. Nadeel: Plaatst het fonds vol in de schijnwerpers."
    },
    {
        title: "Volledige crisiscommunicatie modus",
        description: "We organiseren een persconferentie, openen een speciaal telefoonnummer en creëren een online 'war room' voor continue updates. Voordeel: Maximale transparantie en controle. Nadeel: Zeer kostbaar en kan de crisis groter doen lijken dan hij is."
    }
];

const COHORTS = ['Jongeren', 'Middengroep', 'Ouderen'];

// Helper to shuffle array
function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export default function CrisisScreen() {
    const { addHistoryEvent, advanceRound, updatePendingDecision, gameState, setLocalHideCrisis } = useGame();
    const [shuffledOptions, setShuffledOptions] = useState<any[]>([]);

    useEffect(() => {
        setShuffledOptions(shuffleArray(crisisDecisionOptions));
    }, []);
    
    const currentDecisions = useMemo(() => {
        if (typeof gameState.pendingDecision === 'object' && gameState.pendingDecision !== null) {
            return (gameState.pendingDecision as Record<string, string[]>);
        }
        return {};
    }, [gameState.pendingDecision]);

    const handleOptionToggle = (optionTitle: string, checked: boolean) => {
        const next = { ...currentDecisions };
        if (checked) {
            next[optionTitle] = [...COHORTS];
        } else {
            delete next[optionTitle];
        }
        updatePendingDecision(next);
    };

    const handleCohortToggle = (optionTitle: string, cohort: string) => {
        const existing = (currentDecisions[optionTitle] || []);
        if (!Array.isArray(existing)) return;

        const nextCohorts = existing.includes(cohort)
            ? existing.filter(c => c !== cohort)
            : [...existing, cohort];
        
        const next = { ...currentDecisions };
        if (nextCohorts.length === 0) {
            delete next[optionTitle];
        } else {
            next[optionTitle] = nextCohorts;
        }
        updatePendingDecision(next);
    };

    const handleConfirm = () => {
        if (Object.keys(currentDecisions).length === 0) return;
        
        const desc = Object.entries(currentDecisions)
            .map(([title, cohorts]) => `${title} (${Array.isArray(cohorts) ? cohorts.join(', ') : ''})`)
            .join('; ');

        addHistoryEvent({
            title: `Crisisbesluit: Invasie Groenland`,
            description: desc,
            type: 'decision'
        });
        advanceRound();
    }

    return (
        <GameLayout title="Ronde 7: WERELDNIEUWS" subtitle="Trump valt Groenland binnen">
            <div className="flex flex-col items-center py-4 md:py-6 gap-6 animate-in fade-in zoom-in-95 duration-500 max-w-4xl mx-auto">
                <Card className="border-destructive border-2 animate-urgent-glow shadow-xl w-full">
                    <CardHeader className="bg-destructive/5 py-4">
                        <div className="flex items-start gap-4">
                            <AlertTriangle className="h-10 w-10 text-destructive mt-1 animate-pulse shrink-0" />
                            <div className="flex-1">
                                <div className="flex justify-between items-start gap-4">
                                    <CardTitle className="text-lg md:text-xl font-bold text-destructive">CRISIS OP DE WERELDMARKT</CardTitle>
                                    <Button variant="outline" size="sm" onClick={() => setLocalHideCrisis(true)} className="shrink-0 h-7 text-[10px] border-destructive/20 text-destructive hover:bg-destructive/5">
                                        <ArrowLeft className="mr-1 h-3 w-3" /> Dashboard
                                    </Button>
                                </div>
                                <CardDescription className="text-foreground font-medium text-[13px] md:text-sm mt-1">De beurzen reageren extreem negatief en er heerst grote onrust onder de koekebakkers.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <p className="text-muted-foreground text-xs md:text-sm leading-relaxed">
                            De financiële markten zijn in chaos. Aandelen kelderen wereldwijd. Deelnemers en werkgevers zijn in paniek en bellen massaal naar het fonds. 
                            Als bestuur moet u per direct een ad-hocbesluit nemen over de communicatiestrategie om het vertrouwen te behouden.
                        </p>
                    </CardContent>
                </Card>

                <div className="w-full">
                    <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 px-1">Uw Gezamenlijke Ad-Hoc Besluit</h3>
                    <Card className="shadow-lg border-2 border-primary/10">
                        <CardHeader className="bg-muted/30 border-b py-3 md:py-4">
                            <CardTitle className="text-sm md:text-base font-bold">Crisiscommunicatie Actieplan</CardTitle>
                            <CardDescription className="text-[11px] md:text-sm">Hoe reageert het fonds op deze crisis? Kies uw aanpak en de doelgroepen.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-2">
                            {shuffledOptions.map((option, index) => {
                                const isSelected = !!currentDecisions[option.title];
                                const selectedCohorts = currentDecisions[option.title] || [];

                                return (
                                    <div 
                                        key={index} 
                                        className={cn(
                                            "flex flex-col rounded-md border-2 p-2.5 transition-all shadow-sm",
                                            isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                                        )}
                                    >
                                        <div className="flex items-start space-x-2">
                                            <Checkbox
                                                id={`option-${index}`}
                                                onCheckedChange={(checked) => handleOptionToggle(option.title, !!checked)}
                                                checked={isSelected}
                                                className="h-3.5 w-3.5 mt-0.5"
                                            />
                                            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                                                <Label htmlFor={`option-${index}`} className="font-semibold text-[13px] cursor-pointer leading-tight">{option.title}</Label>
                                                <p className="text-[11px] text-muted-foreground leading-snug">{option.description}</p>
                                            </div>
                                        </div>
                                        
                                        {isSelected && (
                                            <div className="mt-3 pt-3 border-t flex flex-col gap-2 animate-in slide-in-from-top-2 duration-200">
                                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Inzetten voor:</span>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {COHORTS.map(cohort => (
                                                        <Button
                                                            key={cohort}
                                                            variant={selectedCohorts.includes(cohort) ? "default" : "outline"}
                                                            size="sm"
                                                            className="h-6 text-[9px] px-2 font-bold"
                                                            onClick={() => handleCohortToggle(option.title, cohort)}
                                                        >
                                                            {selectedCohorts.includes(cohort) && <Check className="mr-1 h-2.5 w-2.5" />}
                                                            {cohort}
                                                        </Button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            
                            <ConsensusControl onAllApproved={handleConfirm} disabled={Object.keys(currentDecisions).length === 0} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </GameLayout>
    )
}
