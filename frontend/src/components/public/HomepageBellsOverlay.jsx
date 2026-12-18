import React from 'react';

const HomepageBellsOverlay = () => (
  <>
    <div className="homepage-bells-wrap" aria-hidden="true">
      <svg
        className="homepage-bells-svg"
        viewBox="0 0 180 210"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="tgsBellGoldMain" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="28%" stopColor="#FACC15" />
            <stop offset="68%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id="tgsBellGoldHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tgsBellRibbonRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="55%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="tgsBellCordGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <filter id="tgsBellDropShadow" x="-15%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.32" />
          </filter>
        </defs>

        <g filter="url(#tgsBellDropShadow)">
          {/* Top Hanging Strings */}
          <line x1="92" y1="0" x2="92" y2="28" stroke="url(#tgsBellCordGrad)" strokeWidth="2.4" />
          <line x1="92" y1="24" x2="46" y2="74" stroke="url(#tgsBellCordGrad)" strokeWidth="1.8" />
          <line x1="92" y1="24" x2="136" y2="88" stroke="url(#tgsBellCordGrad)" strokeWidth="1.8" />
          <line x1="92" y1="24" x2="92" y2="112" stroke="url(#tgsBellCordGrad)" strokeWidth="2" />

          {/* Pine / Holly Foliage Cluster at Top */}
          <path
            d="M42,26 C56,12 76,16 92,26 C108,16 128,12 142,26 C126,34 110,34 92,28 C74,34 58,34 42,26 Z"
            fill="#15803D"
          />
          <path
            d="M52,32 C64,22 78,24 92,30 C106,24 120,22 132,32 C118,38 104,37 92,32 C80,37 66,38 52,32 Z"
            fill="#22C55E"
            opacity="0.9"
          />

          {/* Left Hanging Bell */}
          <g className="homepage-bell-swing-left" style={{ transformOrigin: '46px 72px' }}>
            <circle cx="46" cy="74" r="4" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
            <path
              d="M46,76 C35,76 28,85 26,99 L21,114 C20,117 22,119 26,119 H66 C70,119 72,117 71,114 L66,99 C64,85 57,76 46,76 Z"
              fill="url(#tgsBellGoldMain)"
              stroke="#FEF08A"
              strokeWidth="1"
            />
            <path
              d="M36,83 C32,90 30,101 28,113"
              stroke="url(#tgsBellGoldHighlight)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <ellipse cx="46" cy="119" rx="22" ry="3.2" fill="#92400E" />
            <circle cx="46" cy="123" r="4.5" fill="#FACC15" stroke="#92400E" strokeWidth="1" />
          </g>

          {/* Right Hanging Bell */}
          <g className="homepage-bell-swing-right" style={{ transformOrigin: '136px 86px' }}>
            <circle cx="136" cy="88" r="3.8" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
            <path
              d="M136,90 C126,90 120,98 118,111 L113,125 C112,128 114,130 118,130 H154 C158,130 160,128 159,125 L154,111 C152,98 146,90 136,90 Z"
              fill="url(#tgsBellGoldMain)"
              stroke="#FEF08A"
              strokeWidth="1"
            />
            <path
              d="M127,97 C124,103 122,113 120,124"
              stroke="url(#tgsBellGoldHighlight)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <ellipse cx="136" cy="130" rx="20" ry="3" fill="#92400E" />
            <circle cx="136" cy="134" r="4.2" fill="#FACC15" stroke="#92400E" strokeWidth="1" />
          </g>

          {/* Center Main Hanging Bell (Lower & Larger) */}
          <g className="homepage-bell-swing-center" style={{ transformOrigin: '92px 110px' }}>
            <circle cx="92" cy="112" r="4.5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.4" />
            <path
              d="M92,115 C78,115 69,126 67,144 L60,163 C59,167 62,170 67,170 H117 C122,170 125,167 124,163 L117,144 C115,126 106,115 92,115 Z"
              fill="url(#tgsBellGoldMain)"
              stroke="#FEF08A"
              strokeWidth="1.2"
            />
            <path
              d="M79,123 C74,132 72,146 69,162"
              stroke="url(#tgsBellGoldHighlight)"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <ellipse cx="92" cy="170" rx="28" ry="4" fill="#92400E" />
            <circle cx="92" cy="175" r="5.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
          </g>

          {/* Festive Red Bow & Berries on Top */}
          <path d="M92,30 C76,14 58,20 66,35 C72,44 85,38 92,32 Z" fill="url(#tgsBellRibbonRed)" stroke="#FCA5A5" strokeWidth="0.9" />
          <path d="M92,30 C108,14 126,20 118,35 C112,44 99,38 92,32 Z" fill="url(#tgsBellRibbonRed)" stroke="#FCA5A5" strokeWidth="0.9" />
          <path d="M88,33 L74,62 L84,56 L92,35 Z" fill="#B91C1C" />
          <path d="M96,33 L110,62 L100,56 L92,35 Z" fill="#DC2626" />
          <circle cx="92" cy="31" r="6" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="72" cy="24" r="3" fill="#EF4444" />
          <circle cx="112" cy="24" r="3" fill="#EF4444" />

          {/* Subtle Golden Sparkles */}
          <path d="M24,62 L26,67 L31,69 L26,71 L24,76 L22,71 L17,69 L22,67 Z" fill="#FEF08A" opacity="0.9" />
          <path d="M156,74 L157.5,78 L161.5,79.5 L157.5,81 L156,85 L154.5,81 L150.5,79.5 L154.5,78 Z" fill="#FEF08A" opacity="0.85" />
          <path d="M132,160 L133.5,164 L137.5,165.5 L133.5,167 L132,171 L130.5,167 L126.5,165.5 L130.5,164 Z" fill="#FDE68A" opacity="0.8" />
        </g>
      </svg>
    </div>

    <style>{`
      @keyframes tgsBellSwayLeft {
        0%, 100% { transform: rotate(-3.5deg); }
        50% { transform: rotate(3.5deg); }
      }
      @keyframes tgsBellSwayRight {
        0%, 100% { transform: rotate(3.5deg); }
        50% { transform: rotate(-3.5deg); }
      }
      @keyframes tgsBellSwayCenter {
        0%, 100% { transform: rotate(-2.4deg); }
        50% { transform: rotate(2.4deg); }
      }

      .homepage-bells-wrap {
        position: fixed;
        top: 61px;
        right: clamp(6px, 1.2vw, 22px);
        width: clamp(98px, 10vw, 152px);
        pointer-events: none;
        z-index: 36;
        user-select: none;
      }

      .homepage-bells-svg {
        width: 100%;
        height: auto;
        display: block;
      }

      .homepage-bell-swing-left {
        animation: tgsBellSwayLeft 3.8s ease-in-out infinite;
      }

      .homepage-bell-swing-right {
        animation: tgsBellSwayRight 4.1s ease-in-out infinite;
      }

      .homepage-bell-swing-center {
        animation: tgsBellSwayCenter 4.6s ease-in-out infinite;
      }

      @media (max-width: 640px) {
        .homepage-bells-wrap {
          top: 58px;
          right: 4px;
          width: 78px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .homepage-bell-swing-left,
        .homepage-bell-swing-right,
        .homepage-bell-swing-center {
          animation: none !important;
        }
      }
    `}</style>
  </>
);

export default HomepageBellsOverlay;
