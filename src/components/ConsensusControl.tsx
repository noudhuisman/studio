
"use client";

import React, { useEffect } from 'react';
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
    const members = Object.entries(gameState.memberProfiles || {});
    const myUid = gameState.user?.uid;
    const myApproval = myUid ? (gameState.approvals[myUid] || false) : false;

    const approvedCount = Object.values(gameState.approvals).filter(Boolean).length;
    const allApproved = approvedCount >= members.length && members.length > 0;

    useEffect(() => {
        if (allApproved) {
            onAllApproved();
        }
    }, [allApproved, onAllApproved]);

    return (
        <div className="mt-8 pt-6 border-t space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-semibold">Team Consensus ({approvedCount}/{members.length})</span>
                </div>
                <div className="flex gap-2">
                    {members.map(([uid, profile]) => {
                        const isApproved = gameState.approvals[uid] || false;
                        return (
                            <div 
                                key={uid} 
                                title={`${profile.displayName}: ${isApproved ? 'Akkoord' : 'Wachtend'}`}
                                className={cn(
                                    "h-8 w-8 rounded-full flex items-center justify-center border-2 transition-colors",
                                    isApproved ? "bg-primary/10 border-primary text-primary" : "bg-muted border-muted-foreground/30 text-muted-foreground"
                                )}
                            >
                                {isApproved ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4 opacity-30" />}
                            </div>
                        );
                    })}
                </div>
            </div>

            <Button 
                type="button"
                onClick={(e) => {
                    e.preventDefault();
                    toggleApproval();
                }}
                disabled={disabled}
                variant={myApproval ? "default" : "outline"}
                className={cn(
                    "w-full h-12 text-base font-bold transition-all",
                    myApproval ? "bg-green-600 hover:bg-green-700 text-white" : "border-2 border-primary text-primary hover:bg-primary/5"
                )}
            >
                {myApproval ? (
                    <><CheckCircle2 className="mr-2 h-5 w-5" /> U bent Akkoord</>
                ) : (
                    "Klik hier voor Akkoord"
                )}
            </Button>
            
            {!allApproved && (
                <p className="text-center text-xs text-muted-foreground animate-pulse">
                    Wachten op akkoord van alle teamleden om door te gaan...
                </p>
            )}
        </div>
    );
}
