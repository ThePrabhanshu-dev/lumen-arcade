export interface CapturedError {
  kind: 'error' | 'rejection';
  message: string;
}

export interface ErrorCaptureOptions {
  onError: (error: CapturedError) => void;
  maxReports?: number;
}

export interface ErrorCapture {
  uninstall(): void;
  readonly count: number;
}

function cleanMessage(message: string): string {
  return message.replace(/\s+/g, ' ').slice(0, 200);
}

/**
 * Capture window errors and unhandled rejections. Reports are deduplicated and capped
 * at ten per session by default. Messages are trimmed; no stack traces or source are sent.
 */
export function installErrorCapture(options: ErrorCaptureOptions): ErrorCapture {
  if (typeof window === 'undefined') {
    return { uninstall: () => undefined, count: 0 };
  }
  const maxReports = options.maxReports ?? 10;
  const seen = new Set<string>();
  let count = 0;

  const report = (kind: CapturedError['kind'], raw: string) => {
    const key = `${kind}:${raw}`;
    if (seen.has(key) || count >= maxReports) return;
    seen.add(key);
    count += 1;
    options.onError({ kind, message: cleanMessage(raw) });
  };

  const onError = (event: ErrorEvent) => report('error', event.message || 'Unknown error');
  const onRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason as unknown;
    const message =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'Unhandled rejection';
    report('rejection', message);
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return {
    uninstall() {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    },
    get count() {
      return count;
    },
  };
}
