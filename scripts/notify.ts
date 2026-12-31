export {};

/** Post a pipeline status message to a Slack or Discord incoming webhook, if configured. */
async function main(): Promise<void> {
  const webhook = process.env.LUMEN_NOTIFY_WEBHOOK;
  const text =
    process.env.LUMEN_NOTIFY_MESSAGE ??
    `Lumen pipeline: ${process.env.LUMEN_NOTIFY_STATUS ?? 'update'}${process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID ? ` ${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : ''}`;
  if (!webhook) {
    console.log(`notify (no webhook configured): ${text}`);
    return;
  }
  const response = await fetch(webhook, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, content: text }),
  });
  if (!response.ok) {
    console.error(`notify failed with HTTP ${response.status}`);
    process.exitCode = 1;
    return;
  }
  console.log('notify: sent');
}

await main();
