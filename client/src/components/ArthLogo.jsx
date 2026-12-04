import React from 'react';

const FULL_VIEWBOX = '0 0 620 160';
const SYMBOL_VIEWBOX = '0 0 160 160';
const SYMBOL_PATH =
  'M 96 57 H 64 C 53 57 47 63 47 72 C 47 80 53 84 64 88 L 83 94 C 94 98 100 104 100 112 C 100 121 93 127 81 127 H 49';
const PAGE_PATH =
  'M 42 20 H 94 L 128 54 V 132 Q 128 140 120 140 H 40 Q 32 140 32 132 V 28 Q 32 20 42 20 Z';
const PAGE_FOLD_PATH = 'M 94 20 V 54 H 128';

export function ArthLogo({ variant = 'full', height = 26, className = '' }) {
  const isFull = variant === 'full';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={isFull ? FULL_VIEWBOX : SYMBOL_VIEWBOX}
      height={height}
      fill="currentColor"
      role="img"
      aria-label="SpendSense"
      className={className}
      style={{ display: 'inline-block', width: 'auto', flexShrink: 0 }}
    >
      <title>SpendSense</title>
      <g>
        <rect x="0" y="0" width="160" height="160" rx="34" fill="#193F37" />
        <path d={PAGE_PATH} fill="#F6F4ED" />
        <path d={PAGE_FOLD_PATH} fill="none" stroke="#D9E2D9" strokeWidth="3" strokeLinejoin="round" />
        <path d={SYMBOL_PATH} fill="none" stroke="#193F37" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 94 128 H 111" stroke="#B67645" strokeWidth="5" strokeLinecap="round" />
      </g>
      {isFull && (
        <text
          x="184"
          y="106"
          fill="currentColor"
          fontFamily="Inter, Arial, sans-serif"
          fontSize="63"
          fontWeight="600"
          letterSpacing="-1.8"
        >
          SpendSense
        </text>
      )}
    </svg>
  );
}
