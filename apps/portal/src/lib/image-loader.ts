import type { ImageLoaderProps } from 'next/image';

/**
 * The catalog stores pre-built AVIF, WebP, and JPEG renditions in /public/thumbs.
 * Static export has no image optimizer, so the loader passes the selected path through.
 * GitHub Pages project sites add NEXT_PUBLIC_BASE_PATH at build time.
 */
export default function imageLoader({ src }: ImageLoaderProps, width: number): string {
  // The pre-built rendition is already the final file. The width argument is part of the
  // loader contract so next/image does not warn about a width-less custom loader.
  void width;
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');
  if (!basePath || src.startsWith('http://') || src.startsWith('https://')) return src;
  return `${basePath}${src.startsWith('/') ? src : `/${src}`}`;
}
