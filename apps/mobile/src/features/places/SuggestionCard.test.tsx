import { fireEvent, render, screen } from '@testing-library/react-native';
import { act } from 'react';

import { useLocationStore } from '@/features/map/locationStore';
import { useDrivingStore } from '@/features/driving/store';
import { useMealPromptStore } from '@/features/meals/promptStore';
import { useNarrationStore } from '@/features/narration/store';
import { DEFAULT_PROFILE } from '@/features/profile/types';
import { mealOptions, ranked } from '@/features/ranking/score';
import type { RankingContext } from '@/features/ranking/useRanking';
import { useTripStore } from '@/features/trip/store';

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
    useDrivingStore.setState({ driving: false });
    useNarrationStore.getState().resetTrip();
    useTripStore.getState().clear();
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

  it('uses the large layout in driving mode even when stopped', async () => {
    act(() => {
      usePlacesStore.getState().select('a');
      useDrivingStore.setState({ driving: true });
    });
    await render(<SuggestionCard ranking={ranking} />);
    expect(screen.queryByText('Massa fresca.')).toBeNull();
    expect(screen.getByText('+ Roteiro')).toBeTruthy();
  });

  it('shows the side and the narration of an announced place', async () => {
    act(() => {
      useNarrationStore.getState().announce({
        placeId: 'a',
        side: 'direita',
        text: 'Olhe para a sua direita: você está passando pelo Cantina A.',
        clockMs: 0,
        log: { time: '12:00', name: 'Cantina A', side: 'direita' },
      });
      usePlacesStore.getState().select('a', 'auto');
    });
    await render(<SuggestionCard ranking={ranking} />);
    expect(screen.getByText('➡ à direita')).toBeTruthy();
    expect(screen.getByText(/Olhe para a sua direita/)).toBeTruthy();
  });

  it('adds to the trip only when the user taps "+ Roteiro"', async () => {
    act(() => usePlacesStore.getState().select('a'));
    await render(<SuggestionCard ranking={ranking} />);
    expect(useTripStore.getState().items).toHaveLength(0);
    fireEvent.press(screen.getByText('+ Roteiro'));
    expect(useTripStore.getState().items.map((p) => p.id)).toEqual(['a']);
    expect(usePlacesStore.getState().selectedId).toBeNull();
  });

  it('"Agora não" closes the card without saving', async () => {
    act(() => usePlacesStore.getState().select('a'));
    await render(<SuggestionCard ranking={ranking} />);
    fireEvent.press(screen.getByText('Agora não'));
    expect(usePlacesStore.getState().selectedId).toBeNull();
    expect(useTripStore.getState().items).toHaveLength(0);
  });
});
