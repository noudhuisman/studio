
"use client";

import React, { useState } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useFirestore } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Users, PlusCircle, LogIn } from 'lucide-react';

export default function TeamScreen() {
  const { gameState, setTeam, setGameSession } = useGame();
  const db = useFirestore();
  const { toast } = useToast();
  const [teamNameInput, setTeamNameInput] = useState('');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateTeam = async () => {
    if (!teamNameInput || !gameState.user) return;
    setIsLoading(true);
    try {
      const teamId = Math.random().toString(36).substring(7);
      const teamRef = doc(db, 'teams', teamId);
      await setDoc(teamRef, {
        id: teamId,
        name: teamNameInput,
        ownerId: gameState.user.uid,
        invitedUserEmails: [],
        members: { [gameState.user.uid]: true }
      });
      
      const sessionId = 'session-' + Date.now();
      const sessionRef = doc(db, 'teams', teamId, 'gameSessions', sessionId);
      await setDoc(sessionRef, {
        id: sessionId,
        teamId: teamId,
        currentRoundNumber: 1,
        status: 'Lobby',
        teamMembers: { [gameState.user.uid]: true }
      });

      setTeam(teamId, teamNameInput);
      setGameSession(sessionId);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Fout bij aanmaken team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinTeam = async () => {
    if (!joinTeamId || !gameState.user) return;
    setIsLoading(true);
    try {
      const teamRef = doc(db, 'teams', joinTeamId);
      // In a real app we'd check if the user is invited or if it's open
      // For this MVP, we'll just allow joining if ID is known
      await setDoc(teamRef, { members: { [gameState.user.uid]: true } }, { merge: true });
      
      // Get the latest session
      const sessionsRef = collection(db, 'teams', joinTeamId, 'gameSessions');
      const q = query(sessionsRef, where('status', '!=', 'Completed'));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const sessionData = snapshot.docs[0].data();
        setTeam(joinTeamId, 'Mijn Team'); // We could fetch actual name
        setGameSession(sessionData.id);
      } else {
        toast({ title: "Geen actieve sessie gevonden", description: "Vraag de teamleider om een sessie te starten." });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Fout bij deelnemen team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-svh bg-background p-4">
      <div className="w-full max-w-2xl grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <Users className="h-8 w-8 text-primary mb-2" />
            <CardTitle>Nieuw Team</CardTitle>
            <CardDescription>Start een nieuwe simulatie met je eigen team.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="teamName">Teamnaam</Label>
              <Input id="teamName" value={teamNameInput} onChange={(e) => setTeamNameInput(e.target.value)} placeholder="Bijv. De Koekenbakkers" />
            </div>
            <Button className="w-full" onClick={handleCreateTeam} disabled={isLoading || !teamNameInput}>
              <PlusCircle className="mr-2 h-4 w-4" /> Team Aanmaken
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <LogIn className="h-8 w-8 text-secondary-foreground mb-2" />
            <CardTitle>Deelnemen</CardTitle>
            <CardDescription>Word lid van een bestaand team via een team-ID.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="joinTeamId">Team ID</Label>
              <Input id="joinTeamId" value={joinTeamId} onChange={(e) => setJoinTeamId(e.target.value)} placeholder="Voer ID in..." />
            </div>
            <Button variant="secondary" className="w-full" onClick={handleJoinTeam} disabled={isLoading || !joinTeamId}>
              Deelnemen aan Team
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
