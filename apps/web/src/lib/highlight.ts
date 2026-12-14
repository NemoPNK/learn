import type { HighlighterCore } from 'shiki/core';

let highlighter: Promise<HighlighterCore> | null = null;

const langs = [
  'tsx',
  'typescript',
  'javascript',
  'jsx',
  'html',
  'css',
  'json',
  'bash',
  'yaml',
] as const;
const aliases: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  sh: 'bash',
  shell: 'bash',
};

/** Chargé à la demande : la coloration n'alourdit pas le premier affichage. */
function getHighlighter() {
  highlighter ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
    ]);
    return createHighlighterCore({
      themes: [
        import('shiki/themes/github-light.mjs'),
        import('shiki/themes/github-dark-dimmed.mjs'),
      ],
      langs: [
        import('shiki/langs/tsx.mjs'),
        import('shiki/langs/typescript.mjs'),
        import('shiki/langs/javascript.mjs'),
        import('shiki/langs/jsx.mjs'),
        import('shiki/langs/html.mjs'),
        import('shiki/langs/css.mjs'),
        import('shiki/langs/json.mjs'),
        import('shiki/langs/bash.mjs'),
        import('shiki/langs/yaml.mjs'),
      ],
      engine: createJavaScriptRegexEngine(),
    });
  })();
  return highlighter;
}

export async function highlight(code: string, lang: string): Promise<string> {
  const h = await getHighlighter();
  const resolved = aliases[lang] ?? lang;
  const known = (langs as readonly string[]).includes(resolved);
  return h.codeToHtml(code, {
    lang: known ? resolved : 'text',
    themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    defaultColor: false,
  });
}
