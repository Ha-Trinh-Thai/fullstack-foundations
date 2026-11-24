import { getStoredTheme, setTheme, THEME_KEY } from './theme';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test('getStoredTheme returns null on junk value', () => {
  localStorage.setItem(THEME_KEY, 'purple');
  expect(getStoredTheme()).toBeNull();
});

test('getStoredTheme returns null when storage throws', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(getStoredTheme()).toBeNull();
});

test('setTheme sets data-theme and stores it', () => {
  setTheme('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(getStoredTheme()).toBe('dark');
});

test('setTheme still applies when storage throws', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  setTheme('light');
  expect(document.documentElement.dataset.theme).toBe('light');
});
