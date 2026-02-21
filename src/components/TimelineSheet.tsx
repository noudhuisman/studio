"use client"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "./ui/button"
import { ScrollArea } from "./ui/scroll-area"
import { useGame } from "@/contexts/GameContext"
import { GanttChartSquare, Drama, FileText, Hand, ShieldCheck } from "lucide-react"

const eventIcons = {
  report: <FileText className="w-4 h-4 text-accent" />,
  decision: <Hand className="w-4 h-4 text-primary" />,
  event: <Drama className="w-4 h-4 text-secondary-foreground" />,
  regulatory: <ShieldCheck className="w-4 h-4 text-destructive" />
}

export function TimelineSheet() {
  const { gameState } = useGame()

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon">
          <GanttChartSquare className="h-4 w-4" />
          <span className="sr-only">Open Tijdlijn</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Tijdlijn van Gebeurtenissen</SheetTitle>
          <SheetDescription>
            Een overzicht van alle rapporten, beslissingen en belangrijke ontwikkelingen.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-8rem)] pr-4 mt-4">
          <div className="relative pl-6">
            <div className="absolute left-[1px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
            {[...gameState.history].reverse().map((event, index) => (
              <div key={index} className="relative mb-8">
                <div className="absolute -left-6 top-1.5 flex items-center justify-center w-6 h-6">
                   <span className="absolute flex h-3 w-3">
                     <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                   </span>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground">Ronde {event.round}</p>
                  <div className="flex items-center gap-2">
                    {eventIcons[event.type]}
                    <h4 className="font-semibold">{event.title}</h4>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
