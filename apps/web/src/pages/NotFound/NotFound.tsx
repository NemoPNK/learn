import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">Page introuvable</h1>
      <Link to="/" className="font-medium text-accent-strong underline underline-offset-4">
        Revenir à l’accueil
      </Link>
    </div>
  );
}
