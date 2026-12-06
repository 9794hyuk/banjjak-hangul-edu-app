import React from 'react';
import type { CustomCharacterOverride, RoyalPingCharacter } from '../types/edu';

interface Props {
  character: RoyalPingCharacter;
  override?: CustomCharacterOverride;
  size?: number;
  className?: string;
  variant?: 'medallion' | 'standee';
  silhouette?: boolean;
}

export const CharacterAvatar: React.FC<Props> = ({
  character,
  override,
  size = 96,
  className = '',
  variant = 'medallion',
  silhouette = false,
}) => {
  const src = override?.imageDataUrl || character.imageUrl;
  const alt = override?.name || character.name;

  if (variant === 'standee') {
    return (
      <div
        className={`avatar-standee ${silhouette ? 'silhouette' : ''} ${className}`}
        style={{
          width: size,
          height: size,
        }}
      >
        <img src={src} alt={silhouette ? '신비한 티니핑' : alt} draggable={false} />
      </div>
    );
  }

  return (
    <div
      className={`avatar-royal-frame ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: character.color,
        backgroundColor: character.bgSoft,
      }}
    >
      <img src={src} alt={alt} draggable={false} />
    </div>
  );
};
