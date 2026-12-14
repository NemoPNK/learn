import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Layout } from './Layout';

function renderLayout() {
  const router = createMemoryRouter([
    { element: <Layout />, children: [{ index: true, element: <h1>Accueil test</h1> }] },
  ]);
  return render(<RouterProvider router={router} />);
}

describe('Layout', () => {
  it('affiche la navigation et le contenu', () => {
    renderLayout();
    expect(screen.getByRole('heading', { name: 'Accueil test' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('navigation', { name: 'Navigation principale' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute(
      'href',
      '#contenu',
    );
  });

  it('bascule le thème et le mémorise', async () => {
    document.documentElement.dataset.theme = 'light';
    renderLayout();
    const [toggle] = screen.getAllByRole('button', { name: 'Activer le thème sombre' });
    if (!toggle) throw new Error('bouton absent');
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('learn-theme')).toBe('dark');
  });
});
