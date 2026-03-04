"use client"

import React, { useState, useEffect } from 'react';
import { useGame } from '@/contexts/GameContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { AlertTriangle } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';
import ConsensusControl from '../ConsensusControl';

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
    const { addHistoryEvent, advanceRound, updatePendingDecision, gameState } = useGame();
    const currentDecisions = (gameState.pendingDecision as string[]) || [];

    const handleDecisionChange = (optionTitle: string, checked: boolean) => {
        const newDecisions = checked
            ? [...currentDecisions, optionTitle]
            : currentDecisions.filter(item => item !== optionTitle);
        updatePendingDecision(newDecisions);
    };

    const handleConfirm = () => {
        if (currentDecisions.length === 0) return;
        addHistoryEvent({
            title: `Crisisbesluit: Invasie Groenland`,
            description: currentDecisions.join('; '),
            type: 'decision'
        });
        advanceRound();
    }

    return (
        <div className="flex items-center justify-center min-h-svh bg-background p-4 animate-in fade-in zoom-in-95 duration-500 overflow-y-auto py-12">
            <div className="w-full max-w-3xl space-y-6">
                <Card className="border-destructive border-2 animate-urgent-glow shadow-xl">
                    <CardHeader className="bg-destructive/5">
                        <div className="flex items-start gap-4">
                            <AlertTriangle className="h-12 w-12 text-destructive mt-1 animate-pulse" />
                            <div>
                                <CardTitle className="text-xl font-bold text-destructive">WERELDNIEUWS: CRISIS!</CardTitle>
                                <CardDescription className="text-foreground font-medium">Trump valt Groenland binnen. De beurzen reageren extreem negatief en er heerst grote onrust onder deelnemers.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <p className="text-muted-foreground leading-relaxed">De financiële markten zijn in chaos. Aandelen kelderen wereldwijd. Deelnemers en werkgevers zijn in paniek en bellen massaal naar het fonds. De media richt zijn pijlen op de pensioensector. Als bestuur moet u per direct een ad-hocbesluit nemen over de communicatiestrategie.</p>
                    </CardContent>
                </Card>

                <div>
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3 px-1">Uw Gezamenlijke Ad-Hoc Besluit</h3>
                    <Card className="shadow-lg border-2 border-primary/10">
                        <CardHeader className="bg-muted/30 border-b">
                            <CardTitle className="text-base font-bold">Crisiscommunicatie Actieplan</CardTitle>
                            <CardDescription className="text-sm">Hoe reageert het fonds op deze crisis? Kies uw aanpak (meerdere opties mogelijk).</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-3">
                            {crisisDecisionOptions.map((option, index) => (
                                <div key={index} className="flex items-start space-x-3 rounded-md border-2 p-4 transition-all hover:bg-accent/50 cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary shadow-sm">
                                    <Checkbox
                                        id={`option-${index}`}
                                        onCheckedChange={(checked) => handleDecisionChange(option.title, !!checked)}
                                        checked={currentDecisions.includes(option.title)}
                                    />
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <Label htmlFor={`option-${index}`} className="font-bold cursor-pointer text-sm">{option.title}</Label>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{option.description}</p>
                                    </div>
                                </div>
                            ))}
                            
                            <ConsensusControl onAllApproved={handleConfirm} disabled={currentDecisions.length === 0} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}