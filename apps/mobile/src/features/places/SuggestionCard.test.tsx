import { render, screen } from '@testing-library/react-native';
import { act } from 'react';

import { useLocationStore } from '@/features/map/locationStore';
import { useMealPromptStore } from '@/features/meals/promptStore';
import { DEFAULT_PROFILE } from '@/features/profile/types';
import { mealOptions, ranked } from '@/features/ranking/score';
import type { RankingContext } from '@/features/ranking/useRanking';

import { usePlacesStore } from './store';
import { SuggestionCard } from './SuggestionCard';
import { makePlace } from './testing';

const noon = new Date(2026, 11, 14, 12, 0);
const position = [34.0622, -118.3613] as const;
const places = [
  makePlace({ id: 'a', name: 'Cantina A', cat: 'food', meals: ['lunch'], desc: 'Massa fresca.' }),
  makePlace({ id: 'b', name: 'Bistrô B', cat: 'food', meals: ['lunch'] }),
  makePlace({ id: 'c', name: 'Café C', cat: 'cafe', meals: ['lunch'] }),
  makePlace({ id: 'd', name: 'Jantar D', cat: 'food', meals: ['dinner'] }),
];
const ranking: RankingContext = {
  now: noon,
  hour: 12,
  meal: 'lunch',
  position,
  places,
  rank: (filter, limit) =>
    ranked({ places, position, meal: 'lunch', profile: DEFAULT_PROFILE, filter, limit }),
  mealTop3: () =>
    mealOptions({ places, position, meal: 'lunch', profile: DEFAULT_PROFILE, now: noon }),
};

beforeEach(() => {
  act(() => {
    usePlacesStore.setState({ places, selectedId: null });
    useMealPromptStore.setState({ lastMeal: null, open: null });
    useLocationStore.setState({ speed: 0 });
  });
});

describe('SuggestionCard', () => {
  it('renders nothing when there is no suggestion', async () => {
    await render(<SuggestionCard ranking={ranking} />);
    expect(screen.queryByText('Agora não')).toBeNull();
  });

  it('shows the three best options for the meal and lets the user decline', async () => {
    act(() => useMealPromptStore.getState().show('lunch'));
    await render(<SuggestionCard ranking={ranking} />);
    expect(screen.getByText('🍝 Hora do almoço')).toBeTruthy();
    expect(screen.getByText('Cantina A')).toBeTruthy();
    expect(screen.getByText('Bistrô B')).toBeTruthy();
    expect(screen.getByText('Café C')).toBeTruthy();
    expect(screen.queryByText('Jantar D')).toBeNull();
    expect(screen.getByText('Agora não')).toBeTruthy();
    expect(screen.getByText('Não sugerir comida')).toBeTruthy();
  });

  it('hides long text and secondary actions above 10 km/h', async () => {
    act(() => {
      useMealPromptStore.getState().show('lunch');
      useLocationStore.setState({ speed: 12 });
    });
    await render(<SuggestionCard ranking={ranking} />);
    expect(screen.getByText('Cantina A')).toBeTruthy();
    expect(screen.queryByText(/Sugestões para o seu perfil/)).toBeNull();
    expect(screen.queryByText('Não sugerir comida')).toBeNull();
  });

  it('shows the selected place with its description only when not driving', async () => {
    act(() => usePlacesStore.getState().select('a'));
    const view = await render(<SuggestionCard ranking={ranking} />);
    expect(screen.getByText('Massa fresca.')).toBeTruthy();
    act(() => useLocationStore.setState({ speed: 12 }));
    await view.rerender(<SuggestionCard ranking={ranking} />);
    expect(screen.queryByText('Massa fresca.')).toBeNull();
    expect(screen.getByText('Agora não')).toBeTruthy();
  });
});
