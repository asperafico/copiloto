import { parseVoiceCommand } from './voiceCommands';

describe('parseVoiceCommand', () => {
  it.each([
    ['Sim', 'go'],
    ['quero ir', 'go'],
    ['me leva lá', 'go'],
    ['salva', 'save'],
    ['coloca no roteiro', 'save'],
    ['agora não', 'dismiss'],
    ['Não', 'dismiss'],
    ['próximo', 'dismiss'],
    ['conta mais', 'more'],
    ['que horas fecha?', 'question'],
  ] as const)('with a card open, "%s" means %s', (text, intent) => {
    expect(parseVoiceCommand(text, true)).toBe(intent);
  });

  it('treats everything as a question when no card is open', () => {
    expect(parseVoiceCommand('sim', false)).toBe('question');
    expect(parseVoiceCommand('salva', false)).toBe('question');
  });
});
