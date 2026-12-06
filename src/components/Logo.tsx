import React, { useMemo } from 'react';

interface Board100LogoProps {
  size?: number;
  animate?: boolean;
  showWordmark?: boolean;
  compact?: boolean;
  className?: string;
}

export const Board100Logo: React.FC<Board100LogoProps> = ({
  size = 48,
  animate = false,
  showWordmark = false,
  compact = false,
  className = '',
}) => {
  // Exact 100 nodes arranged across two concentric rings (60 outer + 40 inner)
  const nodes = useMemo(() => {
    const pts: Array<{ x: number; y: number; r: number; opacity: number; ring: 'outer' | 'inner' }> = [];
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      pts.push({
        x: 100 + Math.cos(angle) * 84,
        y: 100 + Math.sin(angle) * 84,
        r: i % 6 === 0 ? 2.1 : 1.25,
        opacity: i % 6 === 0 ? 0.95 : 0.65,
        ring: 'outer',
      });
    }
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2 - Math.PI / 2 + 0.04;
      pts.push({
        x: 100 + Math.cos(angle) * 66,
        y: 100 + Math.sin(angle) * 66,
        r: i % 4 === 0 ? 1.85 : 1.1,
        opacity: i % 4 === 0 ? 0.85 : 0.5,
        ring: 'inner',
      });
    }
    return pts;
  }, []);

  // Subtle department sector filaments (10 radial lines connecting inner & outer rings)
  const sectorLines = useMemo(() => {
    return Array.from({ length: 10 }, (_, idx) => {
      const angle = (idx / 10) * Math.PI * 2 - Math.PI / 2;
      return {
        x1: 100 + Math.cos(angle) * 52,
        y1: 100 + Math.sin(angle) * 52,
        x2: 100 + Math.cos(angle) * 84,
        y2: 100 + Math.sin(angle) * 84,
      };
    });
  }, []);

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="THE BOARD 100 — 100-Node Collective Intelligence Emblem"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="board100GoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1DCA7" />
            <stop offset="50%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#9E7E2E" />
          </linearGradient>
          <radialGradient id="board100Glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.16" />
            <stop offset="70%" stopColor="#D4AF37" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#080809" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="100" cy="100" r="96" fill="url(#board100Glow)" />

        {/* Rotating 100-node network ring */}
        <g
          style={
            animate
              ? {
                  transformOrigin: '100px 100px',
                  animation: 'spin 64s linear infinite',
                }
              : undefined
          }
        >
          <circle
            cx="100"
            cy="100"
            r="84"
            stroke="url(#board100GoldGrad)"
            strokeWidth="0.65"
            strokeOpacity="0.35"
          />
          <circle
            cx="100"
            cy="100"
            r="66"
            stroke="#C6A66B"
            strokeWidth="0.55"
            strokeOpacity="0.28"
            strokeDasharray="2 4"
          />
          {sectorLines.map((line, i) => (
            <line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="#D4AF37"
              strokeWidth="0.6"
              strokeOpacity="0.32"
            />
          ))}
          {nodes.map((n, idx) => (
            <circle
              key={idx}
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill={n.ring === 'outer' ? '#D4AF37' : '#F1DCA7'}
              fillOpacity={n.opacity}
            />
          ))}
        </g>

        {/* Central Sanctuary Ring & Bespoke "100" Monogram */}
        <circle
          cx="100"
          cy="100"
          r="50"
          fill="#080809"
          fillOpacity="0.92"
          stroke="url(#board100GoldGrad)"
          strokeWidth="1.25"
        />
        <circle
          cx="100"
          cy="100"
          r="45"
          stroke="#C6A66B"
          strokeWidth="0.5"
          strokeOpacity="0.4"
        />
        <text
          x="100"
          y="112"
          textAnchor="middle"
          fill="url(#board100GoldGrad)"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="40"
          fontWeight="600"
          letterSpacing="1.5"
        >
          100
        </text>
      </svg>

      {showWordmark && !compact && (
        <div className="min-w-0">
          <div className="font-serif-luxury text-lg font-semibold tracking-[0.14em] text-[#F1DCA7] whitespace-nowrap">
            THE BOARD 100
          </div>
          <div className="text-[11px] tracking-[0.06em] text-[#929296] whitespace-nowrap">
            Collective Intelligence AI Boardroom
          </div>
        </div>
      )}
    </div>
  );
};
