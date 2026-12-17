import { EmptyState } from '@/components/EmptyState';

export default function YouScreen() {
  return (
    <EmptyState
      emoji="🧠"
      title="Você"
      message="Aqui você verá tudo o que o Copiloto aprendeu e poderá apagar quando quiser."
    />
  );
}
