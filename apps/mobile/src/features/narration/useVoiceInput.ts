import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useState } from 'react';

import { stopSpeaking } from '@/lib/speech';

/** Push-to-talk speech recognition in pt-BR. Calls `onFinal` with what was heard. */
export function useVoiceInput(onFinal: (text: string) => void): {
  listening: boolean;
  toggle: () => void;
} {
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', () => setListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript;
    if (event.isFinal && text) onFinal(text);
  });

  const toggle = useCallback(() => {
    if (listening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    stopSpeaking();
    ExpoSpeechRecognitionModule.requestPermissionsAsync()
      .then((permission) => {
        if (!permission.granted) return;
        ExpoSpeechRecognitionModule.start({ lang: 'pt-BR', interimResults: false });
      })
      .catch((error: unknown) => console.warn('Microfone indisponível', error));
  }, [listening]);

  return { listening, toggle };
}
