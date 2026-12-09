import React, { useEffect, useState } from 'react';
import { VisualType } from '../types/store';

interface ProductVisualProps {
  imageUrl?: string;
  visualType: VisualType;
  primaryColor: string;
  secondaryColor: string;
  title: string;
  angle?: 'front' | 'angle' | 'detail';
  className?: string;
}

/**
 * Renders either the generated commercial studio photograph (with resilient error fallback)
 * or a crisp, multi-layered custom studio SVG illustration tailored to the product type.
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  visualType,
  primaryColor,
  secondaryColor,
  title,
  angle = 'front',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed && angle === 'front') {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-stone-100 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  const transformStyle =
    angle === 'angle'
      ? 'scale(1.06) rotate(-4deg)'
      : angle === 'detail'
        ? 'scale(1.24) translateY(-4%)'
        : 'scale(1)';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-slate-50 via-stone-50 to-stone-100 ${className}`}
    >
      {/* Subtle studio plinth lighting */}
      <div
        className="absolute inset-x-8 bottom-4 h-6 rounded-full opacity-20 blur-md pointer-events-none"
        style={{ background: `radial-gradient(ellipse at center, #0f172a 0%, transparent 72%)` }}
      />
      <svg
        viewBox="0 0 240 180"
        className="w-4/5 h-4/5 transition-transform duration-300"
        style={{ transform: transformStyle }}
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id={`g-${visualType}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="1" />
            <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {renderGlyph(visualType, primaryColor, secondaryColor)}
      </svg>
    </div>
  );
};

function renderGlyph(type: VisualType, p: string, s: string) {
  switch (type) {
    case 'headphones':
      return (
        <g>
          <path d="M58 102 C58 46, 182 46, 182 102" fill="none" stroke={p} strokeWidth="14" strokeLinecap="round" />
          <path d="M64 102 C64 52, 176 52, 176 102" fill="none" stroke={s} strokeWidth="4" strokeLinecap="round" />
          <rect x="44" y="88" width="28" height="54" rx="14" fill={p} />
          <rect x="68" y="94" width="10" height="42" rx="5" fill={s} />
          <rect x="168" y="88" width="28" height="54" rx="14" fill={p} />
          <rect x="162" y="94" width="10" height="42" rx="5" fill={s} />
        </g>
      );
    case 'camera':
      return (
        <g>
          <rect x="42" y="54" width="156" height="92" rx="12" fill={p} />
          <path d="M84 54 L96 36 L144 36 L156 54 Z" fill={p} />
          <rect x="54" y="46" width="22" height="8" rx="3" fill={s} />
          <circle cx="122" cy="100" r="34" fill="#0f172a" stroke={s} strokeWidth="6" />
          <circle cx="122" cy="100" r="21" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="114" cy="92" r="6" fill="#ffffff" opacity="0.35" />
          <circle cx="176" cy="70" r="5" fill="#f59e0b" />
        </g>
      );
    case 'oled-tv':
    case 'monitor':
      return (
        <g>
          <rect x="26" y="28" width="188" height="108" rx="6" fill="#0f172a" stroke={p} strokeWidth="5" />
          <rect x="33" y="35" width="174" height="94" rx="3" fill={`url(#g-${type})`} opacity="0.88" />
          <path d="M48 112 Q100 60 192 92 L192 125 L48 125 Z" fill="#ffffff" opacity="0.18" />
          <rect x="110" y="136" width="20" height="18" fill={s} />
          <rect x="82" y="152" width="76" height="7" rx="3.5" fill={p} />
        </g>
      );
    case 'speaker':
      return (
        <g>
          <rect x="64" y="30" width="112" height="124" rx="28" fill={p} />
          <rect x="74" y="42" width="92" height="98" rx="20" fill={s} opacity="0.25" />
          <circle cx="120" cy="92" r="24" fill="none" stroke={s} strokeWidth="3" />
          <circle cx="120" cy="92" r="8" fill={s} />
          <circle cx="105" cy="40" r="2.5" fill="#f8fafc" />
          <circle cx="120" cy="40" r="2.5" fill="#f8fafc" />
          <circle cx="135" cy="40" r="2.5" fill="#f8fafc" />
        </g>
      );
    case 'smartphone':
      return (
        <g>
          <rect x="82" y="20" width="76" height="142" rx="14" fill={p} stroke={s} strokeWidth="3" />
          <rect x="88" y="26" width="64" height="130" rx="10" fill="#0f172a" />
          <rect x="108" y="30" width="24" height="6" rx="3" fill="#334155" />
          <circle cx="120" cy="84" r="22" fill={s} opacity="0.25" />
          <circle cx="120" cy="84" r="12" fill={s} opacity="0.55" />
        </g>
      );
    case 'tablet':
    case 'ereader':
      return (
        <g>
          <rect x="52" y="22" width="136" height="138" rx="12" fill={p} stroke={s} strokeWidth="3" />
          <rect x="60" y="30" width="120" height="122" rx="7" fill={type === 'ereader' ? '#f8fafc' : '#0f172a'} />
          {type === 'ereader' ? (
            <g fill="#475569">
              <rect x="74" y="46" width="68" height="6" rx="2" />
              <rect x="74" y="60" width="90" height="4" rx="2" opacity="0.6" />
              <rect x="74" y="70" width="84" height="4" rx="2" opacity="0.6" />
              <rect x="74" y="80" width="88" height="4" rx="2" opacity="0.6" />
              <rect x="74" y="96" width="76" height="4" rx="2" opacity="0.6" />
              <rect x="74" y="106" width="88" height="4" rx="2" opacity="0.6" />
            </g>
          ) : (
            <g>
              <circle cx="120" cy="90" r="28" fill={s} opacity="0.3" />
              <line x1="170" y1="36" x2="196" y2="128" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
            </g>
          )}
        </g>
      );
    case 'powerbank':
    case 'car-charger':
      return (
        <g>
          <rect x="74" y="28" width="92" height="126" rx="14" fill={p} />
          <rect x="86" y="44" width="68" height="36" rx="6" fill="#0f172a" />
          <text x="120" y="67" textAnchor="middle" fill={s} fontSize="14" fontWeight="700" fontFamily="monospace">
            140W PD
          </text>
          <rect x="92" y="138" width="22" height="6" rx="2" fill={s} />
          <rect x="126" y="138" width="22" height="6" rx="2" fill={s} />
        </g>
      );
    case 'laptop':
      return (
        <g>
          <rect x="46" y="34" width="148" height="96" rx="8" fill={p} stroke={s} strokeWidth="3" />
          <rect x="53" y="41" width="134" height="82" rx="4" fill="#0f172a" />
          <path d="M53 123 L187 41 L187 123 Z" fill={s} opacity="0.22" />
          <path d="M26 132 L214 132 L202 146 L38 146 Z" fill={s} />
          <rect x="104" y="134" width="32" height="4" rx="2" fill={p} />
        </g>
      );
    case 'keyboard':
      return (
        <g>
          <rect x="26" y="56" width="188" height="72" rx="10" fill={p} stroke={s} strokeWidth="3" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4, 5, 6, 7, 8].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={38 + col * 18}
                y={66 + row * 13}
                width={row === 3 && col === 3 ? 50 : 14}
                height="9"
                rx="2"
                fill={col === 0 || (row === 0 && col === 8) ? s : '#e2e8f0'}
              />
            ))
          )}
          <circle cx="198" cy="70" r="7" fill={s} />
        </g>
      );
    case 'desktop':
      return (
        <g>
          <rect x="56" y="64" width="128" height="58" rx="14" fill={s} stroke={p} strokeWidth="3" />
          <rect x="56" y="96" width="128" height="26" rx="10" fill={p} />
          <circle cx="82" cy="109" r="3" fill="#38bdf8" />
          <rect x="100" y="106" width="18" height="6" rx="2" fill="#0f172a" />
          <rect x="126" y="106" width="18" height="6" rx="2" fill="#0f172a" />
        </g>
      );
    case 'jacket':
    case 'shirt':
    case 'hoodie':
      return (
        <g>
          <path
            d="M78 36 L52 50 L36 106 L58 112 L70 72 L70 150 L170 150 L170 72 L182 112 L204 106 L188 50 L162 36 L140 46 L120 46 L100 46 Z"
            fill={p}
          />
          <path d="M98 36 L120 56 L142 36" fill="none" stroke={s} strokeWidth="4" />
          <line x1="120" y1="56" x2="120" y2="150" stroke={s} strokeWidth="2.5" opacity="0.6" />
          {type === 'hoodie' && <path d="M94 36 C94 18, 146 18, 146 36" fill={p} stroke={s} strokeWidth="2" />}
        </g>
      );
    case 'dress':
      return (
        <g>
          <path
            d="M94 30 L146 30 L152 68 L138 78 L166 154 L74 154 L102 78 L88 68 Z"
            fill={p}
          />
          <rect x="96" y="75" width="48" height="8" rx="2" fill={s} />
        </g>
      );
    case 'sneakers':
    case 'running-shoe':
    case 'boots':
    case 'loafers':
      return (
        <g>
          <path
            d={
              type === 'boots'
                ? 'M64 42 L108 42 L118 96 L186 112 C196 115, 196 136, 184 138 L58 138 L58 110 Z'
                : 'M46 108 L82 68 L112 88 L184 104 C196 108, 196 132, 180 134 L52 134 C42 134, 40 116, 46 108 Z'
            }
            fill={p}
          />
          <path d="M48 130 L188 130 L186 142 L50 142 Z" fill={s} />
          <line x1="94" y1="78" x2="126" y2="96" stroke="#ffffff" strokeWidth="3" strokeDasharray="5 4" />
        </g>
      );
    case 'chronograph':
    case 'smartwatch':
    case 'diver-watch':
    case 'dress-watch':
      return (
        <g>
          <rect x="98" y="16" width="44" height="148" rx="8" fill={secondaryColorOrFallback(s)} />
          {type === 'smartwatch' ? (
            <rect x="78" y="48" width="84" height="84" rx="20" fill={p} stroke={s} strokeWidth="4" />
          ) : (
            <circle cx="120" cy="90" r="44" fill={p} stroke="#cbd5e1" strokeWidth="6" />
          )}
          <circle cx="120" cy="90" r="34" fill="none" stroke={s} strokeWidth="1.5" opacity="0.6" />
          <line x1="120" y1="90" x2="120" y2="66" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="120" y1="90" x2="138" y2="98" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'espresso':
      return (
        <g>
          <rect x="58" y="34" width="124" height="114" rx="8" fill={p} />
          <rect x="64" y="40" width="112" height="34" rx="4" fill={s} />
          <rect x="72" y="132" width="96" height="16" rx="2" fill="#cbd5e1" />
          <rect x="108" y="74" width="24" height="14" fill="#18181b" />
          <line x1="120" y1="81" x2="162" y2="81" stroke="#78350f" strokeWidth="6" strokeLinecap="round" />
          <rect x="108" y="108" width="24" height="22" rx="4" fill="#f8fafc" />
        </g>
      );
    case 'cookware':
      return (
        <g>
          <rect x="52" y="72" width="136" height="66" rx="14" fill={p} />
          <path d="M56 72 C56 48, 184 48, 184 72 Z" fill={p} stroke="#ffffff" strokeWidth="2" opacity="0.92" />
          <circle cx="120" cy="48" r="8" fill={s} />
          <rect x="34" y="84" width="20" height="10" rx="5" fill={p} />
          <rect x="186" y="84" width="20" height="10" rx="5" fill={p} />
        </g>
      );
    case 'airfryer':
    case 'blender':
      return (
        <g>
          <rect x="76" y="32" width="88" height="116" rx="16" fill={p} />
          <rect x="88" y="84" width="64" height="52" rx="8" fill={s} opacity="0.35" />
          <circle cx="120" cy="56" r="14" fill="#0f172a" stroke={s} strokeWidth="2" />
          <rect x="108" y="96" width="24" height="6" rx="3" fill="#f8fafc" />
        </g>
      );
    case 'lounge-chair':
    case 'sofa':
      return (
        <g>
          <rect x="44" y="64" width="152" height="46" rx="14" fill={p} />
          <rect x="36" y="86" width="168" height="36" rx="10" fill={p} stroke={s} strokeWidth="2" />
          <line x1="56" y1="122" x2="48" y2="152" stroke={s} strokeWidth="7" strokeLinecap="round" />
          <line x1="184" y1="122" x2="192" y2="152" stroke={s} strokeWidth="7" strokeLinecap="round" />
        </g>
      );
    case 'desk':
      return (
        <g>
          <rect x="30" y="64" width="180" height="14" rx="4" fill={p} />
          <rect x="52" y="78" width="10" height="72" fill={s} />
          <rect x="178" y="78" width="10" height="72" fill={s} />
          <rect x="42" y="146" width="30" height="6" rx="3" fill={s} />
          <rect x="168" y="146" width="30" height="6" rx="3" fill={s} />
        </g>
      );
    case 'lamp':
      return (
        <g>
          <ellipse cx="120" cy="148" rx="36" ry="8" fill={p} />
          <path d="M120 144 L94 84 L138 46" fill="none" stroke={p} strokeWidth="6" strokeLinecap="round" />
          <path d="M122 38 L166 58 L142 82 Z" fill={p} />
          <circle cx="144" cy="68" r="10" fill={s} opacity="0.85" />
        </g>
      );
    case 'serum':
    case 'cream':
    case 'fragrance':
      return (
        <g>
          <rect x="86" y="66" width="68" height="84" rx="10" fill={p} />
          <rect x="94" y="82" width="52" height="44" rx="3" fill="#f8fafc" opacity="0.92" />
          <rect x="104" y="46" width="32" height="20" rx="4" fill="#18181b" />
          <path d="M112 46 C112 28, 128 28, 128 46 Z" fill="#18181b" />
        </g>
      );
    case 'hairdryer':
      return (
        <g>
          <rect x="56" y="46" width="96" height="44" rx="22" fill={p} />
          <rect x="148" y="52" width="22" height="32" rx="4" fill={s} />
          <rect x="98" y="86" width="24" height="64" rx="10" fill={p} />
        </g>
      );
    case 'dumbbell':
      return (
        <g>
          <rect x="64" y="84" width="112" height="12" rx="6" fill="#94a3b8" />
          <rect x="44" y="54" width="24" height="72" rx="6" fill={p} stroke={s} strokeWidth="3" />
          <rect x="172" y="54" width="24" height="72" rx="6" fill={p} stroke={s} strokeWidth="3" />
        </g>
      );
    case 'fitness-bike':
      return (
        <g>
          <circle cx="72" cy="116" r="28" fill="none" stroke={p} strokeWidth="8" />
          <circle cx="72" cy="116" r="10" fill={s} />
          <path d="M72 116 L124 116 L160 66 M124 116 L96 64 M84 62 L110 62 M150 56 L172 56" fill="none" stroke={p} strokeWidth="7" strokeLinecap="round" />
          <rect x="54" y="144" width="132" height="8" rx="4" fill="#334155" />
        </g>
      );
    case 'yogamat':
      return (
        <g>
          <rect x="46" y="64" width="140" height="52" rx="24" fill={p} />
          <ellipse cx="176" cy="90" rx="16" ry="26" fill={s} />
          <ellipse cx="176" cy="90" rx="7" ry="12" fill={p} />
        </g>
      );
    case 'backpack':
      return (
        <g>
          <rect x="70" y="36" width="100" height="118" rx="24" fill={p} />
          <rect x="84" y="92" width="72" height="46" rx="10" fill={s} opacity="0.85" />
          <path d="M100 36 C100 22, 140 22, 140 36" fill="none" stroke={p} strokeWidth="6" />
        </g>
      );
    case 'book-design':
    case 'book-hardcover':
    case 'book-cookbook':
    case 'book-sci-fi':
      return (
        <g>
          <rect x="66" y="24" width="108" height="134" rx="4" fill={p} />
          <rect x="66" y="24" width="16" height="134" rx="2" fill={s} opacity="0.7" />
          <rect x="94" y="48" width="64" height="8" rx="2" fill="#f8fafc" />
          <rect x="94" y="64" width="44" height="5" rx="2" fill={s} />
          <circle cx="128" cy="110" r="20" fill="none" stroke={s} strokeWidth="2.5" />
        </g>
      );
    case 'boardgame':
    case 'building-set':
    case 'puzzle':
      return (
        <g>
          <rect x="46" y="40" width="148" height="104" rx="8" fill={p} />
          <rect x="56" y="50" width="128" height="84" rx="4" fill="#f8fafc" opacity="0.14" />
          <polygon points="120,56 154,116 86,116" fill={s} opacity="0.9" />
          <circle cx="120" cy="94" r="14" fill="#f8fafc" />
        </g>
      );
    case 'drone':
      return (
        <g>
          <line x1="60" y1="54" x2="180" y2="126" stroke={p} strokeWidth="6" strokeLinecap="round" />
          <line x1="180" y1="54" x2="60" y2="126" stroke={p} strokeWidth="6" strokeLinecap="round" />
          <rect x="98" y="68" width="44" height="44" rx="12" fill={p} />
          <circle cx="120" cy="90" r="10" fill={s} />
          <ellipse cx="60" cy="54" rx="22" ry="6" fill={s} opacity="0.6" />
          <ellipse cx="180" cy="54" rx="22" ry="6" fill={s} opacity="0.6" />
          <ellipse cx="60" cy="126" rx="22" ry="6" fill={s} opacity="0.6" />
          <ellipse cx="180" cy="126" rx="22" ry="6" fill={s} opacity="0.6" />
        </g>
      );
    case 'dashcam':
    case 'tire-inflator':
    case 'car-vacuum':
      return (
        <g>
          <rect x="64" y="48" width="112" height="84" rx="14" fill={p} />
          <circle cx="106" cy="90" r="24" fill="#0f172a" stroke={s} strokeWidth="5" />
          <circle cx="106" cy="90" r="10" fill={s} opacity="0.7" />
          <rect x="142" y="68" width="22" height="44" rx="4" fill="#0f172a" />
        </g>
      );
  }
}

function secondaryColorOrFallback(s: string) {
  return s || '#475569';
}
