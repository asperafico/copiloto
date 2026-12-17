import * as Speech from 'expo-speech';
import { create } from 'zustand';

interface SpeechState {
  speaking: boolean;
}

export const useSpeechStore = create<SpeechState>()(() => ({ speaking: false }));

export const isSpeaking = (): boolean => useSpeechStore.getState().speaking;

/** Strips markdown so it is not read aloud. */
export function plainText(text: string): string {
  return String(text)
    .replace(/\*\*|__|#+ |`/g, '')
    .replace(/^- /gm, '')
    .replace(/\n+/g, '. ');
}

let utterance = 0;

/** Speaks in Brazilian Portuguese; resolves when the speech ends or is interrupted. */
export function speak(text: string): Promise<void> {
  const clean = plainText(text).slice(0, 1900).trim();
  if (!clean) return Promise.resolve();
  const id = ++utterance;
  return new Promise((resolve) => {
    const done = () => {
      if (id === utterance) useSpeechStore.setState({ speaking: false });
      resolve();
    };
    useSpeechStore.setState({ speaking: true });
    Speech.stop()
      .catch(() => {})
      .then(() => {
        if (id !== utterance) return resolve();
        Speech.speak(clean, {
          language: 'pt-BR',
          rate: 1.05,
          onDone: done,
          onStopped: done,
          onError: done,
        });
      });
  });
}

export function stopSpeaking(): void {
  utterance++;
  useSpeechStore.setState({ speaking: false });
  Speech.stop().catch(() => {});
}
