"use client";

import * as React from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { HelpCircle } from "lucide-react"

type JargonBusterProps = {
  term: string;
  definition: string;
  children: React.ReactNode;
  className?: string;
};

export function JargonBuster({ term, definition, children, className }: JargonBusterProps) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {children}
      <Popover>
        <PopoverTrigger asChild>
            <button
                type="button"
                className="text-muted-foreground hover:text-foreground cursor-help transition-colors outline-none focus:ring-2 focus:ring-primary/20 rounded-full"
                aria-label={`Uitleg over ${term}`}
                onClick={(e) => e.stopPropagation()}
            >
                <HelpCircle className="h-4 w-4" />
            </button>
        </PopoverTrigger>
        <PopoverContent 
            className="w-[calc(100vw-3rem)] sm:w-80 p-4 shadow-xl border-2 z-[100]" 
            side="top" 
            align="center"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="space-y-2">
                <h4 className="font-bold text-sm leading-none border-b pb-2">{term}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {definition}
                </p>
                <p className="text-[10px] text-primary font-medium pt-1 text-right animate-pulse md:hidden">
                  Tik buiten dit venster om te sluiten
                </p>
            </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
