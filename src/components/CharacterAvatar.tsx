import React from 'react';
import type { CustomCharacterOverride, RoyalPingCharacter } from '../types/edu';

interface Props {
  character: RoyalPingCharacter;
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
  const src = override?.imageDataUrl || character.imageUrl;
  const alt = override?.name || character.name;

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
