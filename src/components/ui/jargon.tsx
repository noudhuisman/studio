"use client";

import * as React from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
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
      <Tooltip>
        <TooltipTrigger asChild>
            <button
                type="button"
                className="text-muted-foreground hover:text-foreground cursor-help transition-colors"
                aria-label={`Uitleg over ${term}`}
                onClick={(e) => e.preventDefault()}
            >
                <HelpCircle className="h-4 w-4" />
            </button>
        </TooltipTrigger>
        <TooltipContent className="w-80 p-4 shadow-xl border-2" side="top">
            <div className="space-y-2">
                <h4 className="font-bold text-sm leading-none border-b pb-2">{term}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {definition}
                </p>
            </div>
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
