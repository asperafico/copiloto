import { EmptyState } from '@/components/EmptyState';

export default function TripScreen() {
  return (
    <EmptyState
      emoji="🗺️"
      title="Roteiro"
      message="Vazio. Só entram aqui os lugares que você aprovar."
    />
  );
}
