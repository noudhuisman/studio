
"use client";

import React from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from './ui/button';
import { CheckCircle2, Circle, Users, Crown, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConsensusControlProps {
    onAllApproved: () => void;
    disabled?: boolean;
    disabledReason?: string;
}

export default function ConsensusControl({ onAllApproved, disabled, disabledReason }: ConsensusControlProps) {
    const { gameState, toggleApproval } = useGame();
    
    const members = Object.entries(gameState.memberProfiles || {});
    const myUid = gameState.user?.uid;
    const isChairperson = myUid === gameState.chairpersonId;
    const myApproval = myUid ? (gameState.approvals[myUid] || false) : false;

    // Chairperson is always considered approved
    const approvedCount = members.filter(([uid]) => gameState.approvals[uid] || uid === gameState.chairpersonId).length;

    const handleAction = (e: React.FormEvent) => {
        e.preventDefault();
        if (isChairperson) {
            onAllApproved();
        } else {
            toggleApproval();
        }
    };

    return (
        <div className="mt-4 pt-4 border-t space-y-4">
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <Users className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Status Akkoord ({approvedCount}/{members.length})
                    </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {members.map(([uid, profile]) => {
                        // Chairperson is always green/approved in UI
                        const isApproved = gameState.approvals[uid] || uid === gameState.chairpersonId;
                        const isMe = uid === myUid;
                        const isMemberChair = uid === gameState.chairpersonId;
                        return (
                            <div 
                                key={uid} 
                                className={cn(
                                    "flex items-center justify-between px-2 py-1.5 rounded border transition-all shadow-sm",
                                    isApproved 
                                        ? "bg-green-50 border-green-500 text-green-700" 
                                        : "bg-muted/30 border-muted text-muted-foreground"
                                )}
                            >
                                <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                                    {isMemberChair && <Crown className="h-2.5 w-2.5 text-amber-500 shrink-0" />}
                                    <span className="text-[10px] font-bold truncate leading-tight">
                                        {profile.displayName} {isMe && "(Jij)"}
                                    </span>
                                </div>
                                {isApproved ? (
                                    <CheckCircle2 className="h-3 w-3 text-green-600 shrink-0 ml-1" />
                                ) : (
                                    <Circle className="h-3 w-3 opacity-20 shrink-0 ml-1" />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-2">
                <Button 
                    type="button"
                    onClick={handleAction}
                    disabled={disabled}
                    variant={(isChairperson || myApproval) ? "default" : "outline"}
                    className={cn(
                        "w-full h-10 text-sm font-bold transition-all border shadow-sm",
                        isChairperson 
                            ? "bg-amber-600 hover:bg-amber-700 text-white border-amber-700"
                            : myApproval 
                                ? "bg-green-600 hover:bg-green-700 text-white border-green-700" 
                                : "border-primary text-primary hover:bg-primary/5"
                    )}
                >
                    {isChairperson ? (
                        <><Crown className="mr-2 h-4 w-4" /> Besluit Vaststellen & Volgende Ronde</>
                    ) : (
                        myApproval ? (
                            <><CheckCircle2 className="mr-2 h-4 w-4" /> U bent Akkoord</>
                        ) : (
                            "Ik geef Akkoord for dit besluit"
                        )
                    )}
                </Button>
                
                {isChairperson ? (
                    <div className="space-y-1">
                        <p className="text-center text-[10px] font-medium text-amber-600">
                            U bent de voorzitter (VZ). Klik om het besluit definitief te maken.
                        </p>
                        {disabled && disabledReason && (
                            <div className="flex items-center justify-center gap-1.5 text-destructive animate-in fade-in slide-in-from-top-1">
                                <AlertCircle className="h-3 w-3" />
                                <p className="text-[10px] font-bold uppercase tracking-tight">{disabledReason}</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="text-center text-[10px] font-medium text-muted-foreground">
                        Wachten op de voorzitter (VZ) om de ronde af te sluiten...
                    </p>
                )}
            </div>
        </div>
    );
}
