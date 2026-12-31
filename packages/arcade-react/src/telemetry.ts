export type TelemetryEventName =
  'game_start' | 'game_over' | 'session_end' | 'shader_error' | 'context_lost';

export type TelemetryValue = string | number | boolean;
export type TelemetryProperties = Record<string, TelemetryValue>;

export interface TelemetryEvent {
  name: TelemetryEventName;
  props: TelemetryProperties;
  at: number;
}

export interface TelemetryOptions {
  endpoint: string;
  /** Called at flush time. Returning false drops all queued events. */
  hasConsent: () => boolean;
  /** Reads Do Not Track from navigator by default. */
  doNotTrack?: boolean;
  batchSize?: number;
  now?: () => number;
}

export interface Telemetry {
  track(name: TelemetryEventName, props?: TelemetryProperties): void;
  flush(): boolean;
  readonly pending: number;
}

function sanitize(props: TelemetryProperties): TelemetryProperties {
  const clean: TelemetryProperties = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string') clean[key] = value.slice(0, 80);
    else if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === 'boolean') clean[key] = value;
  }
  return clean;
}

/** Batched, consent-gated, DNT-aware telemetry. Contains no personal data fields. */
export function createTelemetry(options: TelemetryOptions): Telemetry {
  const batchSize = Math.max(1, options.batchSize ?? 20);
  const now = options.now ?? (() => Date.now());
  const dnt =
    options.doNotTrack ??
    (typeof navigator !== 'undefined' &&
      (navigator.doNotTrack === '1' ||
        (window as Window & { doNotTrack?: string }).doNotTrack === '1'));
  let queue: TelemetryEvent[] = [];

  const allowed = (): boolean => !dnt && options.hasConsent();

  const flush = (): boolean => {
    if (queue.length === 0) return true;
    if (!allowed()) {
      queue = [];
      return false;
    }
    const body = JSON.stringify({ v: 1, events: queue });
    queue = [];
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        return navigator.sendBeacon(
          options.endpoint,
          new Blob([body], { type: 'application/json' }),
        );
      }
    } catch {
      return false;
    }
    return false;
  };

  return {
    track(name, props = {}) {
      if (!allowed()) return;
      queue.push({ name, props: sanitize(props), at: now() });
      if (queue.length >= batchSize) flush();
    },
    flush,
    get pending() {
      return queue.length;
    },
  };
}
