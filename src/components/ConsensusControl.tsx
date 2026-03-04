"use client";

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from './ui/button';
import { CheckCircle2, Circle, Users, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConsensusControlProps {
    onAllApproved: () => void;
    disabled?: boolean;
}

export default function ConsensusControl({ onAllApproved, disabled }: ConsensusControlProps) {
    const { gameState, toggleApproval } = useGame();
    
    const members = Object.entries(gameState.memberProfiles || {});
    const myUid = gameState.user?.uid;
    const isChairperson = myUid === gameState.chairpersonId;
    const myApproval = myUid ? (gameState.approvals[myUid] || false) : false;

    const approvedCount = Object.values(gameState.approvals).filter(Boolean).length;

    const handleAction = (e: React.FormEvent) => {
        e.preventDefault();
        if (isChairperson) {
            // Chairperson's action is the final step
            onAllApproved();
        } else {
            // Others toggle their personal approval status
            toggleApproval();
        }
    };

    return (
        <div className="mt-8 pt-6 border-t space-y-6">
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                        Status Akkoord ({approvedCount}/{members.length})
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {members.map(([uid, profile]) => {
                        const isApproved = gameState.approvals[uid] || false;
                        const isMe = uid === myUid;
                        const isMemberChair = uid === gameState.chairpersonId;
                        return (
                            <div 
                                key={uid} 
                                className={cn(
                                    "flex items-center justify-between p-3 rounded-lg border-2 transition-all shadow-sm",
                                    isApproved 
                                        ? "bg-green-50 border-green-500 text-green-700" 
                                        : "bg-muted/30 border-muted text-muted-foreground"
                                )}
                            >
                                <div className="flex flex-col min-w-0">
                                    <div className="flex items-center gap-1">
                                        <span className="text-sm font-bold truncate">
                                            {profile.displayName} {isMe && "(Jij)"} {isMemberChair && "(VZ)"}
                                        </span>
                                        {isMemberChair && <Crown className="h-3 w-3 text-amber-500" title="Voorzitter" />}
                                    </div>
                                    <span className="text-[10px] opacity-70">
                                        {isApproved ? 'Akkoord gegeven' : 'Wacht op akkoord...'}
                                    </span>
                                </div>
                                {isApproved ? (
                                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                                ) : (
                                    <Circle className="h-5 w-5 opacity-20 shrink-0" />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-3">
                <Button 
                    type="button"
                    onClick={handleAction}
                    disabled={disabled}
                    variant={myApproval ? "default" : "outline"}
                    className={cn(
                        "w-full h-14 text-lg font-bold transition-all border-2 shadow-md",
                        isChairperson 
                            ? "bg-amber-600 hover:bg-amber-700 text-white border-amber-700 scale-[1.02]"
                            : myApproval 
                                ? "bg-green-600 hover:bg-green-700 text-white border-green-700 scale-[1.02]" 
                                : "border-primary text-primary hover:bg-primary/5"
                    )}
                >
                    {isChairperson ? (
                        <><Crown className="mr-2 h-6 w-6" /> Besluit Vaststellen & Volgende Ronde</>
                    ) : (
                        myApproval ? (
                            <><CheckCircle2 className="mr-2 h-6 w-6" /> U bent Akkoord</>
                        ) : (
                            "Ik geef Akkoord voor dit besluit"
                        )
                    )}
                </Button>
                
                {isChairperson ? (
                    <div className="space-y-1">
                        <p className="text-center text-xs font-medium text-amber-600">
                            U bent de voorzitter (VZ). Klik hierboven om het besluit definitief te maken voor het hele team.
                        </p>
                        {disabled && (
                            <p className="text-center text-[10px] text-destructive font-semibold">
                                Let op: Niet alle verplichte keuzes zijn nog gemaakt.
                            </p>
                        )}
                    </div>
                ) : (
                    <p className="text-center text-xs font-medium text-muted-foreground animate-pulse">
                        Zodra u akkoord bent, wachten we op de voorzitter (VZ) om de ronde af te sluiten...
                    </p>
                )}
            </div>
        </div>
    );
}