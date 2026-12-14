import { describe, expect, it } from 'vitest';
import { podcastQueue, type Episode } from './podcastQueue';

const ep = (number: number, misses: number): Episode => ({
  chapter: { number, title: `Chapitre ${number}`, slug: `c${number}` },
  audio: `/podcasts/x/c${number}.mp3`,
  transcript: `/podcasts/x/c${number}.txt`,
  minutes: 6,
  misses,
});
const nums = (q: Episode[]) => q.map((e) => e.chapter.number);

describe('podcastQueue', () => {
  const all = [ep(3, 0), ep(1, 2), ep(2, 5), ep(4, 2)];

  it('tout : dans l’ordre du cours', () => {
    expect(nums(podcastQueue(all, 'tout'))).toEqual([1, 2, 3, 4]);
  });

  it('points faibles : les plus ratés d’abord, puis l’ordre du cours', () => {
    expect(nums(podcastQueue(all, 'faibles'))).toEqual([2, 1, 4, 3]);
  });

  it('un chapitre : seulement lui', () => {
    expect(nums(podcastQueue(all, 'c4'))).toEqual([4]);
    expect(podcastQueue(all, 'inconnu')).toEqual([]);
  });
});
