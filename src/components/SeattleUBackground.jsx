import React from 'react';

/**
 * Stylized Seattle University inspired collegiate crest & SU monogram SVG
 * Used as a subtle, tasteful watermark in the background and hero banner.
 */
export function SeattleUCrest({ className = '' }) {
  return (
    <svg
      viewBox="0 0 240 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer Collegiate Shield */}
      <path
        d="M120 12L212 44V124C212 184 172 226 120 248C68 226 28 184 28 124V44L120 12Z"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {/* Inner Shield Trim */}
      <path
        d="M120 26L198 53V122C198 174 164 211 120 231C76 211 42 174 42 122V53L120 26Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="4 4"
        opacity="0.7"
      />
      {/* Top Collegiate Banner */}
      <path
        d="M58 68H182"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.6"
      />
      <text
        x="120"
        y="58"
        textAnchor="middle"
        fill="currentColor"
        fontSize="13"
        fontWeight="800"
        letterSpacing="3.5"
        fontFamily="Inter, system-ui, sans-serif"
      >
        SEATTLE U
      </text>

      {/* Bold SU Monogram */}
      <text
        x="120"
        y="148"
        textAnchor="middle"
        fill="currentColor"
        fontSize="74"
        fontWeight="900"
        letterSpacing="-2"
        fontFamily="Georgia, serif"
      >
        SU
      </text>

      {/* Stylized Redhawk Wing Accent */}
      <path
        d="M72 174C92 166 106 168 120 178C134 168 148 166 168 174"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M88 190C102 185 112 186 120 193C128 186 138 185 152 190"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Founding Year */}
      <text
        x="120"
        y="214"
        textAnchor="middle"
        fill="currentColor"
        fontSize="11"
        fontWeight="700"
        letterSpacing="3"
        fontFamily="Inter, system-ui, sans-serif"
        opacity="0.8"
      >
        EST. 1891
      </text>
    </svg>
  );
}

/**
 * Ambient page background with soft Seattle U crimson glows and a subtle
 * Seattle University crest watermark that stays calm and non-distracting.
 */
export default function SeattleUBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Warm Ambient Crimson Glows */}
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#D61F2C]/[0.06] blur-3xl dark:bg-[#FB7185]/[0.07]" />
      <div className="absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#FB7185]/[0.07] blur-3xl dark:bg-[#F43F5E]/[0.06]" />
      <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#FECDD3]/25 blur-3xl dark:bg-[#FB7185]/[0.04]" />

      {/* Subtle Seattle U Crest Watermarks */}
      <SeattleUCrest className="absolute -right-12 top-24 h-[26rem] w-[26rem] rotate-6 text-[#D61F2C]/[0.045] dark:text-[#FB7185]/[0.045]" />
      <SeattleUCrest className="absolute -left-16 bottom-12 hidden h-80 w-80 -rotate-12 text-[#D61F2C]/[0.035] dark:text-[#FB7185]/[0.035] lg:block" />
    </div>
  );
}
