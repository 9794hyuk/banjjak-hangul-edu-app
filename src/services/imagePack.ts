import type { CustomCharacterOverride } from '../types/edu';

/**
 * Center-crops to square and compresses any parent-uploaded image into a light WebP/JPEG data URL
 * so multiple custom Teenieping photos stay compact inside localStorage & JSON backups.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxSize = 360,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('올바른 이미지 형식이 아닙니다.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - side) / 2));
        const sy = Math.max(0, Math.floor((img.height - side) / 2));

        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function inferCharacterNameFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\(\d+\)|\[\d+\]/g, '')
    .trim();
  return cleaned.slice(0, 14);
}

export function exportCustomPackJson(
  overrides: Record<string, CustomCharacterOverride>
): string {
  return JSON.stringify(
    {
      version: 1,
      type: 'banjjak-ping-photo-pack',
      characters: overrides,
    },
    null,
    2
  );
}

export function parseCustomPackJson(
  raw: string
): Record<string, CustomCharacterOverride> | null {
  try {
    const parsed = JSON.parse(raw) as {
      type?: string;
      characters?: Record<string, CustomCharacterOverride>;
    };
    if (!parsed || typeof parsed !== 'object' || !parsed.characters) {
      return null;
    }
    const clean: Record<string, CustomCharacterOverride> = {};
    for (const [id, item] of Object.entries(parsed.characters)) {
      if (
        item &&
        typeof item === 'object' &&
        (typeof item.name === 'string' || typeof item.imageDataUrl === 'string')
      ) {
        clean[id] = {
          name: String(item.name || ''),
          imageDataUrl: String(item.imageDataUrl || ''),
        };
      }
    }
    return clean;
  } catch {
    return null;
  }
}
