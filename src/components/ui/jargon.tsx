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
                className="text-muted-foreground hover:text-foreground cursor-help"
                aria-label={`Uitleg over ${term}`}
                onClick={(e) => e.preventDefault()}
            >
                <HelpCircle className="h-4 w-4" />
            </button>
        </PopoverTrigger>
        <PopoverContent className="w-80">
            <div className="grid gap-4">
                <div className="space-y-2">
                    <h4 className="font-medium leading-none">{term}</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {definition}
                    </p>
                </div>
            </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
