
"use client"

import React, { useState, useEffect } from 'react';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarSeparator, SidebarGroup, SidebarGroupLabel, SidebarGroupContent } from '@/components/ui/sidebar';
import { useGame } from '@/contexts/GameContext';
import { Bot, Play, Landmark, FileText, Hand, Drama, ShieldCheck, Star, Expand, Smile, Meh, Frown, History, MessageSquare, Timer, Users, Copy, UserCircle, UserPlus, LogOut, Crown, Settings, ShieldAlert, LayoutGrid, Award, ShieldOff } from 'lucide-react';
import { MAX_ROUNDS } from '@/lib/game-state';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import Link from 'next/link';
import { CookieLogo } from './CookieLogo';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import Chat from './Chat';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, arrayUnion, collection, query, orderBy } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function GameLayout({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) {
  const { gameState, setViewingRound, logout, setChairperson, setLocalHideRegulatory, setTeam, setGameSession } = useGame();
  const { toast } = useToast();
  const db = useFirestore();
  const router = useRouter();
  const [showChat, setShowChat] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Fetch all sessions for this team
  const sessionsRef = useMemoFirebase(() => {
    if (!db || !gameState.teamId) return null;
    return collection(db, 'teams', gameState.teamId, 'gameSessions');
  }, [db, gameState.teamId]);
  
  const { data: teamSessions } = useCollection(sessionsRef);

  const sortedSessions = React.useMemo(() => {
    if (!teamSessions) return [];
    // Sort by ID descending (proxy for time since we use session-timestamp)
    return [...teamSessions].sort((a, b) => b.id.localeCompare(a.id));
  }, [teamSessions]);

  useEffect(() => {
    if (gameState.round >= 2 && gameState.round <= 14) {
      setTimeLeft(300);
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState.round]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const copyTeamId = () => {
    if (gameState.teamId) {
      navigator.clipboard.writeText(gameState.teamId);
      toast({ title: "Team Code gekopieerd!", description: "Deel deze code met je teamgenoten." });
    }
  };

  const handleInvite = async () => {
    if (!db || !gameState.teamId || !inviteEmail) return;
    try {
        const teamRef = doc(db, 'teams', gameState.teamId);
        await updateDoc(teamRef, {
            invitedUserEmails: arrayUnion(inviteEmail)
        });
        toast({ title: "Uitnodiging verstuurd!", description: `${inviteEmail} is uitgenodigd voor het team.` });
        setInviteEmail('');
        setIsInviteOpen(false);
    } catch (e) {
        toast({ variant: 'destructive', title: "Fout bij uitnodigen", description: "Kon de uitnodiging niet opslaan." });
    }
  };

  const handleExitTeam = () => {
    setTeam("", ""); 
    setGameSession("");
    router.push('/');
  };

  const handleLogoutAction = async () => {
    await logout();
    router.push('/');
  }

  const scenarioModeText = gameState.scenarioMode === 'AI' ? 'AI Scenario' : 'Vast Scenario';

  const getRegulatorSentiment = (name: 'DNB' | 'AFM') => {
    const events = gameState.history.filter(e => e.regulator === name);
    let reputation = 100;
    const strikes = events.filter(e => e.type === 'regulatory' && e.description.includes('Onvoldoende')).length;
    reputation -= strikes * 30;
    events.filter(e => e.type === 'score').forEach(e => {
        reputation += (e.score || 0);
    });
    reputation = Math.max(0, Math.min(100, reputation));

    if (strikes >= 1 || reputation < 40) return { Icon: Frown, color: 'text-destructive', strikes };
    if (reputation < 75) return { Icon: Meh, color: 'text-amber-500', strikes };
    return { Icon: Smile, color: 'text-primary', strikes };
  };

  const dnbSentiment = getRegulatorSentiment('DNB');
  const afmSentiment = getRegulatorSentiment('AFM');

  const handleEventClick = (round: number) => {
    if (round >= 2 && round <= gameState.round) {
        setViewingRound(round);
    } else if (round === 1) {
        setViewingRound(null);
    }
  };

  const hasActiveRegulatory = !!(gameState.activeRegulatoryQuestion || gameState.lastRegulatoryEvaluation);

  // Helper to group rounds for the sidebar
  const groupedTimeline = React.useMemo(() => {
    const rounds: Record<number, any> = {};
    gameState.history.forEach(event => {
        if (!rounds[event.round]) {
            rounds[event.round] = { round: event.round, report: null, decision: null, totalScore: 0, approvers: [] };
        }
        if (event.type === 'report') rounds[event.round].report = event;
        if (event.type === 'decision' || event.type === 'regulatory') {
            rounds[event.round].decision = event;
            if (event.approvers) {
                rounds[event.round].approvers = event.approvers;
            }
        }
        if (event.score) rounds[event.round].totalScore += event.score;
    });
    return Object.values(rounds).reverse();
  }, [gameState.history]);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4 shrink-0">
          <div className="flex items-center gap-3">
             <div className="p-1 rounded-lg bg-sidebar-accent">
                <CookieLogo className="h-10 w-10" />
             </div>
             <h1 className="font-semibold text-base text-sidebar-foreground group-data-[collapsible=icon]:hidden">Pensioenfonds Sim</h1>
          </div>
        </SidebarHeader>
        <SidebarContent className="gap-0">
           <div className="p-2 shrink-0">
            <div className="flex flex-col gap-1 p-2 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center gap-1.5">
                  {gameState.scenarioMode === 'AI' ? <Bot className="h-3 w-3 text-sidebar-foreground/70" /> : <Play className="h-3 w-3 text-sidebar-foreground/70" />}
                  <p className="text-xs font-medium text-sidebar-foreground/70">{scenarioModeText}</p>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-sidebar-foreground">
                    Ronde {gameState.viewingRound ?? gameState.round} / {MAX_ROUNDS}
                </p>
                {gameState.viewingRound && (
                    <Button variant="ghost" size="icon" className="h-5 w-5 text-amber-500" onClick={() => setViewingRound(null)}>
                        <History className="h-3 w-3" />
                    </Button>
                )}
              </div>
              <p className="text-sm font-semibold text-sidebar-foreground">Score: <span className="font-bold">{gameState.totalScore}</span></p>
            </div>
          </div>
          <SidebarSeparator />
          
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupLabel className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                    <span>Team: {gameState.teamName}</span>
                    <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6"><Settings className="h-3 w-3" /></Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Team Instellingen</DialogTitle>
                                <DialogDescription>Pas de instellingen voor {gameState.teamName} aan.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6 py-4">
                                <div className="space-y-2">
                                    <Label>Voorzitter Aanpassen</Label>
                                    <Select 
                                        value={gameState.chairpersonId || ''} 
                                        onValueChange={(val) => {
                                            setChairperson(val);
                                            toast({ title: "Voorzitter aangepast" });
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Kies nieuwe voorzitter" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(gameState.memberProfiles || {}).map(([uid, profile]: [string, any]) => (
                                                <SelectItem key={uid} value={uid}>{profile.displayName}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
                <Dialog open={isInviting} onOpenChange={setIsInviteOpen}>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6"><UserPlus className="h-3 w-3" /></Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Teamlid Uitnodigen</DialogTitle>
                            <DialogDescription>Voer het e-mailadres in voor {gameState.teamName}.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <Input type="email" placeholder="naam@voorbeeld.nl" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                        </div>
                        <DialogFooter>
                            <Button onClick={handleInvite} disabled={!inviteEmail}>Uitnodigen</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </SidebarGroupLabel>
            <SidebarGroupContent className="space-y-4">
              <div className="px-2 py-1 flex items-center justify-between bg-sidebar-accent/30 rounded text-xs text-sidebar-foreground">
                <span className="truncate mr-2 font-mono">Code: {gameState.teamId}</span>
                <Button variant="ghost" size="icon" className="h-4 w-4" onClick={copyTeamId}><Copy className="h-3 w-3" /></Button>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-muted-foreground uppercase px-2">Leden</p>
                <div className="space-y-1">
                  {gameState.memberProfiles && Object.entries(gameState.memberProfiles).map(([uid, profile]: [string, any]) => (
                    <div key={uid} className="flex items-center gap-2 px-2 py-1 text-xs text-sidebar-foreground/80">
                      <div className="relative">
                        <UserCircle className={cn("h-3 w-3 opacity-50", gameState.approvals[uid] && "text-green-500 opacity-100")} />
                        {uid === gameState.chairpersonId && <Crown className="h-2 w-2 text-amber-500 absolute -top-1.5 -right-1" />}
                      </div>
                      <span className="truncate">{profile.displayName}</span>
                    </div>
                  ))}
                </div>
              </div>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator />

          {/* Simulations Switcher */}
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupLabel>Simulaties</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {sortedSessions.map((session) => (
                  <SidebarMenuItem key={session.id}>
                    <SidebarMenuButton 
                      isActive={gameState.gameSessionId === session.id}
                      onClick={() => {
                        setGameSession(session.id);
                        setViewingRound(null); // Reset review mode when switching sessions
                      }}
                      className="h-auto py-2"
                    >
                      <div className="flex items-center gap-2 w-full">
                        {session.status === 'Completed' ? (
                          <Award className="h-4 w-4 text-primary shrink-0" />
                        ) : session.status === 'GameOver' ? (
                          <ShieldOff className="h-4 w-4 text-destructive shrink-0" />
                        ) : (
                          <Play className="h-4 w-4 text-amber-500 shrink-0" />
                        )}
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-xs font-semibold truncate">
                            {session.status === 'Completed' ? 'Afgerond' : session.status === 'GameOver' ? 'Onder Toezicht' : 'Actieve Sessie'}
                          </span>
                          <span className="text-[9px] text-muted-foreground truncate">
                            ID: {session.id.split('-').pop()}
                          </span>
                        </div>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator />
          
          <div className="flex-1 overflow-y-auto">
            {hasActiveRegulatory && gameState.localHideRegulatory && (
                <div className="p-4 group-data-[collapsible=icon]:hidden">
                    <Button variant="destructive" size="sm" className="w-full flex items-center justify-center gap-2 animate-pulse font-bold" onClick={() => setLocalHideRegulatory(false)}>
                        <ShieldAlert className="h-4 w-4" /> Vraag Toezichthouder
                    </Button>
                </div>
            )}

            <div className="p-4 group-data-[collapsible=icon]:hidden flex justify-between items-center">
                <h3 className="font-semibold text-sm text-sidebar-foreground">Geschiedenis</h3>
                <Button asChild variant="ghost" size="icon" className="h-6 w-6">
                    <Link href="/timeline"><Expand className="h-4 w-4" /></Link>
                </Button>
            </div>
            
            <div className="relative px-6 pb-4 group-data-[collapsible=icon]:hidden">
                <div className="absolute left-[0.7rem] top-0 h-full w-0.5 bg-sidebar-border -translate-x-1/2"></div>
                {groupedTimeline.map((group, index) => (
                  <button 
                    key={index} 
                    className={cn(
                        "relative pl-4 pb-6 last:pb-0 w-full text-left transition-colors hover:bg-sidebar-accent/50 rounded-r-md group/event flex flex-col gap-1",
                        gameState.viewingRound === group.round && "bg-sidebar-accent/30"
                    )}
                    onClick={() => handleEventClick(group.round)}
                  >
                    <div className="absolute -left-1 top-1.5 flex items-center justify-center w-2 h-2">
                        <div className={cn(
                          "w-2 h-2 rounded-full ring-2 ring-sidebar",
                          group.totalScore < 0 ? 'bg-destructive' : 'bg-primary',
                          gameState.viewingRound === group.round && "ring-amber-500 scale-125"
                        )}></div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <p className="text-[10px] text-muted-foreground font-bold">RONDE {group.round}</p>
                        <h4 className="font-semibold text-xs leading-tight line-clamp-1">
                          {group.report?.title || "Geen scenario details"}
                        </h4>
                        {group.decision && (
                            <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground italic line-clamp-1 pl-2 border-l">
                                    {group.decision.description}
                                </p>
                                {group.approvers && group.approvers.length > 0 && (
                                    <div className="flex flex-wrap gap-0.5 pl-2">
                                        {group.approvers.map((name: string, i: number) => (
                                            <span key={i} className="text-[7px] bg-primary/5 text-primary px-1 rounded truncate max-w-[60px]">{name}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </SidebarContent>
        <SidebarFooter>
           <SidebarSeparator />
           <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Toezichthouders">
                    <Link href="/supervision" className="w-full flex justify-between items-center">
                        <div className="flex items-center gap-2"><Landmark /><span>Toezichthouders</span></div>
                        <div className="flex items-center gap-1">
                             <afmSentiment.Icon className={`h-4 w-4 ${afmSentiment.color}`} />
                             <dnbSentiment.Icon className={`h-4 w-4 ${dnbSentiment.color}`} />
                        </div>
                    </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Mijn Teams" onClick={handleExitTeam}>
                    <LayoutGrid />
                    <span>Mijn Teams</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Uitloggen" onClick={handleLogoutAction} className="text-muted-foreground hover:text-foreground">
                    <LogOut />
                    <span>Uitloggen</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
           </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-row h-svh overflow-hidden relative">
        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex items-center justify-between p-4 border-b bg-card sticky top-0 z-10 shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="md:hidden" />
              <div>
                  <h2 className="font-semibold text-base">{title}</h2>
                  <p className="text-sm text-muted-foreground line-clamp-1">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full border">
                <Timer className={cn("h-4 w-4", timeLeft < 60 ? "text-destructive animate-pulse" : "text-primary")} />
                <span className={cn("font-mono text-sm font-bold", timeLeft < 60 && "text-destructive")}>
                  {formatTime(timeLeft)}
                </span>
              </div>
              <Button variant={showChat ? "default" : "ghost"} size="icon" className="relative" onClick={() => setShowChat(!showChat)}>
                <MessageSquare className="h-5 w-5" />
                {!showChat && <div className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full" />}
              </Button>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-background">
            {children}
          </div>
        </div>
        
        {showChat && (
          <div className="hidden md:block w-80 border-l shrink-0 animate-in slide-in-from-right duration-300">
            <Chat />
          </div>
        )}

        {showChat && (
          <div className="md:hidden fixed inset-0 z-50 bg-background animate-in slide-in-from-bottom duration-300 flex flex-col">
            <Chat onClose={() => setShowChat(false)} />
          </div>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
