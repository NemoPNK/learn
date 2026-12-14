import { useEffect, useState } from 'react';
import { highlight } from '../lib/highlight';

type Props = { code: string; lang?: string; title?: string; caption?: string };

export function CodeBlock({ code, lang = 'tsx', title, caption }: Props) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    highlight(code, lang)
      .then((h) => active && setHtml(h))
      .catch(() => active && setHtml(null));
    return () => {
      active = false;
    };
  }, [code, lang]);

  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-surface-2">
      {title && (
        <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs font-medium text-muted">
          <span>{title}</span>
          <span className="font-mono uppercase">{lang}</span>
        </div>
      )}
      {html ? (
        // Code produit par shiki à partir de notre propre contenu (échappé par shiki).
        <div className="code-block" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre className="code-block overflow-x-auto p-4 text-[0.8125rem] leading-relaxed">
          <code>{code}</code>
        </pre>
      )}
      {caption && (
        <figcaption className="border-t border-border px-4 py-2 text-xs text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
