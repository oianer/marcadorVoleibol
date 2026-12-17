import { describe, expect, it } from 'vitest';
import { applyTemplate, clampBox, materializeCover } from './cover';
import { createProject } from './create-project';
import {
  addImage,
  coverDesignOf,
  editCover,
  isUntouched,
  addText,
  elementById,
  elementLabel,
  fitBox,
  freeId,
  hasText,
  keepsRatio,
  layerEnds,
  moveBox,
  moveLayer,
  removeBackgroundImage,
  removeElement,
  resizeBox,
  setBox,
  setStyle,
  setText,
  setVisible,
  snapToCenter,
} from './cover-edit';
import { presentationSample, withPresentation } from './presentation.testing';
import type { CoverBox, CoverDesign, TeamLogo } from './project';

const data = presentationSample();
const base = (): CoverDesign => materializeCover(data);
const image: TeamLogo = { png: new Uint8Array([1]), width: 800, height: 400 };
const box = (x: number, y: number, width: number, height: number): CoverBox => ({ x, y, width, height });
const ids = (design: CoverDesign) => design.elements.map(({ id }) => id);

describe('mover', () => {
  it('desplaza la caja', () => {
    expect(moveBox(box(10, 10, 20, 10), 0.5, -2)).toEqual(box(10.5, 8, 20, 10));
  });

  it('se queda pegada al borde, entera', () => {
    expect(moveBox(box(10, 10, 20, 10), -50, 200)).toEqual(box(0, 90, 20, 10));
    expect(moveBox(box(70, 10, 20, 10), 50, 0)).toEqual(box(80, 10, 20, 10));
  });

  it('con pasos de 0,5 no acumula error', () => {
    let moved = box(10, 10, 20, 10);
    for (let step = 0; step < 30; step++) moved = moveBox(moved, 0.1, 0.1);
    expect(moved.x).toBe(13);
    expect(moved.y).toBe(13);
  });
});

describe('guías de centrado', () => {
  it('cerca del centro horizontal, queda centrada en ese eje y solo en él', () => {
    const { box: snapped, guides } = snapToCenter(box(39.5, 10, 20, 10));
    expect(snapped).toEqual(box(40, 10, 20, 10));
    expect(guides).toEqual({ x: true, y: false });
  });

  it('cerca del centro vertical', () => {
    const { box: snapped, guides } = snapToCenter(box(10, 44.4, 20, 10));
    expect(snapped).toEqual(box(10, 45, 20, 10));
    expect(guides).toEqual({ x: false, y: true });
  });

  it('en los dos ejes a la vez', () => {
    const { box: snapped, guides } = snapToCenter(box(40.5, 45.5, 20, 10));
    expect(snapped).toEqual(box(40, 45, 20, 10));
    expect(guides).toEqual({ x: true, y: true });
  });

  it('lejos del centro, no toca nada', () => {
    const start = box(10, 10, 20, 10);
    expect(snapToCenter(start)).toEqual({ box: start, guides: { x: false, y: false } });
  });

  it('justo en el límite se imanta y pasado, no', () => {
    expect(snapToCenter(box(39, 10, 20, 10)).guides.x).toBe(true);
    expect(snapToCenter(box(38.9, 10, 20, 10)).guides.x).toBe(false);
  });

  it('una caja tan grande como la portada no enseña guía que no puede cumplir', () => {
    const { guides } = snapToCenter(box(0, 0, 100, 100));
    expect(guides).toEqual({ x: true, y: true });
  });
});

describe('tamaño', () => {
  it('cambia el ancho y el alto por separado', () => {
    expect(resizeBox(box(10, 10, 20, 10), { width: 30 })).toEqual(box(10, 10, 30, 10));
    expect(resizeBox(box(10, 10, 20, 10), { height: 5 })).toEqual(box(10, 10, 20, 5));
  });

  it('no sale de la portada', () => {
    expect(resizeBox(box(80, 90, 10, 5), { width: 50, height: 50 })).toEqual(box(80, 90, 20, 10));
  });

  it('no baja del mínimo', () => {
    expect(resizeBox(box(10, 10, 20, 10), { width: 0, height: -3 })).toEqual(box(10, 10, 1, 1));
  });

  it('conservando la proporción, la otra medida acompaña', () => {
    expect(resizeBox(box(10, 10, 20, 10), { width: 40 }, true)).toEqual(box(10, 10, 40, 20));
    expect(resizeBox(box(10, 10, 20, 10), { height: 5 }, true)).toEqual(box(10, 10, 10, 5));
  });

  it('conservando la proporción, al chocar con el borde mantiene la proporción', () => {
    const resized = resizeBox(box(60, 10, 20, 10), { width: 80 }, true);
    expect(resized.width).toBe(40);
    expect(resized.height).toBe(20);
    const tall = resizeBox(box(10, 80, 20, 10), { width: 80 }, true);
    expect(tall.height).toBe(20);
    expect(tall.width).toBe(40);
  });

  it('solo los escudos y las imágenes conservan la proporción', () => {
    expect(keepsRatio({ kind: 'logo-A' })).toBe(true);
    expect(keepsRatio({ kind: 'logo-B' })).toBe(true);
    expect(keepsRatio({ kind: 'image' })).toBe(true);
    for (const kind of ['team-A', 'name', 'text', 'band'] as const) expect(keepsRatio({ kind })).toBe(false);
  });

  it('solo llevan texto los que no son imagen ni franja', () => {
    expect(hasText({ kind: 'text' })).toBe(true);
    expect(hasText({ kind: 'datetime' })).toBe(true);
    for (const kind of ['logo-A', 'image', 'band'] as const) expect(hasText({ kind })).toBe(false);
  });
});

describe('elementos', () => {
  it('cambia la caja dejándola dentro', () => {
    const design = setBox(base(), 'note', box(-5, 95, 30, 20));
    expect(elementById(design, 'note')!.box).toEqual(clampBox(box(-5, 95, 30, 20)));
  });

  it('el estilo se mezcla y `undefined` vuelve al del diseño', () => {
    let design = setStyle(base(), 'note', { color: '#ff0000', align: 'start' });
    expect(elementById(design, 'note')!.style).toEqual({ opacity: 0.8, color: '#ff0000', align: 'start' });
    design = setStyle(design, 'note', { color: undefined });
    expect(elementById(design, 'note')!.style).toEqual({ opacity: 0.8, align: 'start' });
  });

  it('mostrar y ocultar no toca los demás', () => {
    const design = setVisible(base(), 'venue', false);
    expect(design.elements.filter(({ visible }) => !visible).map(({ id }) => id)).toEqual(['venue']);
  });

  it('cambia el texto de un texto libre', () => {
    const { design, id } = addText(base());
    expect(elementById(setText(design, id, 'Jornada 12'), id)!.text).toBe('Jornada 12');
  });
});

describe('capas', () => {
  it('«Traer delante» lo pone el último y «Enviar atrás», el primero', () => {
    const design = base();
    const front = moveLayer(design, 'competition', 'front');
    expect(ids(front).at(-1)).toBe('competition');
    expect(ids(front)).toHaveLength(ids(design).length);
    const back = moveLayer(design, 'note', 'back');
    expect(ids(back)[0]).toBe('note');
    expect(ids(back)).toHaveLength(ids(design).length);
  });

  it('un elemento que no existe no cambia nada', () => {
    const design = base();
    expect(moveLayer(design, 'nada', 'front')).toBe(design);
  });

  it('sabe cuándo ya está en un extremo', () => {
    const design = base();
    const first = design.elements[0]!.id;
    const last = design.elements.at(-1)!.id;
    expect(layerEnds(design, first)).toEqual({ front: false, back: true });
    expect(layerEnds(design, last)).toEqual({ front: true, back: false });
    expect(layerEnds(design, 'name')).toEqual({ front: false, back: false });
  });

  it('un texto traído delante queda encima de una imagen', () => {
    let { design } = addImage(base(), image);
    const added = addText(design);
    design = moveLayer(added.design, 'image-1', 'front');
    expect(ids(design).at(-1)).toBe('image-1');
    design = moveLayer(design, added.id, 'front');
    expect(ids(design).slice(-2)).toEqual(['image-1', added.id]);
  });
});

describe('añadir', () => {
  it('un texto libre, visible, centrado y delante', () => {
    const { design, id } = addText(base());
    expect(id).toBe('text-1');
    const element = design.elements.at(-1)!;
    expect(element).toMatchObject({ id, kind: 'text', visible: true, text: 'Texto' });
    expect(element.box.x + element.box.width / 2).toBeCloseTo(50);
    expect(element.box.y + element.box.height / 2).toBeCloseTo(50);
    expect(clampBox(element.box)).toEqual(element.box);
  });

  it('cada texto, con su identificador', () => {
    const first = addText(base());
    const second = addText(first.design);
    expect([first.id, second.id]).toEqual(['text-1', 'text-2']);
    expect(addText(removeElement(second.design, 'text-1')).id).toBe('text-1');
  });

  it('una imagen guarda su recurso y se dibuja sin deformarse', () => {
    const { design, id } = addImage(base(), image);
    const element = elementById(design, id)!;
    expect(element.kind).toBe('image');
    expect(design.images[element.image!]).toBe(image);
    // 800 x 400 es 2:1; en píxeles de la portada, el ancho es el doble que el alto.
    expect((element.box.width * 1920) / (element.box.height * 1080)).toBeCloseTo(2, 2);
    expect(clampBox(element.box)).toEqual(element.box);
  });

  it('dos imágenes no comparten recurso', () => {
    const first = addImage(base(), image);
    const second = addImage(first.design, { ...image, width: 10 });
    const keys = second.design.elements.flatMap(({ image }) => (image ? [image] : []));
    expect(new Set(keys).size).toBe(2);
    expect(Object.keys(second.design.images)).toHaveLength(2);
  });

  it('caben imágenes muy altas y muy anchas', () => {
    for (const [width, height] of [
      [100, 1000],
      [1000, 100],
      [1, 1],
    ] as const) {
      const fitted = fitBox({ width, height }, 50);
      expect(fitted.width).toBeLessThanOrEqual(50.001);
      expect(fitted.height).toBeLessThanOrEqual(50.001);
      expect(clampBox(fitted)).toEqual(fitted);
    }
  });

  it('un identificador libre salta los ocupados', () => {
    expect(freeId('text', ['text-1', 'text-3'])).toBe('text-2');
    expect(freeId('text', [])).toBe('text-1');
  });
});

describe('quitar', () => {
  it('un dato del partido se oculta y sigue en la lista', () => {
    const design = removeElement(base(), 'venue');
    expect(elementById(design, 'venue')).toMatchObject({ visible: false });
    expect(ids(design)).toEqual(ids(base()));
  });

  it('un añadido se borra', () => {
    const { design, id } = addText(base());
    expect(ids(removeElement(design, id))).toEqual(ids(base()));
  });

  it('una imagen añadida se borra con su recurso', () => {
    const { design, id } = addImage(base(), image);
    const removed = removeElement(design, id);
    expect(ids(removed)).toEqual(ids(base()));
    expect(removed.images).toEqual({});
  });

  it('el recurso se conserva si otro elemento lo usa', () => {
    const { design, id } = addImage(base(), image);
    const key = elementById(design, id)!.image!;
    const shared: CoverDesign = {
      ...design,
      elements: [...design.elements, { ...elementById(design, id)!, id: 'image-2' }],
    };
    expect(Object.keys(removeElement(shared, id).images)).toEqual([key]);
  });

  it('un elemento que no existe no cambia nada', () => {
    const design = base();
    expect(removeElement(design, 'nada')).toBe(design);
  });
});

describe('imagen de fondo', () => {
  const withBackground = (design: CoverDesign, key = 'background'): CoverDesign => ({
    ...design,
    background: { kind: 'image', image: key, fit: 'contain' },
    images: { ...design.images, [key]: image },
  });

  it('se quita y la portada vuelve al color del diseño', () => {
    const removed = removeBackgroundImage(withBackground(base()));
    expect(removed.background).toEqual({ kind: 'color' });
    expect(removed.images).toEqual({});
  });

  it('se conserva el recurso si un elemento lo usa', () => {
    const { design, id } = addImage(base(), image);
    const key = elementById(design, id)!.image!;
    const removed = removeBackgroundImage(withBackground(design, key));
    expect(removed.background).toEqual({ kind: 'color' });
    expect(Object.keys(removed.images)).toEqual([key]);
  });

  it('sin imagen de fondo no cambia nada', () => {
    const design = base();
    expect(removeBackgroundImage(design)).toBe(design);
  });
});

describe('nombres', () => {
  const teams = data.teams;
  it('usan los nombres de los equipos', () => {
    expect(elementLabel({ id: 'logo-A', kind: 'logo-A' }, teams)).toBe(`Escudo de ${teams.A.name}`);
    expect(elementLabel({ id: 'team-B', kind: 'team-B' }, teams)).toBe(`Nombre de ${teams.B.name}`);
  });

  it('los textos libres, con lo que dicen', () => {
    expect(elementLabel({ id: 'text-1', kind: 'text', text: ' Jornada 12 ' }, teams)).toBe('Texto «Jornada 12»');
    expect(elementLabel({ id: 'text-1', kind: 'text', text: '' }, teams)).toBe('Texto');
  });

  it('las imágenes, numeradas', () => {
    expect(elementLabel({ id: 'image-2', kind: 'image' }, teams)).toBe('Imagen 2');
  });

  it('cada elemento tiene nombre distinto', () => {
    const names = base().elements.map((element) => elementLabel(element, teams));
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('en el proyecto', () => {
  const project = withPresentation(createProject({ name: 'P' }));

  it('sin diseño propio se edita la clásica con los datos de ahora', () => {
    expect(coverDesignOf(project)).toEqual(materializeCover(project));
  });

  it('el primer cambio guarda el diseño', () => {
    const edited = editCover(project, (design) => setVisible(design, 'venue', false));
    const design = edited.presentation.cover.design!;
    expect(elementById(design, 'venue')!.visible).toBe(false);
    expect(project.presentation.cover.design).toBeUndefined();
    // El resto del proyecto, intacto.
    expect(edited.presentation.lineup).toBe(project.presentation.lineup);
    expect(edited.presentation.cover.enabled).toBe(project.presentation.cover.enabled);
  });

  it('deshacer a mano lo deja como si no se hubiera tocado', () => {
    const hidden = editCover(project, (design) => setVisible(design, 'venue', false));
    const shown = editCover(hidden, (design) => setVisible(design, 'venue', true));
    expect(shown.presentation.cover).not.toHaveProperty('design');
    expect(shown.presentation.cover.durationMs).toBe(project.presentation.cover.durationMs);
  });

  it('con una imagen añadida ya no es la de siempre', () => {
    const edited = editCover(project, (design) => addImage(design, image).design);
    expect(isUntouched(edited.presentation.cover.design!, edited)).toBe(false);
  });

  it('cambiar de plantilla y volver a la clásica la deja sin tocar', () => {
    const versus = editCover(project, (design) => applyTemplate(design, 'versus', project));
    expect(versus.presentation.cover.design?.template).toBe('versus');
    const classic = editCover(versus, (design) => applyTemplate(design, 'classic', project));
    expect(classic.presentation.cover).not.toHaveProperty('design');
  });
});
