import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MdNode = { type: string; value?: string; children?: MdNode[] };

/** Typographie française : espace insécable avant ? ! : ; et à l'intérieur des guillemets. */
function remarkFrenchSpaces() {
  const walk = (node: MdNode) => {
    if (node.type === 'text' && node.value) {
      node.value = node.value.replace(/ ([?!:;»])/g, '\u202f$1').replace(/« /g, '«\u202f');
    }
    node.children?.forEach(walk);
  };
  return (tree: MdNode) => walk(tree);
}
import { CodeBlock } from './CodeBlock';

const components: Components = {
  // Les liens externes s'ouvrent dans un nouvel onglet, avec le signal pour les lecteurs d'écran.
  a: ({ href, children }) => {
    const external = href?.startsWith('http');
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {children}
        {external && <span className="sr-only"> (nouvel onglet)</span>}
      </a>
    );
  },
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const match = /language-(\w+)/.exec(className ?? '');
    const text = String(children).replace(/\n$/, '');
    if (match || text.includes('\n')) return <CodeBlock code={text} lang={match?.[1] ?? 'text'} />;
    return <code>{children}</code>;
  },
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** Markdown sûr : pas de HTML brut (react-markdown l'ignore par défaut). */
export function Markdown({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`prose-learn ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkFrenchSpaces]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
