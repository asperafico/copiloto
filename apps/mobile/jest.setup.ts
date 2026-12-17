// In-memory stand-in for MMKV (the real one needs native code).
jest.mock('react-native-mmkv', () => ({
  createMMKV: () => {
    const data = new Map<string, string | number | boolean>();
    return {
      getString: (key: string) => {
        const value = data.get(key);
        return typeof value === 'string' ? value : undefined;
      },
      set: (key: string, value: string | number | boolean) => {
        data.set(key, value);
      },
      remove: (key: string) => data.delete(key),
      clearAll: () => data.clear(),
    };
  },
}));

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

jest.mock('expo-speech', () => ({
  speak: jest.fn((_text: string, options?: { onDone?: () => void }) => options?.onDone?.()),
  stop: jest.fn(() => Promise.resolve()),
}));
