export type NavItem = {
  to: string;
  label: string;
  icon: 'home' | 'book' | 'repeat' | 'bolt' | 'play' | 'user';
};

export const navItems: NavItem[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/cours', label: 'Cours', icon: 'book' },
  { to: '/revision', label: 'Réviser', icon: 'repeat' },
  { to: '/flash', label: 'Flash', icon: 'bolt' },
  { to: '/jeu', label: 'Jeu', icon: 'play' },
  { to: '/compte', label: 'Compte', icon: 'user' },
];
