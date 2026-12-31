export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://lumenarcade.example').replace(
  /\/$/,
  '',
);
export const PLAY_ORIGIN = (
  process.env.NEXT_PUBLIC_PLAY_ORIGIN ?? 'https://play.lumenarcade.example'
).replace(/\/$/, '');
// Play files can live under a path prefix on the play origin (for example a CDN mirror).
export const PLAY_BASE_URL = (process.env.NEXT_PUBLIC_PLAY_BASE_URL ?? PLAY_ORIGIN).replace(
  /\/$/,
  '',
);
export const SITE_NAME = 'Lumen Arcade';
export const SITE_DESCRIPTION =
  'Lumen Arcade is a free browser game portal for original WebGL2 and three.js games. No install, no account, one new game every day at 08:00 India time.';
export const PLAY_ENGINE_VERSION = '0.1.0';
export const DMCA_AGENT_EMAIL =
  process.env.NEXT_PUBLIC_DMCA_AGENT_EMAIL ?? 'dmca@lumenarcade.example';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
