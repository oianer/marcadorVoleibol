// Atajos de teclado del panel: una tecla por acción, sin Ctrl, Alt ni Windows.

export const SHORTCUT_ACTIONS = [
  { id: 'pointA', label: 'Punto del equipo A' },
  { id: 'pointB', label: 'Punto del equipo B' },
  { id: 'undo', label: 'Deshacer' },
  { id: 'redo', label: 'Rehacer' },
  { id: 'serve', label: 'Cambiar saque' },
  { id: 'stopwatch', label: 'Iniciar o pausar el cronómetro' },
] as const;

export type ShortcutAction = (typeof SHORTCUT_ACTIONS)[number]['id'];
export type Shortcuts = { readonly [action in ShortcutAction]: string };

export const DEFAULT_SHORTCUTS: Shortcuts = {
  pointA: 'a',
  pointB: 'b',
  undo: 'z',
  redo: 'y',
  serve: 's',
  stopwatch: 'c',
};

export type AssignResult =
  | { readonly ok: true; readonly shortcuts: Shortcuts }
  | { readonly ok: false; readonly error: string };

/** La tecla tal como se guarda: da igual que estén activas las mayúsculas. */
export function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

export function findAction(shortcuts: Shortcuts, key: string): ShortcutAction | null {
  const wanted = normalizeKey(key);
  return SHORTCUT_ACTIONS.find(({ id }) => shortcuts[id] === wanted)?.id ?? null;
}

/** Asigna una tecla, o explica el conflicto. */
export function assignShortcut(
  shortcuts: Shortcuts,
  action: ShortcutAction,
  pressed: string,
): AssignResult {
  const key = normalizeKey(pressed);
  if (/^[\d:.,]$/.test(key)) {
    return invalid(`La tecla «${key}» hace falta para escribir tiempos.`);
  }
  // Las demás (espacio, Intro, flechas…) mueven el foco, pulsan botones o corrigen el texto.
  if ([...key].length !== 1 || !key.trim()) {
    return invalid('Esa tecla no se puede usar. Elige una letra o un símbolo.');
  }
  const owner = SHORTCUT_ACTIONS.find(({ id }) => id !== action && shortcuts[id] === key);
  if (owner) return invalid(`La tecla «${key}» ya se usa para «${owner.label}».`);
  return { ok: true, shortcuts: { ...shortcuts, [action]: key } };
}

/** Atajos a partir de datos guardados: los predeterminados si no son válidos. */
export function parseShortcuts(data: unknown): Shortcuts {
  if (typeof data !== 'object' || data === null) return DEFAULT_SHORTCUTS;
  const saved = data as Partial<Record<ShortcutAction, unknown>>;
  let shortcuts = Object.fromEntries(SHORTCUT_ACTIONS.map(({ id }) => [id, ''])) as Shortcuts;
  for (const { id } of SHORTCUT_ACTIONS) {
    const key = saved[id];
    const result = typeof key === 'string' ? assignShortcut(shortcuts, id, key) : null;
    if (!result?.ok) return DEFAULT_SHORTCUTS;
    shortcuts = result.shortcuts;
  }
  return shortcuts;
}

function invalid(error: string): AssignResult {
  return { ok: false, error };
}
