export type NavItem = {
  to: string;
  label: string;
  icon: 'home' | 'book' | 'repeat' | 'play' | 'user';
};

export const navItems: NavItem[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/cours', label: 'Cours', icon: 'book' },
  { to: '/revision', label: 'Réviser', icon: 'repeat' },
  { to: '/jeu', label: 'Mode jeu', icon: 'play' },
  { to: '/compte', label: 'Compte', icon: 'user' },
];
