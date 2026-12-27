import { afterEach, describe, expect, it, vi } from 'vitest';

import { parser } from '../../tree-sitter-java.ts';
import { findUnusedImports } from './analysis.ts';

describe('findUnusedImports', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** The trees the parser gives, each with its deletion watched. */
  const watchTrees = () => {
    const parse = parser.parse.bind(parser);
    const deletions: ReturnType<typeof vi.spyOn>[] = [];
    vi.spyOn(parser, 'parse').mockImplementation((...args) => {
      const tree = parse(...args);
      if (tree) deletions.push(vi.spyOn(tree, 'delete'));
      return tree;
    });
    return deletions;
  };

  it.each([
    ['an unused import', 'package a;\nimport java.util.List;\npublic class A {}', ['List']],
    ['no import', 'package a;\npublic class A {}', []],
  ])('releases the tree of a file with %s', (_name, content, unused) => {
    const deletions = watchTrees();
    expect(findUnusedImports(content, parser).map(({ name }) => name)).toEqual(unused);
    expect(deletions).toHaveLength(1);
    expect(deletions[0]).toHaveBeenCalledTimes(1);
  });

  it('gives no unused import without a tree', () => {
    vi.spyOn(parser, 'parse').mockReturnValue(null);
    expect(findUnusedImports('', parser)).toEqual([]);
  });
});
