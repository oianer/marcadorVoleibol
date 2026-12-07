import { describe, expect, it } from 'vitest';
import { formatTime, parseOffset, parseTime } from './video-time';

const ms = (h: number, m: number, s: number, milli = 0) => ((h * 60 + m) * 60 + s) * 1000 + milli;

describe('parseTime', () => {
  it.each([
    ['00:18.500', ms(0, 0, 18, 500)],
    ['1:02:03.250', ms(1, 2, 3, 250)],
    ['01:02:03', ms(1, 2, 3)],
    ['18:30', ms(0, 18, 30)],
    ['75:30', ms(1, 15, 30)],
    ['18', ms(0, 0, 18)],
    ['5', ms(0, 0, 5)],
    ['130', ms(0, 1, 30)],
    ['1830', ms(0, 18, 30)],
    ['11830', ms(1, 18, 30)],
    ['111830', ms(11, 18, 30)],
    ['1830.5', ms(0, 18, 30, 500)],
    ['18:30,05', ms(0, 18, 30, 50)],
    ['0', 0],
    ['  18:30 ', ms(0, 18, 30)],
  ])('%s', (text, expected) => {
    expect(parseTime(text)).toEqual({ ok: true, ms: expected });
  });

  it.each([
    ['12:75', 'segundos'],
    ['1275', 'segundos'],
    ['1:75:00', 'minutos'],
    ['17500', 'minutos'],
    ['-5', 'negativo'],
    ['-1:00', 'negativo'],
    ['', 'Escribe'],
    ['abc', 'Escribe'],
    ['1:5', 'Escribe'],
    ['1:2:3:4', 'Escribe'],
    ['18.', 'Escribe'],
    ['18.1234', 'Escribe'],
    ['1e3', 'Escribe'],
  ])('rechaza «%s»', (text, reason) => {
    expect(parseTime(text)).toEqual({ ok: false, error: expect.stringContaining(reason) as string });
  });
});

describe('formatTime', () => {
  it.each([
    [0, '00:00.000'],
    [ms(0, 18, 30), '18:30.000'],
    [ms(1, 2, 3, 45), '1:02:03.045'],
    [-1500, '-00:01.500'],
  ])('%i es %s', (time, text) => {
    expect(formatTime(time)).toBe(text);
    if (time >= 0) expect(parseTime(text)).toEqual({ ok: true, ms: time });
  });
});

describe('parseOffset', () => {
  it.each([
    ['1,5', 1500],
    ['+1.5', 1500],
    ['-2', -2000],
    ['−0,25', -250],
    ['90', ms(0, 1, 30)],
    ['-1:30', -ms(0, 1, 30)],
  ])('%s', (text, expected) => {
    expect(parseOffset(text)).toEqual({ ok: true, ms: expected });
  });

  it.each(['', '-', 'abc', '1:75', '--1', '1,2345'])('rechaza «%s»', (text) => {
    expect(parseOffset(text).ok).toBe(false);
  });
});
