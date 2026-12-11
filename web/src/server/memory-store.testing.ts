// Almacén y límites en memoria, con un reloj que avanzan las pruebas: simulan Upstash.
import type { LiveStore } from './live-store';
import { LIMITS, type LimitRule, type RateLimits } from './rate-limits';

export class Clock {
  constructor(public ms = Date.parse('2026-12-12T10:00:00Z')) {}
  advance(ms: number): void {
    this.ms += ms;
  }
}

export class MemoryStore implements LiveStore {
  readonly entries = new Map<string, { value: string; expiresAt: number }>();
  /** Comandos recibidos, para comprobar el gasto. */
  commands = 0;

  constructor(private readonly clock: Clock) {}

  async get(key: string): Promise<string | null> {
    this.commands++;
    return this.read(key);
  }

  async commit({ conditions, writes, renew = [], deletes = [], ttlSeconds }: Parameters<LiveStore['commit']>[0]) {
    this.commands++;
    if (conditions.some(({ key, expected }) => this.read(key) !== expected)) return false;
    const expiresAt = this.clock.ms + ttlSeconds * 1000;
    for (const [key, value] of Object.entries(writes)) this.entries.set(key, { value, expiresAt });
    for (const key of renew) {
      const entry = this.entries.get(key);
      if (entry) entry.expiresAt = expiresAt;
    }
    for (const key of deletes) this.entries.delete(key);
    return true;
  }

  private read(key: string): string | null {
    const entry = this.entries.get(key);
    return entry && entry.expiresAt > this.clock.ms ? entry.value : null;
  }
}

/** Ventana deslizante exacta, con los mismos límites que en Upstash. */
export class MemoryLimits implements RateLimits {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly clock: Clock) {}

  async hit(rule: LimitRule, ip: string): Promise<boolean> {
    const recent = this.recent(rule, ip);
    if (recent.length >= LIMITS[rule].requests) return false;
    recent.push(this.clock.ms);
    return true;
  }

  async allowed(rule: LimitRule, ip: string): Promise<boolean> {
    return this.recent(rule, ip).length < LIMITS[rule].requests;
  }

  private recent(rule: LimitRule, ip: string): number[] {
    const key = `${rule}:${ip}`;
    const since = this.clock.ms - LIMITS[rule].windowMs;
    const recent = (this.hits.get(key) ?? []).filter((time) => time > since);
    this.hits.set(key, recent);
    return recent;
  }
}
