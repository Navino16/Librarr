import 'reflect-metadata';
import { describe, it, expect } from 'vitest';
import { getMetadataArgsStorage } from 'typeorm';
import dataSource from '@server/datasource';

const nameOf = (target: unknown) => (target as { name: string }).name;

// tsx (esbuild) does not emit decorator metadata, so every column needs an explicit type (docs/03-development.md).
describe('entity columns', () => {
  it('declare an explicit type instead of relying on emitDecoratorMetadata', () => {
    const storage = getMetadataArgsStorage();
    const entities = new Set((dataSource.options.entities as unknown[]).map(nameOf));
    const generated = new Set(storage.generations.map((g) => `${nameOf(g.target)}.${g.propertyName}`));

    const inferred = storage.columns
      .filter((c) => entities.has(nameOf(c.target)) && typeof c.options.type === 'function')
      .map((c) => `${nameOf(c.target)}.${c.propertyName}`)
      .filter((name) => !generated.has(name));

    expect(inferred).toEqual([]);
  });
});
