
"use client";

import React, { useEffect, useRef } from 'react';
import { useGame } from '@/contexts/GameContext';
import { Button } from './ui/button';
import { CheckCircle2, Circle, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConsensusControlProps {
    onAllApproved: () => void;
    disabled?: boolean;
}

export default function ConsensusControl({ onAllApproved, disabled }: ConsensusControlProps) {
    const { gameState, toggleApproval } = useGame();
    const lastTriggeredRound = useRef<number | null>(null);
    
    const members = Object.entries(gameState.memberProfiles || {});
    const myUid = gameState.user?.uid;
    const myApproval = myUid ? (gameState.approvals[myUid] || false) : false;

    const approvedCount = Object.values(gameState.approvals).filter(Boolean).length;
    const allApproved = approvedCount >= members.length && members.length > 0;

    useEffect(() => {
        // Only trigger once per round to prevent infinite advance loops
        if (allApproved && lastTriggeredRound.current !== gameState.round) {
            lastTriggeredRound.current = gameState.round;
            onAllApproved();
        }
    }, [allApproved, onAllApproved, gameState.round]);

    return (
        <div className="mt-8 pt-6 border-t space-y-6">
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Status Teamleden ({approvedCount}/{members.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {members.map(([uid, profile]) => {
                        const isApproved = gameState.approvals[uid] || false;
                        const isMe = uid === myUid;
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
                                    <span className="text-sm font-bold truncate">
                                        {profile.displayName} {isMe && "(Jij)"}
                                    </span>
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
                    onClick={(e) => {
                        e.preventDefault();
                        toggleApproval();
                    }}
                    disabled={disabled}
                    variant={myApproval ? "default" : "outline"}
                    className={cn(
                        "w-full h-14 text-lg font-bold transition-all border-2 shadow-md",
                        myApproval 
                            ? "bg-green-600 hover:bg-green-700 text-white border-green-700 scale-[1.02]" 
                            : "border-primary text-primary hover:bg-primary/5"
                    )}
                >
                    {myApproval ? (
                        <><CheckCircle2 className="mr-2 h-6 w-6" /> U bent Akkoord</>
                    ) : (
                        "Ik geef Akkoord voor dit besluit"
                    )}
                </Button>
                
                {!allApproved && (
                    <p className="text-center text-xs font-medium text-muted-foreground animate-pulse">
                        Wachten op akkoord van álle teamleden om deze ronde af te sluiten...
                    </p>
                )}
            </div>
        </div>
    );
}
