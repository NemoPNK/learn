/**
 * Une fiche commence par « ## À retenir » : on sépare ce bloc pour le mettre en avant
 * (encadré en tête de fiche, et page « l'essentiel du cours »).
 */
export function splitSheet(md: string): { essentials: string | null; rest: string } {
  const match = /^\s*## À retenir\s*\n([\s\S]*?)(?=\n## |\s*$)/.exec(md);
  if (!match) return { essentials: null, rest: md };
  return { essentials: (match[1] ?? '').trim(), rest: md.slice(match[0].length).trim() };
}
