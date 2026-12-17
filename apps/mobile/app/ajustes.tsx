import { EmptyState } from '@/components/EmptyState';

export default function SettingsScreen() {
  return (
    <EmptyState
      emoji="⚙️"
      title="Ajustes"
      message="Perfil, avisos por categoria, raio dos avisos e voz ficam aqui."
    />
  );
}
