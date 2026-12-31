import { getPublishedGames } from '../../lib/games';
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from '../../lib/site';

export const dynamic = 'force-static';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(): Promise<Response> {
  const games = await getPublishedGames();
  const updated = games[0]
    ? new Date(games[0].publishAt).toISOString()
    : new Date('2026-12-31T02:30:00.000Z').toISOString();
  const entries = games
    .map((game) => {
      const url = absoluteUrl(`/games/${game.slug}/`);
      return [
        '  <entry>',
        `    <title>${escapeXml(game.title)} — ${escapeXml(game.subtitle)}</title>`,
        `    <id>${escapeXml(url)}</id>`,
        `    <link href="${escapeXml(url)}" rel="alternate" type="text/html" />`,
        `    <published>${new Date(game.publishAt).toISOString()}</published>`,
        `    <updated>${new Date(game.publishAt).toISOString()}</updated>`,
        `    <category term="${escapeXml(game.category)}" />`,
        `    <summary type="text">${escapeXml(game.summary)}</summary>`,
        '  </entry>',
      ].join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `  <title>${escapeXml(SITE_NAME)} new releases</title>`,
    `  <subtitle>${escapeXml(SITE_DESCRIPTION)}</subtitle>`,
    `  <id>${escapeXml(absoluteUrl('/feed.xml'))}</id>`,
    `  <link href="${escapeXml(absoluteUrl('/feed.xml'))}" rel="self" type="application/atom+xml" />`,
    `  <link href="${escapeXml(absoluteUrl('/new/'))}" rel="alternate" type="text/html" />`,
    `  <updated>${updated}</updated>`,
    '  <author><name>Lumen Arcade</name></author>',
    entries,
    '</feed>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: { 'content-type': 'application/atom+xml; charset=utf-8' },
  });
}
