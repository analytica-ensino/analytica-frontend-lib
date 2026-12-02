import {
  experienceFieldName,
  formatVideoDuration,
  selectedLabel,
  videoAgeGroupLabel,
  videoCountLabel,
  videoKicker,
  videoSubtitle,
} from './papoleVideoLibrary.utils';
import { buildVideoCard } from './papoleVideoLibrary.mock';

describe('papoleVideoLibrary.utils', () => {
  describe('formatVideoDuration', () => {
    it.each([
      [109, '1min 49s'],
      [120, '2min'],
      [45, '45s'],
      [0, '0s'],
      [3900, '1h 5min'],
      [3600, '1h'],
      [-3, '0s'],
    ])('writes %d seconds as "%s"', (seconds, expected) => {
      expect(formatVideoDuration(seconds)).toBe(expected);
    });
  });

  describe('videoKicker', () => {
    it('joins the age group, the collection and the episode', () => {
      expect(videoKicker(buildVideoCard())).toBe(
        'EI03 • Coleção Gotinhas • EP 01'
      );
    });

    it('leaves the age group out when there is none', () => {
      expect(videoKicker(buildVideoCard({ ageGroup: null, episode: 12 }))).toBe(
        'Coleção Gotinhas • EP 12'
      );
    });
  });

  it('writes the subtitle with the episode and the collection', () => {
    expect(videoSubtitle(buildVideoCard({ episode: 3 }))).toBe(
      'Episódio 03 • Coleção Gotinhas'
    );
  });

  describe('videoAgeGroupLabel', () => {
    it.each([
      ['EI01', 'Bebês (EI01)'],
      ['EI02', 'Crianças bem pequenas (EI02)'],
      ['EI03', 'Crianças pequenas (EI03)'],
    ])('names the age group %s', (ageGroup, expected) => {
      expect(videoAgeGroupLabel(buildVideoCard({ ageGroup }))).toBe(expected);
    });

    it('falls back to the age range', () => {
      expect(videoAgeGroupLabel(buildVideoCard({ ageGroup: null }))).toBe(
        '4 a 5 anos'
      );
      expect(videoAgeGroupLabel(buildVideoCard({ ageGroup: 'EF01' }))).toBe(
        '4 a 5 anos'
      );
    });
  });

  it('names an experience field, or keeps an unknown code', () => {
    expect(experienceFieldName('TS')).toBe('Traços, sons, cores e formas');
    expect(experienceFieldName('XX')).toBe('XX');
  });

  it('counts the videos', () => {
    expect(videoCountLabel(1)).toBe('1 vídeo');
    expect(videoCountLabel(39)).toBe('39 vídeos');
    expect(videoCountLabel(0)).toBe('0 vídeos');
  });

  it('says how many values are chosen', () => {
    expect(selectedLabel(1)).toBe('1 selecionado');
    expect(selectedLabel(2)).toBe('2 selecionados');
  });
});
