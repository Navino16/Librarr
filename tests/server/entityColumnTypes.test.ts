import 'reflect-metadata';
import { describe, it, expect } from 'vitest';
import { getMetadataArgsStorage } from 'typeorm';
import dataSource from '@server/datasource';

const nameOf = (target: unknown) => (target as { name: string }).name;

// No decorator metadata is emitted, so a @Column without a type throws ColumnTypeUndefinedError
// while the import above evaluates the entities (docs/03-development.md).
describe('entity columns', () => {
  it('load every registered entity', () => {
    const entities = (dataSource.options.entities as unknown[]).map(nameOf).sort();
    const tables = new Set(getMetadataArgsStorage().tables.map((t) => nameOf(t.target)));

    expect(entities).toHaveLength(15);
    expect(entities.filter((name) => !tables.has(name))).toEqual([]);
  });
});
