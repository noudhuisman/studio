"use client"

import React from 'react';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarSeparator } from '@/components/ui/sidebar';
import { TimelineSheet } from '@/components/TimelineSheet';
import { useGame } from '@/contexts/GameContext';
import { Badge } from './ui/badge';
import { Cookie, ShieldAlert } from 'lucide-react';
import { MAX_ROUNDS } from '@/lib/game-state';

export function GameLayout({ children, title, subtitle }: { children: React.ReactNode, title: string, subtitle: string }) {
  const { gameState } = useGame();

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <Cookie size={24}/>
             </div>
             <h1 className="font-semibold text-base text-sidebar-foreground group-data-[collapsible=icon]:hidden">PensioenMeester</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <div className="flex flex-col gap-1 p-2 group-data-[collapsible=icon]:hidden">
                <p className="text-sm font-semibold text-sidebar-foreground">Ronde {gameState.round} / {MAX_ROUNDS}</p>
                <p className="text-xs text-sidebar-foreground/70">Fonds: {gameState.fundName}</p>
              </div>
               <div className="hidden group-data-[collapsible=icon]:block text-center p-2 text-sidebar-foreground">
                  <p className="font-bold text-sm">{gameState.round}</p>
               </div>
            </SidebarMenuItem>
          </SidebarMenu>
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
          <TimelineSheet />
        </header>
        <main className="p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
