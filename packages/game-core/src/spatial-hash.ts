/** Uniform-grid broad phase for 2D circle and point queries. */
export class SpatialHash<T> {
  private readonly cells = new Map<string, T[]>();
  private readonly cellSize: number;

  constructor(cellSize = 64) {
    if (cellSize <= 0) throw new RangeError('cellSize must be positive.');
    this.cellSize = cellSize;
  }

  private key(cellX: number, cellY: number): string {
    return `${cellX}:${cellY}`;
  }

  private cell(value: number): number {
    return Math.floor(value / this.cellSize);
  }

  insert(x: number, y: number, item: T): void {
    const key = this.key(this.cell(x), this.cell(y));
    const bucket = this.cells.get(key);
    if (bucket) bucket.push(item);
    else this.cells.set(key, [item]);
  }

  /** Return unique items whose cells overlap the square around (x, y). */
  query(x: number, y: number, radius = 0): T[] {
    const minX = this.cell(x - radius);
    const maxX = this.cell(x + radius);
    const minY = this.cell(y - radius);
    const maxY = this.cell(y + radius);
    const found = new Set<T>();
    for (let cellY = minY; cellY <= maxY; cellY += 1) {
      for (let cellX = minX; cellX <= maxX; cellX += 1) {
        const bucket = this.cells.get(this.key(cellX, cellY));
        if (!bucket) continue;
        for (const item of bucket) found.add(item);
      }
    }
    return [...found];
  }

  clear(): void {
    this.cells.clear();
  }

  get cellCount(): number {
    return this.cells.size;
  }
}
