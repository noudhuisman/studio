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
import { Users, PlusCircle, LogIn, Loader2 } from 'lucide-react';

export default function TeamScreen() {
  const { gameState, setTeam, setGameSession } = useGame();
  const db = useFirestore();
  const { toast } = useToast();
  const [teamNameInput, setTeamNameInput] = useState('');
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

      setTeam(teamId, teamNameInput);
      setGameSession(sessionId);
      
      toast({ title: "Team aangemaakt!", description: `Team ID: ${teamId}` });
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

        setTeam(cleanId, teamData.name);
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
      <div className="w-full max-w-2xl grid md:grid-cols-2 gap-6">
        <Card className="border-primary/20">
          <CardHeader>
            <Users className="h-8 w-8 text-primary mb-2" />
            <CardTitle>Nieuw Team</CardTitle>
            <CardDescription>Start een nieuwe simulatie met je eigen team.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="teamName">Teamnaam</Label>
              <Input 
                id="teamName" 
                value={teamNameInput} 
                onChange={(e) => setTeamNameInput(e.target.value)} 
                placeholder="Bijv. De Koekenbakkers" 
                disabled={isLoading}
              />
            </div>
            <Button className="w-full" onClick={handleCreateTeam} disabled={isLoading || !teamNameInput}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />} 
              Team Aanmaken
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <LogIn className="h-8 w-8 text-secondary-foreground mb-2" />
            <CardTitle>Deelnemen</CardTitle>
            <CardDescription>Word lid van een bestaand team via een team-code.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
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