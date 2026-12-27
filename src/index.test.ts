import { readFileSync } from 'node:fs';

import { ESLint, Linter } from 'eslint';
import { describe, expect, it } from 'expect-node';

import plugin from './index.ts';

describe('eslint-plugin-java-lang', () => {
  const unused =
    'package a;\n\nimport java.util.List;\nimport java.util.Map;\n\npublic class A {\n  List<String> items;\n}\n';
  const used = 'package a;\n\nimport java.util.List;\n\npublic class A {\n  List<String> items;\n}\n';

  it('has the name and the version of its package', () => {
    const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(plugin.meta).toEqual({ name, version });
  });

  it('reports the unused imports of a java file, by its recommended configuration', () => {
    const messages = new Linter().verify(unused, [plugin.configs.recommended], 'src/A.java');
    expect(messages).toMatchObject([
      { ruleId: 'eslint-plugin-java-lang/no-unused-imports', message: "Unused import 'Map'.", severity: 1, line: 4 },
    ]);
  });

  it('removes them with --fix, and leaves the other files', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [plugin.configs.recommended], fix: true });
    const [java] = await eslint.lintText(unused, { filePath: 'src/A.java' });
    expect(java).toMatchObject({ output: used, messages: [] });
    const [text] = await eslint.lintText(unused, { filePath: 'src/A.txt' });
    expect(text?.output).toBeUndefined();
  });

  it('gives an empty file and one ending without a new line their location', () => {
    const { parse } = plugin.parsers.java;
    expect(parse('')).toMatchObject({ type: 'Program', range: [0, 0] });
    expect(parse('a\nbc')).toMatchObject({ range: [0, 4], loc: { end: { line: 2, column: 2 } } });
  });

  it('gives no message for a processed file without any', () => {
    expect(plugin.processors.java.postprocess?.([], 'A.java')).toEqual([]);
  });
});
