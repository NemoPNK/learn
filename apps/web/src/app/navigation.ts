export type NavItem = { to: string; label: string; icon: 'home' | 'book' | 'repeat' | 'user' };

export const navItems: NavItem[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/cours', label: 'Cours', icon: 'book' },
  { to: '/revision', label: 'Réviser', icon: 'repeat' },
  { to: '/compte', label: 'Compte', icon: 'user' },
];
