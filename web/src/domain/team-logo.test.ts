import { describe, expect, it } from 'vitest';
import { logoFileType, logoSize } from './team-logo';

const text = (content: string) => new TextEncoder().encode(content);

describe('tipo de archivo del escudo', () => {
  it.each([
    ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]],
    ['image/jpeg', [0xff, 0xd8, 0xff, 0xe0]],
    ['image/webp', [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]],
  ])('reconoce %s por su cabecera', (type, bytes) => {
    expect(logoFileType(new Uint8Array(bytes))).toBe(type);
  });

  it.each([
    '<svg xmlns="http://www.w3.org/2000/svg"/>',
    '﻿<?xml version="1.0"?>\n<!-- escudo -->\n<!DOCTYPE svg>\n<svg viewBox="0 0 1 1"></svg>',
    '<s:svg xmlns:s="http://www.w3.org/2000/svg"></s:svg>',
  ])('reconoce el SVG %s', (content) => {
    expect(logoFileType(text(content))).toBe('image/svg+xml');
  });

  it.each([
    '',
    'esto no es una imagen',
    'texto que menciona <svg> a mitad',
    '<html><body></body></html>',
    'GIF89a',
    'RIFF....WAVE',
  ])('rechaza "%s"', (content) => {
    expect(logoFileType(text(content))).toBeNull();
  });
});

describe('tamaño del escudo', () => {
  it('reduce las imágenes grandes a 1024 px de lado largo, sin deformarlas', () => {
    expect(logoSize(4000, 2000, false)).toEqual({ width: 1024, height: 512 });
    expect(logoSize(2000, 4000, false)).toEqual({ width: 512, height: 1024 });
  });

  it('no amplía un mapa de bits pequeño, pero sí un vectorial', () => {
    expect(logoSize(100, 50, false)).toEqual({ width: 100, height: 50 });
    expect(logoSize(100, 50, true)).toEqual({ width: 1024, height: 512 });
  });

  it('nunca deja un lado en cero', () => {
    expect(logoSize(10000, 1, false)).toEqual({ width: 1024, height: 1 });
  });

  it('usa un cuadrado si el SVG no declara tamaño', () => {
    expect(logoSize(0, 0, true)).toEqual({ width: 1024, height: 1024 });
  });

  it('las imágenes de la portada, hasta 1920', () => {
    expect(logoSize(4000, 2000, false, 1920)).toEqual({ width: 1920, height: 960 });
    expect(logoSize(100, 50, true, 1920)).toEqual({ width: 1920, height: 960 });
    expect(logoSize(1500, 1000, false, 1920)).toEqual({ width: 1500, height: 1000 });
  });
});
