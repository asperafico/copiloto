/** Voice commands in driving mode (SPEC §8), ported from the prototype. */

export type VoiceIntent = 'go' | 'save' | 'dismiss' | 'more' | 'question';

/** Interprets what the user said while a place card is open (or not). */
export function parseVoiceCommand(text: string, hasPlaceCard: boolean): VoiceIntent {
  const s = text.toLowerCase().trim();
  if (!hasPlaceCard) return 'question';
  if (/^(sim|quero|vamos|bora|ok|pode|me leva|leva)/.test(s)) return 'go';
  if (/roteiro|salva|guarda/.test(s)) return 'save';
  if (/^(n[aã]o|agora n|pr[oó]ximo|depois)/.test(s)) return 'dismiss';
  if (/mais|conta|fala/.test(s)) return 'more';
  return 'question';
}
