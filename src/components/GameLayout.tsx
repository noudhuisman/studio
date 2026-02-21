"use client"

import React from 'react';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarSeparator } from '@/components/ui/sidebar';
import { useGame } from '@/contexts/GameContext';
import { Badge } from './ui/badge';
import { Bot, Play, ShieldAlert, FileText, Hand, Drama, ShieldCheck } from 'lucide-react';
import { MAX_ROUNDS } from '@/lib/game-state';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

const CookieIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22ZM9.64645 8.64645C9.84171 8.45118 10.1583 8.45118 10.3536 8.64645L11.3536 9.64645C11.5488 9.84171 11.5488 10.1583 11.3536 10.3536C11.1583 10.5488 10.8417 10.5488 10.6464 10.3536L9.64645 9.35355C9.45118 9.15829 9.45118 8.84171 9.64645 8.64645ZM15 7C15.5523 7 16 7.44772 16 8C16 8.55228 15.5523 9 15 9C14.4477 9 14 8.55228 14 8C14 7.44772 14.4477 7 15 7ZM9 12C9.55228 12 10 12.4477 10 13C10 13.5523 9.55228 14 9 14C8.44772 14 8 13.5523 8 13C8 12.4477 8.44772 12 9 12ZM13.6464 13.6464C13.8417 13.4512 14.1583 13.4512 14.3536 13.6464L15.3536 14.6464C15.5488 14.8417 15.5488 15.1583 15.3536 15.3536C15.1583 15.5488 14.8417 15.5488 14.6464 15.3536L13.6464 14.3536C13.4512 14.1583 13.4512 13.8417 13.6464 13.6464ZM17 11C17.5523 11 18 11.4477 18 12C18 12.5523 17.5523 13 17 13C16.4477 13 16 12.5523 16 12C16 11.4477 16.4477 11 17 11Z"
      />
    </svg>
);

export function GameLayout({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) {
  const { gameState } = useGame();

  const scenarioModeText = gameState.scenarioMode === 'AI' ? 'AI Scenario' : 'Vast Scenario';

  const eventIcons = {
    report: <FileText className="w-4 h-4 text-accent" />,
    decision: <Hand className="w-4 h-4 text-primary" />,
    event: <Drama className="w-4 h-4 text-secondary-foreground" />,
    regulatory: <ShieldCheck className="w-4 h-4 text-destructive" />
  };

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <CookieIcon />
             </div>
             <h1 className="font-semibold text-base text-sidebar-foreground group-data-[collapsible=icon]:hidden">PensioenMeester</h1>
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
            </div>
          </div>
          <SidebarSeparator />
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 group-data-[collapsible=icon]:hidden">
                <h3 className="font-semibold text-sm text-sidebar-foreground">Tijdlijn</h3>
            </div>
            <div className="relative px-6 pb-4 group-data-[collapsible=icon]:hidden">
                <div className="absolute left-[0.7rem] top-0 h-full w-0.5 bg-sidebar-border -translate-x-1/2"></div>
                {[...gameState.history].reverse().map((event, index) => (
                  <div key={index} className="relative pl-4 pb-6 last:pb-0">
                    <div className="absolute -left-1 top-1.5 flex items-center justify-center w-2 h-2">
                        <div className="w-2 h-2 rounded-full bg-primary ring-2 ring-sidebar"></div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Ronde {event.round}</p>
                        <div className="flex items-center gap-2">
                            {eventIcons[event.type]}
                            <h4 className="font-semibold text-sm leading-tight">{event.title}</h4>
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
                 <SidebarMenuButton tooltip="Aanwijzingen" className="justify-between">
                    <div className="flex items-center gap-2">
                       <ShieldAlert />
                       <span className="group-data-[collapsible=icon]:hidden">Aanwijzingen</span>
                    </div>
                    <Badge variant="destructive" className="group-data-[collapsible=icon]:hidden">{gameState.regulatoryStrikes}</Badge>
                 </SidebarMenuButton>
              </SidebarMenuItem>
           </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <div>
                <h2 className="font-semibold text-base">{title}</h2>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
            </div>
          </div>
        </header>
        <main className="p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
