import Image from 'next/image';

import type { GameManifest } from '@lumen/catalog';

interface ThumbnailProps {
  thumbnail: GameManifest['thumbnail'];
  sizes?: string;
  priority?: boolean;
  className?: string;
}

/**
 * next/image with the custom static-export loader, wrapped in a picture element for
 * AVIF -> WebP -> JPEG selection. Width, height, and lazy loading are always explicit.
 */
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

function withBasePath(path: string): string {
  return `${BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`;
}

export function Thumbnail({
  thumbnail,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  priority = false,
  className,
}: ThumbnailProps) {
  return (
    <picture className={className ? `thumbnail ${className}` : 'thumbnail'}>
      <source srcSet={withBasePath(thumbnail.avif)} type="image/avif" sizes={sizes} />
      <source srcSet={withBasePath(thumbnail.webp)} type="image/webp" sizes={sizes} />
      <Image
        src={thumbnail.jpeg}
        alt={thumbnail.alt}
        width={thumbnail.width}
        height={thumbnail.height}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
      />
    </picture>
  );
}
