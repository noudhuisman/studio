
"use client";

import React, { useState } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useFirestore } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs, updateDoc, getDoc } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Users, PlusCircle, LogIn, Loader2, Bot, Play } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScenarioMode } from '@/lib/types';

export default function TeamScreen() {
  const { gameState, setTeam, setGameSession } = useGame();
  const db = useFirestore();
  const { toast } = useToast();
  const [teamNameInput, setTeamNameInput] = useState('');
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>('Predefined');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateTeam = async () => {
    if (!teamNameInput || !gameState.user || !db) return;
    setIsLoading(true);
    try {
      const teamId = Math.random().toString(36).substring(7).toUpperCase();
      const teamRef = doc(db, 'teams', teamId);
      
      const teamData = {
        id: teamId,
        name: teamNameInput,
        ownerId: gameState.user.uid,
        scenarioMode: scenarioMode,
        invitedUserEmails: [],
        members: { [gameState.user.uid]: true },
        memberProfiles: {
          [gameState.user.uid]: {
            displayName: gameState.user.displayName || 'Anoniem',
            email: gameState.user.email
          }
        }
      };

      await setDoc(teamRef, teamData);
      
      const sessionId = 'session-' + Date.now();
      const sessionRef = doc(db, 'teams', teamId, 'gameSessions', sessionId);
      await setDoc(sessionRef, {
        id: sessionId,
        teamId: teamId,
        currentRoundNumber: 1,
        status: 'Lobby',
        teamMembers: { [gameState.user.uid]: true }
      });

      // Update user document
      const userRef = doc(db, 'users', gameState.user.uid);
      await setDoc(userRef, {
        id: gameState.user.uid,
        email: gameState.user.email,
        displayName: gameState.user.displayName,
        teamId: teamId
      }, { merge: true });

      setTeam(teamId, teamNameInput, scenarioMode);
      setGameSession(sessionId);
      
      toast({ title: "Team aangemaakt!", description: `Team ID: ${teamId} (${scenarioMode === 'AI' ? 'AI Modus' : 'Vast Scenario'})` });
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: "Fout bij aanmaken team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinTeam = async () => {
    const cleanId = joinTeamId.trim().toUpperCase();
    if (!cleanId || !gameState.user || !db) return;
    setIsLoading(true);
    try {
      const teamRef = doc(db, 'teams', cleanId);
      const teamSnap = await getDoc(teamRef);

      if (!teamSnap.exists()) {
        throw new Error("Team niet gevonden. Controleer de code.");
      }

      const teamData = teamSnap.data();

      // Join team
      await setDoc(teamRef, { 
        members: { [gameState.user.uid]: true },
        memberProfiles: {
          [gameState.user.uid]: {
            displayName: gameState.user.displayName || 'Anoniem',
            email: gameState.user.email
          }
        }
      }, { merge: true });
      
      // Update user document
      const userRef = doc(db, 'users', gameState.user.uid);
      await setDoc(userRef, {
        id: gameState.user.uid,
        email: gameState.user.email,
        displayName: gameState.user.displayName,
        teamId: cleanId
      }, { merge: true });

      // Get the latest session
      const sessionsRef = collection(db, 'teams', cleanId, 'gameSessions');
      const q = query(sessionsRef, where('status', '!=', 'Completed'));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const sessionData = snapshot.docs[0].data();
        
        // Also add user to the active session members for rules
        const sessionRef = doc(db, 'teams', cleanId, 'gameSessions', sessionData.id);
        await setDoc(sessionRef, {
            teamMembers: { [gameState.user.uid]: true }
        }, { merge: true });

        setTeam(cleanId, teamData.name, teamData.scenarioMode as ScenarioMode);
        setGameSession(sessionData.id);
        toast({ title: "Succesvol deelgenomen!", description: `Welkom bij team ${teamData.name}` });
      } else {
        toast({ title: "Geen actieve sessie gevonden", description: "Vraag de teamleider om een sessie te starten." });
      }
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: "Fout bij deelnemen team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-svh bg-background p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8">
        <Card className="border-primary/20 shadow-lg">
          <CardHeader>
            <Users className="h-8 w-8 text-primary mb-2" />
            <CardTitle>Nieuw Team</CardTitle>
            <CardDescription>Start een nieuwe simulatie met je eigen team.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="teamName">Teamnaam</Label>
              <Input 
                id="teamName" 
                value={teamNameInput} 
                onChange={(e) => setTeamNameInput(e.target.value)} 
                placeholder="Bijv. De Koekenbakkers" 
                disabled={isLoading}
              />
            </div>

            <div className="space-y-3">
              <Label className="font-semibold">Kies de spelvariant voor je team</Label>
              <RadioGroup
                defaultValue={scenarioMode}
                onValueChange={(value: ScenarioMode) => setScenarioMode(value)}
                className="grid grid-cols-1 gap-3"
              >
                <div>
                  <RadioGroupItem value="AI" id="ai-mode" className="sr-only peer" />
                  <Label htmlFor="ai-mode" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-3 h-full hover:bg-accent/80 hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/10 [&:has([data-state=checked])]:border-primary cursor-pointer transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <Bot className="h-4 w-4" />
                      <span className="font-semibold text-sm">AI Gestimuleerd</span>
                    </div>
                    <span className="text-[10px] font-normal text-muted-foreground text-center">Dynamische scenario's en open vragen.</span>
                  </Label>
                </div>
                
                <div>
                  <RadioGroupItem value="Predefined" id="predefined-mode" className="sr-only peer" />
                   <Label htmlFor="predefined-mode" className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-3 h-full hover:bg-accent/80 hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-accent/10 [&:has([data-state=checked])]:border-primary cursor-pointer transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <Play className="h-4 w-4" />
                      <span className="font-semibold text-sm">Vast Scenario</span>
                    </div>
                    <span className="text-[10px] font-normal text-muted-foreground text-center">Een voorspelbaar pad met keuzelijsten.</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Button className="w-full" onClick={handleCreateTeam} disabled={isLoading || !teamNameInput}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />} 
              Team Aanmaken
            </Button>
          </CardContent>
        </Card>

        <Card className="border-secondary/20 shadow-lg self-start">
          <CardHeader>
            <LogIn className="h-8 w-8 text-secondary-foreground mb-2" />
            <CardTitle>Deelnemen</CardTitle>
            <CardDescription>Word lid van een bestaand team via een team-code.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="joinTeamId">Team Code</Label>
              <Input 
                id="joinTeamId" 
                value={joinTeamId} 
                onChange={(e) => setJoinTeamId(e.target.value)} 
                placeholder="Voer code in (bijv. ABC12)" 
                className="uppercase font-mono"
                disabled={isLoading}
              />
            </div>
            <Button variant="secondary" className="w-full" onClick={handleJoinTeam} disabled={isLoading || !joinTeamId}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              Deelnemen aan Team
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
