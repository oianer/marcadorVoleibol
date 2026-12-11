/** El tema de anotar y seguir, elegido en cada dispositivo (D5). */
export type LiveTheme = 'light' | 'dark';

const KEY = 'volleyscore.live-theme';

/** Claro si no se ha elegido otro o no se puede leer. */
export function loadLiveTheme(): LiveTheme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Si no se puede guardar, la elección vale solo mientras no se salga de la pantalla. */
export function saveLiveTheme(theme: LiveTheme): void {
  try {
    localStorage.setItem(KEY, theme);
  } catch (error) {
    console.error('No se ha podido guardar el tema', error);
  }
}
