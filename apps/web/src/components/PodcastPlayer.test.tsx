import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PodcastPlayer } from './PodcastPlayer';

describe('PodcastPlayer', () => {
  it('affiche le lecteur et change la vitesse', async () => {
    render(<PodcastPlayer audio="/a.mp3" transcript="/a.txt" minutes={6} title="Chapitre test" />);
    expect(screen.getByLabelText('Podcast : Chapitre test')).toBeInTheDocument();
    const fast = screen.getByRole('button', { name: '×1,5' });
    expect(fast).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(fast);
    expect(fast).toHaveAttribute('aria-pressed', 'true');
  });
});
