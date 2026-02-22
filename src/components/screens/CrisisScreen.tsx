"use client"

import React, { useState } from 'react';
import { useGame } from '@/contexts/GameContext';
import { GameLayout } from '../GameLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { AlertTriangle } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';

const crisisDecisionOptions = [
    {
        title: "1. Communicatieve stilte",
        description: "We doen niets en wachten tot de storm overwaait. Voordeel: Geen paniek zaaien, geen speculatie voeden. Nadeel: Kan worden gezien als passief en onverantwoordelijk, wat leidt tot onrust en wantrouwen."
    },
    {
        title: "2. Intern memo aan medewerkers",
        description: "We sturen een korte, geruststellende notitie naar onze eigen medewerkers en het bestuur. Voordeel: Houdt interne stakeholders op de lijn. Nadeel: Lekt gegarandeerd uit en dekt de externe communicatiebehoefte niet."
    },
    {
        title: "3. Reactief statement voor pers en website",
        description: "We bereiden een verklaring voor die we publiceren als de media ons benadert. Voordeel: We hebben een antwoord klaar, maar zoeken niet de schijnwerpers op. Nadeel: We laten de regie over aan anderen; het frame kan al negatief zijn."
    },
    {
        title: "4. Proactieve persverklaring en online update",
        description: "We sturen een persbericht uit, updaten de website en social media met een duidelijke boodschap. Voordeel: We nemen de regie, tonen leiderschap en managen de informatiestroom. Nadeel: Plaatst het fonds vol in de schijnwerpers."
    },
    {
        title: "5. Volledige crisiscommunicatie modus",
        description: "We organiseren een persconferentie, openen een speciaal telefoonnummer en creëren een online 'war room' voor continue updates. Voordeel: Maximale transparantie en controle. Nadeel: Zeer kostbaar en kan de crisis groter doen lijken dan hij is."
    }
];


export default function CrisisScreen() {
    const { addHistoryEvent, advanceRound } = useGame();
    const [decisions, setDecisions] = useState<string[]>([]);

    const handleDecisionChange = (optionTitle: string, checked: boolean) => {
        setDecisions(prev => {
            if (checked) {
                return [...prev, optionTitle];
            } else {
                return prev.filter(item => item !== optionTitle);
            }
        });
    };

    const handleConfirm = () => {
        if (decisions.length === 0) return;
        addHistoryEvent({
            title: `Crisisbesluit: Invasie Groenland`,
            description: decisions.join('; '),
            type: 'decision'
        });
        advanceRound();
    }

    return (
        <GameLayout title={`Tussenronde: Noodsituatie`} subtitle="Een onverwachte gebeurtenis vereist uw onmiddellijke aandacht.">
            <div className="space-y-6 animate-in fade-in duration-500">
                <Card className="border-destructive border-2 animate-in fade-in-0 zoom-in-95 duration-500 animate-urgent-glow">
                    <CardHeader>
                        <div className="flex items-start gap-4">
                            <AlertTriangle className="h-12 w-12 text-destructive mt-1 animate-pulse" />
                            <div>
                                <CardTitle className="text-xl font-bold text-destructive">WERELDNIEUWS: CRISIS!</CardTitle>
                                <CardDescription>Trump valt Groenland binnen. De beurzen reageren extreem negatief en er heerst grote onrust onder deelnemers.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">De financiële markten zijn in chaos. Aandelen kelderen wereldwijd. Deelnemers en werkgevers zijn in paniek en bellen massaal naar het fonds. De media richt zijn pijlen op de pensioensector. Als bestuur moet u per direct een ad-hocbesluit nemen over de communicatiestrategie.</p>
                    </CardContent>
                </Card>

                <div>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Uw Ad-Hoc Besluit</h3>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Crisiscommunicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">Hoe reageert het fonds op deze crisis? Kies uw aanpak (meerdere opties mogelijk).</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {crisisDecisionOptions.map((option, index) => (
                                    <div key={index} className="flex items-start space-x-3 rounded-md border p-4 transition-colors hover:bg-accent/50">
                                        <Checkbox
                                            id={`option-${index}`}
                                            onCheckedChange={(checked) => handleDecisionChange(option.title, !!checked)}
                                            checked={decisions.includes(option.title)}
                                        />
                                        <div className="flex flex-col gap-1.5">
                                            <Label htmlFor={`option-${index}`} className="font-semibold cursor-pointer">{option.title}</Label>
                                            <p className="text-sm text-muted-foreground">{option.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end">
                    <Button onClick={handleConfirm} disabled={decisions.length === 0}>
                        Ad-hoc Besluit Vastleggen & Doorgaan
                    </Button>
                </div>
            </div>
        </GameLayout>
    )
}
