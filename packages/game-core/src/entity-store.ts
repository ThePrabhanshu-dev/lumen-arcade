export interface Entity {
  id: string;
}

/** A small typed entity table. Iteration is deterministic and allocation free. */
export class EntityStore<T extends Entity> {
  private readonly entities = new Map<string, T>();

  add(entity: T): void {
    this.entities.set(entity.id, entity);
  }

  get(id: string): T | undefined {
    return this.entities.get(id);
  }

  has(id: string): boolean {
    return this.entities.has(id);
  }

  remove(id: string): boolean {
    return this.entities.delete(id);
  }

  clear(): void {
    this.entities.clear();
  }

  values(): IterableIterator<T> {
    return this.entities.values();
  }

  entries(): IterableIterator<[string, T]> {
    return this.entities.entries();
  }

  filter(predicate: (entity: T) => boolean): T[] {
    const result: T[] = [];
    for (const entity of this.entities.values()) if (predicate(entity)) result.push(entity);
    return result;
  }

  get size(): number {
    return this.entities.size;
  }
}
