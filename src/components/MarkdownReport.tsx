"use client";

import React from 'react';

const isNumberedList = (line: string) => /^\d+\.\s/.test(line);

export function MarkdownReport({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, index) => {
        const trimmedLine = line.trim();
        
        if (trimmedLine.startsWith('## ')) {
          return <h3 key={index} className="text-base font-semibold mt-4 border-b pb-1">{trimmedLine.substring(3)}</h3>;
        }
        if (trimmedLine.startsWith('# ')) {
          return <h2 key={index} className="text-lg font-semibold mt-2 border-b-2 pb-1">{trimmedLine.substring(2)}</h2>;
        }

        if (trimmedLine.startsWith('* ')) {
          return <p key={index} className="pl-4 text-sm text-muted-foreground">&bull; {trimmedLine.substring(2)}</p>;
        }
        if (isNumberedList(trimmedLine)) {
            return <p key={index} className="pl-4 text-sm text-muted-foreground">{trimmedLine}</p>;
        }

        if (trimmedLine === '') {
          return null;
        }
        
        return <p key={index} className="text-sm text-muted-foreground">{trimmedLine}</p>;
      })}
    </div>
  );
}
