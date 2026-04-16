
"use client"

import React, { useState, useEffect, useRef } from 'react';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarSeparator, SidebarGroup, SidebarGroupLabel, SidebarGroupContent } from '@/components/ui/sidebar';
import { useGame } from '@/contexts/GameContext';
import { Bot, Play, Landmark, FileText, Hand, Drama, ShieldCheck, Star, Expand, Smile, Meh, Frown, History, MessageSquare, Clock, Timer, Users, Copy, UserCircle, LogOut, Crown, Settings, ShieldAlert, LayoutGrid, Award, ShieldOff, AlertCircle, Save, HelpCircle, AlertTriangle } from 'lucide-react';
import { MAX_ROUNDS } from '@/lib/game-state';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import Link from 'next/link';
import { CookieLogo } from './CookieLogo';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import Chat from './Chat';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, collection, query, orderBy, limit } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { GameInstructions } from './GameInstructions';

export function GameLayout({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) {
  const { gameState, setViewingRound, setViewingIntervention, logout, setChairperson, updateTeamName, setLocalHideRegulatory, setLocalHideCrisis, setTeam, setGameSession, failRoundByTimeout, leaveTeam } = useGame();
  const { toast } = useToast();
  const db = useFirestore();
  const router = useRouter();
  const [showChat, setShowChat] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);
  const [editableTeamName, setEditableTeamName] = useState(gameState.teamName || '');
  
  const [canShowSidebarIntervention, setCanShowSidebarIntervention] = useState(false);
  const lastQuestionRef = useRef<string | null>(null);
  const lastNotifiedMsgId = useRef<string | null>(null);

  useEffect(() => {
    if (gameState.teamName) {
        setEditableTeamName(gameState.teamName);
    }
  }, [gameState.teamName]);

  useEffect(() => {
    const questionText = gameState.activeRegulatoryQuestion?.question;
    if (!questionText) {
      setCanShowSidebarIntervention(false);
      lastQuestionRef.current = null;
      return;
    }

    if (questionText !== lastQuestionRef.current) {
      setCanShowSidebarIntervention(false);
      lastQuestionRef.current = questionText;
      const timer = setTimeout(() => {
        setCanShowSidebarIntervention(true);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [gameState.activeRegulatoryQuestion?.question]);

  const latestMessageRef = useMemoFirebase(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return null;
    return query(
      collection(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId, 'chatMessages'),
      orderBy('timestamp', 'desc'),
      limit(1)
    );
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const { data: latestMsg } = useCollection(latestMessageRef);

  useEffect(() => {
    if (showChat) {
      setHasUnread(false);
      if (latestMsg && latestMsg.length > 0) {
        const time = latestMsg[0].timestamp?.toMillis?.() || Date.now();
        localStorage.setItem(`lastReadChat_${gameState.gameSessionId}`, time.toString());
      }
    } else if (latestMsg && latestMsg.length > 0) {
      const msg = latestMsg[0];
      const isFromOthers = msg.senderId !== gameState.user?.uid;
      const msgTime = msg.timestamp?.toMillis?.() || 0;
      const lastRead = parseInt(localStorage.getItem(`lastReadChat_${gameState.gameSessionId}`) || "0");

      if (msgTime > lastRead && isFromOthers) {
        setHasUnread(true);

        // Browser Notification Logic
        if (msg.id !== lastNotifiedMsgId.current) {
          lastNotifiedMsgId.current = msg.id;
          
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`Nieuw bericht in ${gameState.teamName}`, {
              body: `${msg.senderName}: ${msg.content}`,
            });
          }
        }
      }
    }
  }, [latestMsg, showChat, gameState.gameSessionId, gameState.user?.uid, gameState.teamName]);

  const sessionsColRef = useMemoFirebase(() => {
    if (!db || !gameState.teamId) return null;
    return collection(db, 'teams', gameState.teamId, 'gameSessions');
  }, [db, gameState.teamId]);
  
  const { data: teamSessions } = useCollection(sessionsColRef);

  const sortedSessions = React.useMemo(() => {
    if (!teamSessions) return [];
    return [...teamSessions].sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
    });
  }, [teamSessions]);

  useEffect(() => {
    if (gameState.timerMode !== 'none' && gameState.timeLeft === 0 && (gameState.round >= 2 && gameState.round <= 14) && !gameState.viewingRound && !gameState.viewingInterventionIndex && gameState.transitionStep === 'none' && (!gameState.localHideCrisis || gameState.round !== 7)) {
        if (gameState.user?.uid === gameState.chairpersonId) {
            failRoundByTimeout();
            toast({
                variant: "destructive",
                title: "TIJD VERSTREKEN",
                description: "De AFM heeft ingegrepen omdat het bestuur niet tijdig tot een besluit kon komen."
            });
        }
    }
  }, [gameState.timeLeft, gameState.round, gameState.user, gameState.chairpersonId, gameState.viewingRound, gameState.viewingInterventionIndex, gameState.transitionStep, failRoundByTimeout, toast, gameState.timerMode, gameState.localHideCrisis]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (gameState.timerMode === 'daily') {
        return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const copyTeamId = () => {
    if (gameState.teamId) {
      navigator.clipboard.writeText(gameState.teamId);
      toast({ title: "Team Code gekopieerd!", description: "Deel deze code met je teamgenoten." });
    }
  };

  const handleExitTeam = () => {
    setTeam("", ""); 
    setGameSession("");
    router.push('/');
  };

  const handleLeaveTeamAction = async () => {
    if (confirm('Weet u zeker dat u dit team wilt verlaten?')) {
        await leaveTeam();
        toast({ title: "Team verlaten" });
        router.push('/');
    }
  };

  const handleLogoutAction = async () => {
    await logout();
    router.push('/');
  }

  const handleSaveTeamName = () => {
    if (editableTeamName.trim() && editableTeamName !== gameState.teamName) {
        updateTeamName(editableTeamName);
        toast({ title: "Teamnaam bijgewerkt" });
    }
  };

  const scenarioModeText = gameState.scenarioMode === 'AI' ? 'AI' : 'Vast';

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

  const handleEventClick = (item: any) => {
    if (item.type === 'intervention') {
        setViewingIntervention(item.historyIndex);
    } else {
        setViewingRound(item.round);
    }
  };

  const hasActiveRegulatory = !!(gameState.activeRegulatoryQuestion || gameState.lastRegulatoryEvaluation);
  const isCrisisActive = gameState.round === 7;

  const flatTimeline = React.useMemo(() => {
    const items: any[] = [];
    const rounds = [...new Set(gameState.history.map(e => e.round))].sort((a, b) => b - a);

    rounds.forEach(r => {
        const events = gameState.history.filter(e => e.round === r);
        
        const regulatoryEvents = events.filter(e => e.type === 'regulatory').reverse();
        regulatoryEvents.forEach((reg) => {
            const historyIndex = gameState.history.indexOf(reg);
            items.push({
                id: `reg-${historyIndex}`,
                type: 'intervention',
                round: r,
                title: `${reg.regulator} Interventie`,
                score: reg.score,
                regulator: reg.regulator,
                historyIndex
            });
        });

        const report = events.find(e => e.type === 'report');
        const decision = events.find(e => e.type === 'decision');
        const scores = events.filter(e => e.type === 'score');
        
        if (report || decision || r === 1) {
            items.push({
                id: `round-${r}`,
                type: 'round',
                round: r,
                title: report?.title || (r === 1 ? "Inrichting Fonds" : `Overzicht Ronde ${r}`),
                totalScore: scores.reduce((acc, s) => acc + (s.score || 0), 0)
            });
        }
    });
    return items;
  }, [gameState.history]);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-2 shrink-0">
          <div className="flex items-center gap-2">
             <div className="p-1 rounded-lg bg-sidebar-accent">
                <CookieLogo className="h-8 w-8" />
             </div>
             <h1 className="font-bold text-sm text-sidebar-foreground group-data-[collapsible=icon]:hidden">Pensioenfonds Sim</h1>
          </div>
        </SidebarHeader>
        <SidebarContent className="gap-0">
           <div className="p-2 shrink-0">
            <div className="flex flex-col gap-0.5 p-1 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold text-sidebar-foreground/60 uppercase">Ronde {gameState.viewingRound ?? gameState.round} / {MAX_ROUNDS}</p>
                <div className="flex items-center gap-1">
                    {gameState.scenarioMode === 'AI' ? <Bot className="h-3 w-3 opacity-50" /> : <Play className="h-3 w-3 opacity-50" />}
                    <span className="text-[10px] font-medium opacity-50">{scenarioModeText}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-sidebar-foreground">Score: {gameState.totalScore}</p>
                {(gameState.viewingRound || gameState.viewingInterventionIndex !== null) && (
                    <Button variant="ghost" size="icon" className="h-5 w-5 text-amber-500" onClick={() => { setViewingRound(null); setViewingIntervention(null); }}>
                        <History className="h-3 w-3" />
                    </Button>
                )}
              </div>
            </div>
          </div>
          <SidebarSeparator />
          
          <SidebarGroup className="group-data-[collapsible=icon]:hidden py-1">
            <SidebarGroupLabel className="flex items-center justify-between w-full h-6 px-2">
                <span className="text-[9px] font-bold uppercase truncate tracking-wider">Bestuur: {gameState.teamName}</span>
                <div className="flex gap-1">
                    {!gameState.user?.isAnonymous && (
                        <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => setIsSettingsOpen(true)}><Settings className="h-2.5 w-2.5" /></Button>
                    )}
                </div>
            </SidebarGroupLabel>
            <SidebarGroupContent className="space-y-1">
              <div className="px-2 py-0.5 flex items-center justify-between bg-sidebar-accent/20 rounded text-[8px] text-sidebar-foreground/70 mx-2">
                <span className="truncate mr-1 font-mono">Code: {gameState.teamId}</span>
                <Button variant="ghost" size="icon" className="h-3 w-3" onClick={copyTeamId}><Copy className="h-2 w-2" /></Button>
              </div>
              
              <div className="flex flex-wrap gap-1.5 px-3 py-1">
                  {gameState.memberProfiles && Object.entries(gameState.memberProfiles).map(([uid, profile]: [string, any]) => (
                    <Tooltip key={uid}>
                        <TooltipTrigger asChild>
                            <div className="relative cursor-help">
                                <UserCircle className={cn(
                                    "h-5 w-5 transition-all duration-300", 
                                    (gameState.approvals[uid] || uid === gameState.chairpersonId) ? "text-primary opacity-100 scale-110" : "text-muted-foreground opacity-40"
                                )} />
                                {uid === gameState.chairpersonId && (
                                    <div className="absolute -top-1.5 -right-1.5 bg-background rounded-full p-0.5 shadow-sm border border-amber-200">
                                        <Crown className="h-2 w-2 text-amber-500" />
                                    </div>
                                )}
                            </div>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="text-[10px] flex flex-col gap-0.5 py-1 px-2">
                            <span className="font-bold">{profile.displayName}</span>
                            <span className="text-[8px] opacity-70">{uid === gameState.chairpersonId ? "Voorzitter (VZ)" : "Bestuurslid"}</span>
                            <span className={cn("text-[8px] font-medium", (gameState.approvals[uid] || uid === gameState.chairpersonId) ? "text-green-500" : "text-amber-500")}>
                                {(gameState.approvals[uid] || uid === gameState.chairpersonId) ? "Akkoord gegeven" : "Nog niet akkoord"}
                            </span>
                        </TooltipContent>
                    </Tooltip>
                  ))}
              </div>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator />

          <SidebarGroup className="group-data-[collapsible=icon]:hidden py-1">
            <SidebarGroupLabel className="h-5 px-2 text-[9px] font-bold uppercase tracking-wider">Simulaties ({sortedSessions.length})</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {sortedSessions.slice(0, 5).map((session, idx) => {
                  const simNumber = session.sessionNumber || (sortedSessions.length - idx);
                  return (
                    <SidebarMenuItem key={session.id}>
                      <SidebarMenuButton 
                        isActive={gameState.gameSessionId === session.id}
                        onClick={() => {
                          setGameSession(session.id);
                          setViewingRound(null);
                          setViewingIntervention(null);
                        }}
                        className="h-6 py-0.5 px-2"
                      >
                        <div className="flex items-center gap-2 w-full">
                          {session.status === 'Completed' ? (
                            <Award className="h-3 w-3 text-primary shrink-0" />
                          ) : session.status === 'GameOver' ? (
                            <ShieldOff className="h-3 w-3 text-destructive shrink-0" />
                          ) : (
                            <Play className="h-3 w-3 text-amber-500 shrink-0" />
                          )}
                          <span className="text-[9px] font-semibold truncate leading-none">
                              Simulatie {simNumber}: {session.status === 'Completed' ? 'Afgerond' : session.status === 'GameOver' ? 'Onder Toezicht' : 'Actief'}
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator />
          
          <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
            {hasActiveRegulatory && gameState.localHideRegulatory && canShowSidebarIntervention && (
                <div className="p-2 group-data-[collapsible=icon]:hidden shrink-0">
                    <Button variant="destructive" size="sm" className="w-full flex items-center justify-center gap-2 animate-pulse text-[10px] h-8 font-bold" onClick={() => setLocalHideRegulatory(false)}>
                        <ShieldAlert className="h-3 w-3" /> Interventie
                    </Button>
                </div>
            )}

            {isCrisisActive && gameState.localHideCrisis && (
                <div className="p-2 group-data-[collapsible=icon]:hidden shrink-0">
                    <Button variant="destructive" size="sm" className="w-full flex items-center justify-center gap-2 animate-urgent-glow text-[10px] h-8 font-bold bg-red-600 hover:bg-red-700" onClick={() => setLocalHideCrisis(false)}>
                        <AlertTriangle className="h-3 w-3" /> WERELDNIEUWS
                    </Button>
                </div>
            )}

            <div className="p-3 group-data-[collapsible=icon]:hidden flex justify-between items-center shrink-0">
                <h3 className="font-bold text-[10px] uppercase text-sidebar-foreground/60 tracking-wider">Geschiedenis</h3>
                <Button asChild variant="ghost" size="icon" className="h-5 w-5">
                    <Link href="/timeline"><Expand className="h-3 w-3" /></Link>
                </Button>
            </div>
            
            <div className="relative px-4 pb-4 group-data-[collapsible=icon]:hidden flex-1 overflow-y-auto min-h-0">
                <div className="absolute left-[0.6rem] top-0 h-full w-0.5 bg-sidebar-border -translate-x-1/2"></div>
                {flatTimeline.map((item) => (
                  <button 
                    key={item.id} 
                    className={cn(
                        "relative pl-4 pb-4 last:pb-0 w-full text-left transition-colors hover:bg-sidebar-accent/50 rounded-r-md group/event flex flex-col gap-0.5",
                        ((gameState.viewingRound === item.round && item.type === 'round') || (gameState.viewingInterventionIndex === item.historyIndex && item.type === 'intervention')) && "bg-sidebar-accent/30",
                        item.type === 'intervention' && "py-1"
                    )}
                    onClick={() => handleEventClick(item)}
                  >
                    <div className="absolute -left-1.5 top-1 flex items-center justify-center w-3 h-3">
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full ring-2 ring-sidebar",
                          item.type === 'intervention' ? 'bg-destructive' : 'bg-primary',
                          ((gameState.viewingRound === item.round && item.type === 'round') || (gameState.viewingInterventionIndex === item.historyIndex && item.type === 'intervention')) && "ring-amber-500 scale-125"
                        )}></div>
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex justify-between items-center w-full">
                            <p className={cn("text-[8px] font-bold", item.type === 'intervention' ? 'text-destructive' : 'text-muted-foreground')}>
                                {item.type === 'intervention' ? 'INTERVENTIE' : `RONDE ${item.round}`}
                            </p>
                            {(item.totalScore !== 0 || item.score !== undefined) && (
                                <span className={cn("text-[8px] font-bold", (item.totalScore > 0 || item.score === 0) ? "text-primary" : "text-destructive")}>
                                    {item.totalScore > 0 || item.score > 0 ? '+' : ''}{item.totalScore ?? item.score}
                                </span>
                            )}
                        </div>
                        <h4 className={cn("font-bold text-[10px] leading-tight truncate", item.type === 'intervention' && "text-destructive flex items-center gap-1")}>
                          {item.type === 'intervention' && <Landmark className="h-2 w-2" />}
                          {item.title}
                        </h4>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </SidebarContent>
        <SidebarFooter className="p-1">
           <SidebarSeparator />
           <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Toezichthouders" className="h-8">
                    <Link href="/supervision" className="w-full flex justify-between items-center px-2">
                        <div className="flex items-center gap-2"><Landmark className="h-3.5 w-3.5" /><span className="text-xs">Toezicht</span></div>
                        <div className="flex items-center gap-1">
                             <afmSentiment.Icon className={`h-3 w-3 ${afmSentiment.color}`} />
                             <dnbSentiment.Icon className={`h-3 w-3 ${dnbSentiment.color}`} />
                        </div>
                    </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <div className="px-2 py-1">
                <div className="h-px bg-sidebar-border w-full" />
              </div>

              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Speluitleg" onClick={() => setIsInstructionsOpen(true)} className="h-8 px-2">
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span className="text-xs">Speluitleg</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Mijn Teams" onClick={handleExitTeam} className="h-8 px-2">
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="text-xs">Mijn Teams</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Uitloggen" onClick={handleLogoutAction} className="h-8 px-2 text-muted-foreground hover:text-foreground">
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="text-xs">Uitloggen</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
           </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-row h-svh overflow-hidden relative">
        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex items-center justify-between p-3 border-b bg-card sticky top-0 z-10 shrink-0">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="md:hidden" />
              <div>
                  <h2 className="font-bold text-sm leading-tight">{title}</h2>
                  <p className="text-[10px] text-muted-foreground line-clamp-1">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {gameState.timerMode !== 'none' && (
                <div className="flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded-full border">
                  {gameState.timerMode === 'daily' ? <Clock className="h-3.5 w-3.5 text-primary" /> : <Timer className={cn("h-3.5 w-3.5", gameState.timeLeft < 60 ? "text-destructive animate-pulse" : "text-primary")} />}
                  <span className={cn("font-mono text-xs font-bold", gameState.timeLeft < 60 && gameState.timerMode === 'minutes' && "text-destructive")}>
                    {formatTime(gameState.timeLeft)}
                  </span>
                </div>
              )}
              <button 
                onClick={() => setShowChat(!showChat)}
                className={cn(
                  "relative flex items-center justify-center h-8 w-8 rounded-md transition-colors",
                  showChat ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <MessageSquare className="h-4 w-4" />
                {hasUnread && !showChat && (
                  <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-destructive rounded-full border-2 border-background animate-pulse" />
                )}
              </button>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-background">
            {children}
          </div>
        </div>
        
        {showChat && (
          <div className="hidden md:block w-72 border-l shrink-0 animate-in slide-in-from-right duration-300">
            <Chat />
          </div>
        )}

        {showChat && (
          <div className="md:hidden fixed inset-0 z-50 bg-background animate-in slide-in-from-bottom duration-300 flex flex-col">
            <Chat onClose={() => setShowChat(false)} />
          </div>
        )}
      </SidebarInset>

      {/* Team Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Team Instellingen</DialogTitle>
                <DialogDescription>Pas de instellingen for {gameState.teamName} aan.</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
                <div className="space-y-2">
                    <Label htmlFor="team-name">Teamnaam Wijzigen</Label>
                    <div className="flex gap-2">
                        <Input 
                            id="team-name"
                            value={editableTeamName}
                            onChange={(e) => setEditableTeamName(e.target.value)}
                            placeholder="Nieuwe teamnaam..."
                        />
                        <Button size="icon" onClick={handleSaveTeamName} disabled={!editableTeamName.trim() || editableTeamName === gameState.teamName}>
                            <Save className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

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

                <div className="pt-4 border-t">
                    <Button variant="destructive" className="w-full" onClick={handleLeaveTeamAction}>
                        <LogOut className="mr-2 h-4 w-4" /> Team Verlaten
                    </Button>
                    <p className="text-[10px] text-muted-foreground mt-2 text-center italic">
                        U wordt uit de ledenlijst van dit team verwijderd.
                    </p>
                </div>
            </div>
        </DialogContent>
      </Dialog>

      {/* Game Instructions Dialog */}
      <Dialog open={isInstructionsOpen} onOpenChange={setIsInstructionsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                    <HelpCircle className="h-6 w-6 text-primary" /> Speluitleg & Regels
                </DialogTitle>
                <DialogDescription>Alles over het verloop van de PensioenMeester simulatie.</DialogDescription>
            </DialogHeader>
            <GameInstructions />
            <DialogFooter>
                <Button onClick={() => setIsInstructionsOpen(false)}>Begrepen</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
