import React from 'react';
import type { CustomCharacterOverride, ThemeCharacter } from '../types/edu';

interface Props {
  character: ThemeCharacter;
  override?: CustomCharacterOverride;
  size?: number;
  className?: string;
}

export const CharacterAvatar: React.FC<Props> = ({
  character,
  override,
  size = 96,
  className = '',
}) => {
  if (override?.imageDataUrl) {
    return (
      <div
        className={`avatar-custom-wrap ${className}`}
        style={{ width: size, height: size, borderColor: character.color }}
      >
        <img
          src={override.imageDataUrl}
          alt={override.name || character.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }

  const c = character.color;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={`avatar-svg ${className}`}
      aria-label={character.name}
    >
      {/* Soft circular badge */}
      <circle cx="60" cy="60" r="54" fill={c} opacity="0.18" />

      {/* Fairy family */}
      {character.svgType.endsWith('fairy') && (
        <g>
          {/* Wings */}
          <ellipse cx="28" cy="58" rx="18" ry="12" transform="rotate(-22 28 58)" fill="#FFFFFF" stroke={c} strokeWidth="3" />
          <ellipse cx="92" cy="58" rx="18" ry="12" transform="rotate(22 92 58)" fill="#FFFFFF" stroke={c} strokeWidth="3" />
          {/* Hair puff */}
          <circle cx="38" cy="40" r="14" fill={c} />
          <circle cx="82" cy="40" r="14" fill={c} />
          <circle cx="60" cy="44" r="24" fill={c} />
          {/* Face */}
          <circle cx="60" cy="56" r="22" fill="#FFE8D6" />
          {/* Bangs */}
          <path d="M39 50 Q50 35 60 44 Q70 35 81 50 Q75 34 60 34 Q45 34 39 50 Z" fill={c} />
          {/* Eyes & blush */}
          <circle cx="51" cy="57" r="3.8" fill="#2D232E" />
          <circle cx="69" cy="57" r="3.8" fill="#2D232E" />
          <circle cx="52.2" cy="55.6" r="1.3" fill="#FFF" />
          <circle cx="70.2" cy="55.6" r="1.3" fill="#FFF" />
          <ellipse cx="44" cy="63" rx="4.2" ry="2.4" fill="#FF8FAB" opacity="0.7" />
          <ellipse cx="76" cy="63" rx="4.2" ry="2.4" fill="#FF8FAB" opacity="0.7" />
          {/* Smile */}
          <path d="M54 64 Q60 70 66 64" fill="none" stroke="#2D232E" strokeWidth="2.8" strokeLinecap="round" />
          {/* Dress */}
          <path d="M44 78 L76 78 L84 102 Q60 108 36 102 Z" fill={c} />
          {/* Crown / Star */}
          <polygon
            points="60,12 63.5,20 72,20.5 65.5,26 67.5,34 60,29.5 52.5,34 54.5,26 48,20.5 56.5,20"
            fill="#FFD166"
            stroke="#F4A261"
            strokeWidth="1.5"
          />
        </g>
      )}

      {/* Dino family */}
      {(character.svgType === 'trex' ||
        character.svgType === 'tricera' ||
        character.svgType === 'brachio' ||
        character.svgType === 'stego') && (
        <g>
          {/* Back spikes */}
          <circle cx="34" cy="48" r="6" fill="#FFD166" />
          <circle cx="30" cy="62" r="6" fill="#FFD166" />
          <circle cx="34" cy="76" r="6" fill="#FFD166" />
          {/* Tail */}
          <path d="M36 86 Q20 82 18 68 Q28 74 42 74 Z" fill={c} />
          {/* Body */}
          <ellipse cx="58" cy="78" rx="24" ry="22" fill={c} />
          <ellipse cx="64" cy="81" rx="14" ry="15" fill="#FFF4D6" />
          {/* Head */}
          <rect x="44" y="28" width="44" height="34" rx="17" fill={c} />
          {/* Eye & smile */}
          <circle cx="71" cy="42" r="4" fill="#1F2937" />
          <circle cx="72.4" cy="40.6" r="1.4" fill="#FFF" />
          <ellipse cx="64" cy="48" rx="4" ry="2.4" fill="#FF8FAB" opacity="0.65" />
          <path d="M68 52 Q76 57 83 51" fill="none" stroke="#1F2937" strokeWidth="2.8" strokeLinecap="round" />
          {/* Feet */}
          <rect x="44" y="94" width="12" height="10" rx="5" fill={c} />
          <rect x="64" y="94" width="12" height="10" rx="5" fill={c} />
        </g>
      )}

      {/* Rescue vehicles */}
      {(character.svgType === 'firetruck' ||
        character.svgType === 'police' ||
        character.svgType === 'ambulance' ||
        character.svgType === 'heli') && (
        <g>
          {/* Siren light */}
          <rect x="52" y="26" width="16" height="10" rx="5" fill="#FFD166" />
          {/* Body */}
          <rect x="20" y="38" width="80" height="44" rx="14" fill={c} />
          {/* Window */}
          <rect x="62" y="45" width="28" height="18" rx="6" fill="#E0F2FE" />
          {/* Stripe */}
          <rect x="20" y="66" width="80" height="7" fill="#FFFFFF" opacity="0.9" />
          {/* Cute eyes on windshield */}
          <circle cx="71" cy="54" r="3" fill="#1E293B" />
          <circle cx="82" cy="54" r="3" fill="#1E293B" />
          {/* Smile on bumper */}
          <path d="M70 74 Q76 79 82 74" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          {/* Ladder / Cross accent */}
          <rect x="28" y="47" width="24" height="14" rx="4" fill="#FFFFFF" opacity="0.88" />
          <line x1="34" y1="47" x2="34" y2="61" stroke={c} strokeWidth="2.5" />
          <line x1="46" y1="47" x2="46" y2="61" stroke={c} strokeWidth="2.5" />
          {/* Wheels */}
          <circle cx="38" cy="84" r="12" fill="#2D3748" />
          <circle cx="38" cy="84" r="5" fill="#E2E8F0" />
          <circle cx="82" cy="84" r="12" fill="#2D3748" />
          <circle cx="82" cy="84" r="5" fill="#E2E8F0" />
        </g>
      )}
    </svg>
  );
};
