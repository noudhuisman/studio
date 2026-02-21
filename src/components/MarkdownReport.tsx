"use client";

import React from 'react';

// Simple helper to check if a line is a numbered list item
const isNumberedList = (line: string) => /^\d+\.\s/.test(line);

export function MarkdownReport({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split('\n');

  return (
    <div className="prose prose-invert max-w-none dark:prose-invert prose-headings:font-headline prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground">
      {lines.map((line, index) => {
        const trimmedLine = line.trim();
        
        // Handle headings
        if (trimmedLine.startsWith('## ')) {
          return <h3 key={index} className="text-xl font-bold mt-6 border-b pb-2">{trimmedLine.substring(3)}</h3>;
        }
        if (trimmedLine.startsWith('# ')) {
          return <h2 key={index} className="text-2xl font-bold mt-8 border-b-2 pb-2">{trimmedLine.substring(2)}</h2>;
        }

        // Handle bullet points, bold text, etc.
        if (trimmedLine.startsWith('* ')) {
          return <p key={index} className="pl-4">&bull; {trimmedLine.substring(2)}</p>;
        }
        if (isNumberedList(trimmedLine)) {
            return <p key={index} className="pl-4">{trimmedLine}</p>;
        }

        // Handle empty lines as vertical space
        if (trimmedLine === '') {
          return <div key={index} className="py-2" />;
        }
        
        // Default paragraph
        return <p key={index}>{trimmedLine}</p>;
      })}
    </div>
  );
}
