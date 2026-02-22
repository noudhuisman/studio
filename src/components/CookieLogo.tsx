"use client";

import React from 'react';

export const CookieLogo = ({ className }: { className?: string }) => (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Pensioenfonds Sim Logo"
    >
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
          <feOffset dx="1" dy="1" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.3" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* Chef Hat */}
      <g transform="translate(25, 2)" filter="url(#shadow)">
        <path d="M25,2 C35,2 45,8 45,18 Q48,25 40,28 T25,30 T10,28 Q2,25 5,18 C5,8 15,2 25,2 Z" fill="#FFFFFF" />
        <rect x="5" y="30" width="40" height="8" rx="2" fill="#FFFFFF" />
        <rect x="2" y="38" width="46" height="5" fill="#E0E0E0" />
      </g>
      
      {/* Cookie 1 */}
      <g transform="translate(12, 50)" filter="url(#shadow)">
        <circle cx="20" cy="20" r="18" fill="#D2A679" />
        <circle cx="15" cy="15" r="2" fill="#6B4226" />
        <circle cx="28" cy="12" r="1.5" fill="#6B4226" />
        <circle cx="25" cy="28" r="2.5" fill="#6B4226" />
        <circle cx="12" cy="29" r="1" fill="#6B4226" />
        <circle cx="32" cy="22" r="1.2" fill="#6B4226" />
      </g>
      
      {/* Cookie 2 */}
      <g transform="translate(48, 48)" filter="url(#shadow)">
          <circle cx="25" cy="25" r="20" fill="#E6BE8A" />
          <circle cx="20" cy="18" r="2.2" fill="#58371F" />
          <circle cx="33" cy="15" r="1.8" fill="#58371F" />
          <circle cx="30" cy="33" r="2.8" fill="#58371F" />
          <circle cx="15" cy="35" r="1.5" fill="#58371F" />
          <circle cx="38" cy="25" r="1.4" fill="#58371F" />
      </g>
    </svg>
  );
