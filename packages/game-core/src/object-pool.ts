export interface PoolOptions<T> {
  create: () => T;
  reset?: (value: T) => void;
  initialSize?: number;
  maxSize?: number;
}

/** A bounded object pool. Released objects are reset and reused. */
export class ObjectPool<T> {
  private readonly free: T[] = [];
  private readonly create: () => T;
  private readonly reset: ((value: T) => void) | undefined;
  private readonly maxSize: number;
  private created = 0;
  private active = 0;

  constructor(options: PoolOptions<T>) {
    this.create = options.create;
    this.reset = options.reset;
    this.maxSize = options.maxSize ?? Number.POSITIVE_INFINITY;
    const initialSize = Math.min(options.initialSize ?? 0, this.maxSize);
    for (let index = 0; index < initialSize; index += 1) {
      this.free.push(this.make());
    }
  }

  private make(): T {
    const value = this.create();
    this.created += 1;
    return value;
  }

  acquire(): T {
    const value = this.free.pop() ?? this.make();
    this.active += 1;
    return value;
  }

  release(value: T): boolean {
    if (this.active <= 0) return false;
    this.reset?.(value);
    this.active -= 1;
    if (this.free.length < this.maxSize) this.free.push(value);
    return true;
  }

  /** Release every active object. Only valid when the caller drops all references. */
  releaseAll(values: Iterable<T>): void {
    for (const value of values) this.release(value);
  }

  get activeCount(): number {
    return this.active;
  }

  get availableCount(): number {
    return this.free.length;
  }

  get createdCount(): number {
    return this.created;
  }
}
