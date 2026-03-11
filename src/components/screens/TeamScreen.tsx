
"use client";

import React, { useState, useEffect } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useFirestore } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs, getDoc, limit, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Users, PlusCircle, LogIn, Loader2, Bot, Play, ArrowRight, Briefcase, LogOut, Wrench, UserRound, Trophy, Info } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScenarioMode } from '@/lib/types';
import Link from 'next/link';

const ALLOWED_ADMIN_EMAILS = [
  'noud.huisman@apg.nl',
  'remco.rijntjes@apg.nl',
  'freke.manschot@apg.nl'
];

export default function TeamScreen() {
  const { gameState, setTeam, setGameSession, logout } = useGame();
  const db = useFirestore();
  const { toast } = useToast();
  const [teamNameInput, setTeamNameInput] = useState('');
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>('Predefined');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [myTeams, setMyTeams] = useState<any[]>([]);
  const [isFetchingTeams, setIsFetchingTeams] = useState(true);

  const isGuest = gameState.user?.isAnonymous;
  const isAdmin = gameState.user?.email && ALLOWED_ADMIN_EMAILS.includes(gameState.user.email.toLowerCase());

  // Fetch teams the user is already a member of
  useEffect(() => {
    async function fetchMyTeams() {
      if (!db || !gameState.user) return;
      try {
        const teamsRef = collection(db, 'teams');
        const q = query(teamsRef, where(`members.${gameState.user.uid}`, '==', true));
        const snapshot = await getDocs(q);
        const teams = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMyTeams(teams);
      } catch (error) {
        console.error("Error fetching teams:", error);
      } finally {
        setIsFetchingTeams(false);
      }
    }
    fetchMyTeams();
  }, [db, gameState.user]);

  const handleLogout = async () => {
    await logout();
  };

  const generateSessionId = () => {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const timeStr = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    return `S-${dateStr}-${timeStr}`;
  };

  const createNewSession = async (teamId: string, teamName: string, mode: ScenarioMode) => {
    if (!db || !gameState.user) return;
    
    // Determine the next number by counting existing sessions
    const sessionsCol = collection(db, 'teams', teamId, 'gameSessions');
    const sessionsSnap = await getDocs(sessionsCol);
    const nextNumber = sessionsSnap.size + 1;

    const sessionId = generateSessionId();
    const sessionRef = doc(db, 'teams', teamId, 'gameSessions', sessionId);
    
    await setDoc(sessionRef, {
      id: sessionId,
      sessionNumber: nextNumber,
      teamId: teamId,
      teamName: teamName,
      currentRoundNumber: 0,
      status: 'Lobby',
      totalScore: 100,
      regulatoryStrikes: 0,
      createdAt: serverTimestamp(),
      teamMembers: { [gameState.user.uid]: true }
    });
    setTeam(teamId, teamName, mode);
    setGameSession(sessionId);
  };

  const handleSelectTeam = async (team: any) => {
    if (!db || !gameState.user) return;
    setIsLoading(true);
    try {
      const sessionsRef = collection(db, 'teams', team.id, 'gameSessions');
      // Look for active sessions
      const q = query(
        sessionsRef, 
        where('status', 'in', ['Lobby', 'InProgress']),
        limit(5) 
      );
      const snapshot = await getDocs(q);
      
      const sessions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort manually by createdAt DESC to find the most recent active one
      const activeSession = sessions.sort((a: any, b: any) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      })[0];
      
      if (activeSession) {
        setTeam(team.id, team.name, team.scenarioMode as ScenarioMode);
        setGameSession(activeSession.id);
        toast({ title: `Welkom terug bij ${team.name}` });
      } else {
        await createNewSession(team.id, team.name, team.scenarioMode as ScenarioMode);
        toast({ title: "Nieuwe simulatie gestart" });
      }
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: "Fout bij laden team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTeam = async (isSolo: boolean = false) => {
    if (!gameState.user || !db) return;
    const name = isSolo ? 'Mijn Privé Bestuur' : teamNameInput;
    if (!name && !isSolo) return;

    setIsLoading(true);
    try {
      const teamId = Math.random().toString(36).substring(7).toUpperCase();
      const teamRef = doc(db, 'teams', teamId);
      
      const teamData = {
        id: teamId,
        name: name,
        ownerId: gameState.user.uid,
        chairpersonId: gameState.user.uid, 
        scenarioMode: scenarioMode,
        invitedUserEmails: [],
        members: { [gameState.user.uid]: true },
        memberProfiles: {
          [gameState.user.uid]: {
            displayName: gameState.user.displayName || (isGuest ? 'Gast-Bestuurder' : 'Anoniem'),
            email: gameState.user.email || 'gast@pm.sim'
          }
        }
      };

      await setDoc(teamRef, teamData);
      await createNewSession(teamId, name, scenarioMode);

      const userRef = doc(db, 'users', gameState.user.uid);
      await setDoc(userRef, {
        id: gameState.user.uid,
        email: gameState.user.email || 'gast@pm.sim',
        displayName: gameState.user.displayName || (isGuest ? 'Gast-Bestuurder' : 'Anoniem'),
        teamId: teamId
      }, { merge: true });
      
      toast({ title: isSolo ? "Privé spel gestart!" : "Team aangemaakt!", description: isSolo ? "" : `Team ID: ${teamId}` });
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: "Fout bij aanmaken", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinTeam = async () => {
    const cleanId = joinTeamId.trim().toUpperCase();
    if (!cleanId || !gameState.user || !db) return;
    setIsLoading(true);
    try {
      const teamSnap = await getDoc(doc(db, 'teams', cleanId));

      if (!teamSnap.exists()) {
        throw new Error("Team niet gevonden. Controleer de code.");
      }

      const teamData = teamSnap.data();

      await setDoc(doc(db, 'teams', cleanId), { 
        members: { [gameState.user.uid]: true },
        memberProfiles: {
          [gameState.user.uid]: {
            displayName: gameState.user.displayName || (isGuest ? 'Gast-Bestuurder' : 'Anoniem'),
            email: gameState.user.email || 'gast@pm.sim'
          }
        }
      }, { merge: true });
      
      const userRef = doc(db, 'users', gameState.user.uid);
      await setDoc(userRef, {
        id: gameState.user.uid,
        email: gameState.user.email || 'gast@pm.sim',
        displayName: gameState.user.displayName || (isGuest ? 'Gast-Bestuurder' : 'Anoniem'),
        teamId: cleanId
      }, { merge: true });

      const sessionsRef = collection(db, 'teams', cleanId, 'gameSessions');
      const q = query(sessionsRef, where('status', 'in', ['Lobby', 'InProgress']), limit(5));
      const snapshot = await getDocs(q);
      
      const sessions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      const activeSession = sessions.sort((a: any, b: any) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      })[0];
      
      if (activeSession) {
        setTeam(cleanId, teamData.name, teamData.scenarioMode as ScenarioMode);
        setGameSession(activeSession.id);
        toast({ title: "Succesvol deelgenomen!", description: `Welkom bij team ${teamData.name}` });
      } else {
        await createNewSession(cleanId, teamData.name, teamData.scenarioMode as ScenarioMode);
        toast({ title: "Nieuwe simulatie gestart voor dit team" });
      }
    } catch (error: any) {
      console.error(error);
      toast({ variant: "destructive", title: "Fout bij deelnemen team", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const welcomeName = gameState.user?.displayName || (isGuest ? 'Gast-Bestuurder' : 'Bestuurder');

  return (
    <div className="flex flex-col min-h-svh bg-background">
      <header className="p-3 sm:p-4 flex justify-between items-center bg-card border-b shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-2 mr-2">
          <Users className="h-5 w-5 text-primary shrink-0" />
          <span className="font-bold text-sm sm:text-lg truncate">Pensioenfonds Sim</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="sm" asChild className="px-2 sm:px-3 h-9">
            <Link href="/leaderboard" title="Topscores">
              <Trophy className="h-4 w-4 sm:mr-2 text-amber-500" />
              <span className="hidden md:inline">Ranglijst</span>
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild className="px-2 sm:px-3 h-9">
            <Link href="/about" title="Over de app">
              <Info className="h-4 w-4 sm:mr-2 text-muted-foreground" />
              <span className="hidden md:inline">Over de app</span>
            </Link>
          </Button>
          {isAdmin && (
            <Button variant="ghost" size="sm" asChild className="px-2 sm:px-3 h-9">
              <Link href="/admin" title="Content Editor">
                <Wrench className="h-4 w-4 sm:mr-2" />
                <span className="hidden md:inline">Editor</span>
              </Link>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout} className="px-2 sm:px-3 h-9 text-muted-foreground hover:text-destructive" title="Uitloggen">
            <LogOut className="h-4 w-4 sm:mr-2" />
            <span className="hidden md:inline">Uitloggen</span>
          </Button>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl space-y-8">
          <div className="text-center space-y-2 animate-in fade-in-0 slide-in-from-top-4 duration-700">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Welkom terug, {welcomeName}</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Kies uw simulatie of start een nieuwe spelvorm.</p>
          </div>

          {isGuest && (
            <div className="flex justify-center">
              <Card className="w-full max-w-md border-primary border-2 bg-primary/5">
                <CardHeader className="text-center pb-2">
                  <UserRound className="h-10 w-10 text-primary mx-auto mb-2" />
                  <CardTitle>Persoonlijke Simulatie</CardTitle>
                  <CardDescription>U speelt nu als gast. Start direct een privé spel.</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <Button size="lg" className="w-full" onClick={() => handleCreateTeam(true)} disabled={isLoading}>
                    {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Play className="mr-2" />}
                    Start Nu Solo
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {myTeams.length > 0 && (
              <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-wider px-1">
                      <Briefcase className="h-4 w-4" />
                      <span>Mijn Teams</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {myTeams.map((team) => (
                          <Card key={team.id} className="hover:border-primary/50 transition-colors group cursor-pointer" onClick={() => handleSelectTeam(team)}>
                              <CardHeader className="p-5 pb-2">
                                  <div className="flex justify-between items-start">
                                      <CardTitle className="text-lg">{team.name}</CardTitle>
                                      <div className="bg-muted p-1.5 rounded text-xs font-mono">{team.id}</div>
                                  </div>
                                  <CardDescription className="flex items-center gap-1.5 mt-1">
                                      {team.scenarioMode === 'AI' ? <Bot className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                                      {team.scenarioMode === 'AI' ? 'AI Gestimuleerd' : 'Vast Scenario'}
                                  </CardDescription>
                              </CardHeader>
                              <CardContent className="p-5 pt-0 flex justify-end">
                                  <Button variant="ghost" className="group-hover:text-primary group-hover:bg-primary/5 p-0 h-auto font-semibold">
                                      Spelen <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                                  </Button>
                              </CardContent>
                          </Card>
                      ))}
                  </div>
              </div>
          )}

          {isFetchingTeams && myTeams.length === 0 && (
              <div className="flex justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
              </div>
          )}

          {!isGuest && (
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="border-primary/20 shadow-lg">
                <CardHeader>
                  <Users className="h-8 w-8 text-primary mb-2" />
                  <CardTitle>Nieuw Teambestuur</CardTitle>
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
                    <Label className="font-semibold">Kies de spelvariant</Label>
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

                  <Button className="w-full" onClick={() => handleCreateTeam(false)} disabled={isLoading || !teamNameInput}>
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
          )}
        </div>
      </div>
    </div>
  );
}
