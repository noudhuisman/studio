
"use client"

import React from 'react';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarSeparator } from '@/components/ui/sidebar';
import { useGame } from '@/contexts/GameContext';
import { Badge } from './ui/badge';
import { Bot, Play, Landmark, FileText, Hand, Drama, ShieldCheck, Wrench, Info, Star, Expand, Smile, Meh, Frown } from 'lucide-react';
import { MAX_ROUNDS, MAX_STRIKES } from '@/lib/game-state';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import Link from 'next/link';
import { CookieLogo } from './CookieLogo';
import { Button } from './ui/button';

export function GameLayout({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) {
  const { gameState } = useGame();

  const scenarioModeText = gameState.scenarioMode === 'AI' ? 'AI Scenario' : 'Vast Scenario';

  const eventIcons: Record<string, JSX.Element> = {
    report: <FileText className="w-4 h-4 text-accent" />,
    decision: <Hand className="w-4 h-4 text-primary" />,
    event: <Drama className="w-4 h-4 text-secondary-foreground" />,
    regulatory: <ShieldCheck className="w-4 h-4 text-destructive" />,
    score: <Star className="w-4 h-4 text-amber-500" />
  };

    // Correct filtering logic for sidebar status icons
    const dnbStrikes = gameState.history.filter(e => 
        e.type === 'regulatory' && 
        e.title.includes('DNB') && 
        e.description.includes('Beoordeling: Onvoldoende')
    ).length;

    const afmStrikes = gameState.history.filter(e => 
        e.type === 'regulatory' && 
        e.title.includes('AFM') && 
        e.description.includes('Beoordeling: Onvoldoende')
    ).length;

    const getSentiment = (strikeCount: number) => {
        if (strikeCount === 0) {
            return { Icon: Smile, color: 'text-primary' };
        }
        if (strikeCount < MAX_STRIKES) {
            return { Icon: Meh, color: 'text-amber-500' };
        }
        return { Icon: Frown, color: 'text-destructive' };
    };

    const DnbSentiment = getSentiment(dnbStrikes);
    const AfmSentiment = getSentiment(afmStrikes);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <div className="p-1 rounded-lg bg-sidebar-accent">
                <CookieLogo className="h-10 w-10" />
             </div>
             <h1 className="font-semibold text-base text-sidebar-foreground group-data-[collapsible=icon]:hidden">Pensioenfonds Sim</h1>
          </div>
        </SidebarHeader>
        <SidebarContent className="gap-0">
           <div className="p-2">
            <div className="flex flex-col gap-1 p-2 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center gap-1.5">
                  {gameState.scenarioMode === 'AI' ? <Bot className="h-3 w-3 text-sidebar-foreground/70" /> : <Play className="h-3 w-3 text-sidebar-foreground/70" />}
                  <p className="text-xs font-medium text-sidebar-foreground/70">{scenarioModeText}</p>
              </div>
              <p className="text-sm font-semibold text-sidebar-foreground">Ronde {gameState.round} / {MAX_ROUNDS}</p>
              <p className="text-sm font-semibold text-sidebar-foreground">Score: <span className="font-bold">{gameState.totalScore}</span></p>
            </div>
            <div className="hidden group-data-[collapsible=icon]:block text-center p-2 text-sidebar-foreground">
                <Tooltip>
                  <TooltipTrigger className="mb-2">
                      {gameState.scenarioMode === 'AI' ? <Bot className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </TooltipTrigger>
                  <TooltipContent side="right" align="center">
                      <p>{scenarioModeText}</p>
                  </TooltipContent>
                </Tooltip>
                <p className="font-bold text-sm">{gameState.round}</p>
                 <Tooltip>
                  <TooltipTrigger className="mt-2">
                      <p className="font-bold text-sm">{gameState.totalScore}</p>
                  </TooltipTrigger>
                  <TooltipContent side="right" align="center">
                      <p>Totaalscore</p>
                  </TooltipContent>
                </Tooltip>
            </div>
          </div>
          <SidebarSeparator />
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 group-data-[collapsible=icon]:hidden flex justify-between items-center">
                <h3 className="font-semibold text-sm text-sidebar-foreground">Tijdlijn</h3>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button asChild variant="ghost" size="icon" className="h-6 w-6">
                            <Link href="/timeline">
                                <Expand className="h-4 w-4" />
                            </Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" align="center">
                        <p>Volledig scherm</p>
                    </TooltipContent>
                </Tooltip>
            </div>
            <div className="relative px-6 pb-4 group-data-[collapsible=icon]:hidden">
                <div className="absolute left-[0.7rem] top-0 h-full w-0.5 bg-sidebar-border -translate-x-1/2"></div>
                {[...gameState.history].reverse().map((event, index) => (
                  <div key={index} className="relative pl-4 pb-6 last:pb-0">
                    <div className="absolute -left-1 top-1.5 flex items-center justify-center w-2 h-2">
                        <div className={`w-2 h-2 rounded-full ${event.type === 'score' && event.score && event.score < 0 ? 'bg-destructive' : 'bg-primary'} ring-2 ring-sidebar`}></div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Ronde {event.round}</p>
                        <div className="flex items-center gap-2">
                            {eventIcons[event.type]}
                            <h4 className="font-semibold text-sm leading-tight">{event.title} {event.score ? `(${event.score > 0 ? '+':''}${event.score})` : ''}</h4>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{event.description}</p>
                    </div>
                  </div>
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
                        <div className="flex items-center gap-2">
                            <Landmark />
                            <span className="group-data-[collapsible=icon]:hidden">Toezichthouders</span>
                        </div>
                        <div className="group-data-[collapsible=icon]:hidden flex items-center gap-1.5">
                             <Tooltip>
                                <TooltipTrigger onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                    <DnbSentiment.Icon className={`h-5 w-5 ${DnbSentiment.color}`} />
                                </TooltipTrigger>
                                <TooltipContent side="right" align="center"><p>DNB: {dnbStrikes} aanwijzing(en)</p></TooltipContent>
                            </Tooltip>
                             <Tooltip>
                                <TooltipTrigger onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                   <AfmSentiment.Icon className={`h-5 w-5 ${AfmSentiment.color}`} />
                                </TooltipTrigger>
                                <TooltipContent side="right" align="center"><p>AFM: {afmStrikes} aanwijzing(en)</p></TooltipContent>
                            </Tooltip>
                            {gameState.regulatoryStrikes > 0 && (
                                <Badge variant="secondary" className="h-5 px-1.5 text-xs font-bold bg-sidebar-accent text-sidebar-accent-foreground">
                                    {gameState.regulatoryStrikes}
                                </Badge>
                            )}
                        </div>
                    </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Content Editor">
                    <Link href="/admin">
                        <Wrench />
                        <span className="group-data-[collapsible=icon]:hidden">Content Editor</span>
                    </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Over het spel">
                    <Link href="/about">
                        <Info />
                        <span className="group-data-[collapsible=icon]:hidden">Over het Spel</span>
                    </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
           </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex items-center justify-between p-4 border-b bg-card sticky top-0 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <div>
                <h2 className="font-semibold text-base">{title}</h2>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          {/* Mobile score display */}
          <div className="flex items-center gap-3 md:hidden">
              <div className="text-right">
                  <p className="text-xs font-semibold text-muted-foreground">Score</p>
                  <p className="font-bold text-base text-primary">{gameState.totalScore}</p>
              </div>
              <div className="text-right">
                  <p className="text-xs font-semibold text-muted-foreground">Ronde</p>
                  <p className="font-bold text-base">{gameState.round}<span className="font-normal text-muted-foreground">/{MAX_ROUNDS}</span></p>
              </div>
          </div>
        </header>
        <div className="p-4 md:p-6 flex-grow overflow-y-auto">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
