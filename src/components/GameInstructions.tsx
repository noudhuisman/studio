
"use client";

import React from 'react';
import { useGame } from "@/contexts/GameContext";
import { Target, ShieldAlert, Timer, Trophy, Users, Sparkles, Info, Infinity } from "lucide-react";

export function GameInstructions() {
  const { gameState } = useGame();

  const timerDescription = gameState.timerMode === 'daily' 
    ? "U heeft elke dag tot middernacht (00:00) de tijd voor een besluit."
    : gameState.timerMode === 'none'
    ? "Er is voor dit team geen tijdslimiet ingesteld. U kunt rustig overleggen."
    : `U heeft ${gameState.defaultTimerMins} minuten per maand.`;

  return (
    <div className="space-y-6 py-4">
      <div className="grid md:grid-cols-2 gap-4 text-left">
        <div className="p-4 bg-muted/30 rounded-xl border border-dashed space-y-3 h-full">
            <h4 className="font-bold text-xs flex items-center gap-2 uppercase tracking-wider text-primary">
                <Target className="h-4 w-4" /> Spelverloop
            </h4>
            <ul className="text-[11px] text-muted-foreground space-y-2 list-disc pl-4">
                <li><strong>Ronde 1:</strong> Richt de regeling in (ambitie, premie, risicoprofielen).</li>
                <li><strong>Ronde 2-13:</strong> Bestuur het fonds 12 maanden lang onder wisselende omstandigheden.</li>
                <li><strong>Interventies:</strong> Beantwoord officiële vragen van DNB of de AFM.</li>
                <li><strong>Jaarafsluiting:</strong> Neem in ronde 14 een besluit over de indexatie.</li>
            </ul>
        </div>

        <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 space-y-3 h-full">
            <h4 className="font-bold text-xs flex items-center gap-2 uppercase tracking-wider text-primary">
                <ShieldAlert className="h-4 w-4" /> Regels & Scoring
            </h4>
            <div className="space-y-3">
                <div className="space-y-1">
                    <p className="text-[11px] font-bold flex items-center gap-1.5">
                        {gameState.timerMode === 'none' ? <Infinity className="h-3 w-3" /> : <Timer className="h-3 w-3" />} 
                        De Timer
                    </p>
                    <p className="text-[10px] text-muted-foreground leading-snug">
                        {timerDescription} 
                        {gameState.timerMode !== 'none' && " Lukt een besluit niet op tijd? Dan grijpt de AFM in wegens besluiteloosheid (-10 punten + strike)."}
                    </p>
                </div>
                <div className="space-y-1">
                    <p className="text-[11px] font-bold flex items-center gap-1.5"><Trophy className="h-3 w-3" /> Puntentelling</p>
                    <p className="text-[10px] text-muted-foreground leading-snug">Goede keuzes verhogen uw score. Een 'Onvoldoende' bij een toezichthouder kost direct 10 punten en telt als een 'strike'.</p>
                </div>
                <div className="space-y-1">
                    <p className="text-[11px] font-bold flex items-center gap-1.5"><Users className="h-3 w-3" /> Consensus & Penalty</p>
                    <p className="text-[10px] text-muted-foreground leading-snug">Bij 3 strikes wordt het bestuur ontslagen. Voor elk bestuurslid dat geen 'Akkoord' geeft bij het finale besluit, verliest het fonds 1 punt.</p>
                </div>
            </div>
        </div>
      </div>

      <div className="p-4 rounded-xl border bg-muted/10 text-left space-y-3">
         <h4 className="font-bold text-[10px] sm:text-xs flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
            {gameState.scenarioMode === 'AI' ? <Sparkles className="h-4 w-4 text-primary" /> : <Info className="h-4 w-4 text-primary" />} 
            Variant: {gameState.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}
         </h4>
         {gameState.scenarioMode === 'Predefined' ? (
            <p className="text-[11px] text-muted-foreground leading-relaxed">
                In deze variant maakt u keuzes uit vaste <strong>multiple-choice lijsten</strong>. Hierbij kunt u vaak <strong>meerdere antwoorden tegelijk</strong> aanvinken om uw specifieke maandstrategie samen te stellen.
            </p>
         ) : (
            <div className="space-y-3">
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                    In de AI variant formuleert u <strong>open antwoorden</strong> op de situaties en vragen. Deze worden door een taalmodel geanalyseerd en beïnvloeden direct het sentiment in de volgende rondes.
                </p>
                <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-lg">
                    <p className="text-[10px] text-amber-800 leading-normal italic">
                        <strong>Disclaimer:</strong> Omdat de feedback wordt gegenereerd door AI, kunnen er fouten of onlogische beoordelingen voorkomen. Dit spel is uitsluitend bedoeld voor plezier en educatieve doeleinden en representeert <strong>geen</strong> officieel standpunt of beleid van de AFM of DNB.
                    </p>
                </div>
            </div>
         )}
      </div>
    </div>
  );
}
