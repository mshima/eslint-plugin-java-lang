import { afterEach, describe, expect, it, restoreAllMocks, spyOn } from 'expect-node';

import { parser } from '../../tree-sitter-java.ts';
import { findUnusedImports } from './analysis.ts';

describe('findUnusedImports', () => {
  afterEach(() => {
    restoreAllMocks();
  });

  /** The trees the parser gives, each with its deletion watched. */
  const watchTrees = () => {
    const parse = parser.parse.bind(parser);
    const deletions: ReturnType<typeof spyOn>[] = [];
    spyOn(parser, 'parse').mockImplementation((...args) => {
      const tree = parse(...args);
      if (tree) deletions.push(spyOn(tree, 'delete'));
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

  it('keeps an import used, of a file without a package too', () => {
    const imports = 'import java.util.List;\nimport java.util.Map;\n';
    expect(findUnusedImports(`${imports}public class A { List<String> items; }`, parser)).toMatchObject([
      { name: 'Map' },
    ]);
  });

  it('tells an import of the package of the file, and of a name alone', () => {
    const content = 'package a;\nimport a.B;\nimport C;\npublic class A { B b; C c; }';
    expect(findUnusedImports(content, parser).map(({ name }) => name)).toEqual(['B']);
  });

  it('gives no unused import without a tree', () => {
    spyOn(parser, 'parse').mockReturnValue(null);
    expect(findUnusedImports('', parser)).toEqual([]);
  });
});
