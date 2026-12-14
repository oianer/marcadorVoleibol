import { describe, expect, it } from 'vitest';
import { bestUnit, formatSize, readSizeLimit, sizeToText } from './size-limit';

const GB = 1024 ** 3;
const MB = 1024 ** 2;

describe('readSizeLimit', () => {
  it('lee un número entero o con decimales, con coma o con punto', () => {
    expect(readSizeLimit('2', 'GB')).toEqual({ kind: 'valid', bytes: 2 * GB });
    expect(readSizeLimit(' 1,5 ', 'GB')).toEqual({ kind: 'valid', bytes: 1.5 * GB });
    expect(readSizeLimit('1.5', 'GB')).toEqual({ kind: 'valid', bytes: 1.5 * GB });
    expect(readSizeLimit('500', 'MB')).toEqual({ kind: 'valid', bytes: 500 * MB });
  });

  it('vacío es sin peso máximo', () => {
    expect(readSizeLimit('', 'GB')).toEqual({ kind: 'empty' });
    expect(readSizeLimit('   ', 'MB')).toEqual({ kind: 'empty' });
  });

  it.each(['abc', '2 GB', '-1', '1,2,3', '1e3', ',5', '2,'])('rechaza «%s»', (text) => {
    expect(readSizeLimit(text, 'GB').kind).toBe('invalid');
  });

  it('rechaza cero y lo desmesurado', () => {
    expect(readSizeLimit('0', 'GB').kind).toBe('invalid');
    expect(readSizeLimit('0,0', 'MB').kind).toBe('invalid');
    expect(readSizeLimit('99999999', 'GB').kind).toBe('invalid');
  });
});

describe('sizeToText', () => {
  it('vuelve a escribir un peso guardado', () => {
    expect(sizeToText(2 * GB, 'GB')).toBe('2');
    expect(sizeToText(1.5 * GB, 'GB')).toBe('1,5');
    expect(sizeToText(750 * MB, 'MB')).toBe('750');
  });

  it('se lee igual que se escribió', () => {
    for (const text of ['2', '1,5', '0,25']) {
      const read = readSizeLimit(text, 'GB');
      expect(read.kind === 'valid' && sizeToText(read.bytes, 'GB')).toBe(text);
    }
  });
});

describe('formatSize', () => {
  it('usa MB por debajo de 1 GB y GB desde 1 GB', () => {
    expect(formatSize(GB)).toBe('1,0 GB');
    expect(formatSize(1.9 * GB)).toBe('1,9 GB');
    expect(formatSize(500 * MB)).toBe('500,0 MB');
    expect(bestUnit(GB - 1)).toBe('MB');
  });
});
