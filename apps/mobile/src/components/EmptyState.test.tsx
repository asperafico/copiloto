import { render, screen } from '@testing-library/react-native';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('shows the title and message', async () => {
    await render(<EmptyState emoji="🧭" title="Roteiro" message="Vazio por enquanto." />);
    expect(screen.getByText('Roteiro')).toBeTruthy();
    expect(screen.getByText('Vazio por enquanto.')).toBeTruthy();
  });
});
