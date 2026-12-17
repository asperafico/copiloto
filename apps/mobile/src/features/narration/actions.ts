import { useMealPromptStore } from '@/features/meals/promptStore';
import { usePlacesStore } from '@/features/places/store';
import type { Place } from '@/features/places/types';
import { useProfileStore } from '@/features/profile/store';
import { useSimulatorStore } from '@/features/simulator/store';
import { useTripStore } from '@/features/trip/store';
import { speak, stopSpeaking } from '@/lib/speech';

import { useNarrationStore } from './store';
import { parseVoiceCommand, type VoiceIntent } from './voiceCommands';

const say = (text: string): void => {
  if (useProfileStore.getState().profile.consents.voice) void speak(text);
};

/** "Agora não": closes whatever card is open and silences the narration. */
export function dismissCard(): void {
  stopSpeaking();
  usePlacesStore.getState().select(null);
  useMealPromptStore.getState().close();
  useSimulatorStore.getState().patch({ holdUntil: 0 });
}

/** "+ Roteiro": only ever called from an explicit tap or voice command. */
export function saveToTrip(place: Place): boolean {
  return useTripStore.getState().add(place);
}

function selectedPlace(): Place | undefined {
  const { selectedId, places } = usePlacesStore.getState();
  return selectedId ? places.find((p) => p.id === selectedId) : undefined;
}

/** Handles what the user said into the driving-mode microphone. */
export function handleVoiceCommand(text: string): VoiceIntent {
  const place = selectedPlace();
  const hasCard = place !== undefined || useMealPromptStore.getState().open !== null;
  const intent = parseVoiceCommand(text, hasCard);
  switch (intent) {
    case 'dismiss':
      dismissCard();
      say('Tudo bem.');
      break;
    case 'save':
      if (place)
        say(saveToTrip(place) ? `Salvei ${place.name} no roteiro.` : 'Já está no roteiro.');
      break;
    case 'more':
      if (place) {
        const narration = useNarrationStore.getState().current;
        say(place.desc ?? narration?.text ?? 'Ainda não tenho mais detalhes sobre este lugar.');
      }
      break;
    case 'go':
      // The route itself arrives in Phase 3; nothing navigates without it.
      say('A navegação até o lugar chega na próxima etapa. Diga "salva" para guardar no roteiro.');
      break;
    case 'question':
      say(
        'Ainda não respondo perguntas por voz. Isso chega com o Guia com inteligência artificial.',
      );
      break;
  }
  return intent;
}
