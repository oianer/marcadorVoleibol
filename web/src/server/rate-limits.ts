// Límites de consultas por IP con ventana deslizante (L9). Lo que sirve la caché de la CDN (L5) no
// llega a las funciones, así que no cuenta.
import { Ratelimit } from '@upstash/ratelimit';
import type { Redis } from '@upstash/redis';

const MINUTE = 60_000;

export const LIMITS = {
  /** Crear partidos: de sobra para un día de torneo. */
  create: { requests: 10, windowMs: 60 * MINUTE },
  /** Leer el resumen o el registro: generoso, para no molestar a quien sigue el partido. */
  read: { requests: 60, windowMs: MINUTE },
  /** Borrar partidos: los de una temporada de una vez, pero no a ciegas. */
  delete: { requests: 30, windowMs: 60 * MINUTE },
  /** Códigos que no existen: estricto, para frenar a quien los vaya probando. */
  miss: { requests: 10, windowMs: 10 * MINUTE },
} as const;

export type LimitRule = keyof typeof LIMITS;

export interface RateLimits {
  /** Cuenta un uso; `false` si ya se había llegado al límite. */
  hit(rule: LimitRule, ip: string): Promise<boolean>;
  /** Sin contar: `false` si se ha llegado al límite. */
  allowed(rule: LimitRule, ip: string): Promise<boolean>;
}

export function upstashLimits(redis: Redis): RateLimits {
  const limiters = new Map(
    Object.entries(LIMITS).map(([rule, { requests, windowMs }]) => [
      rule,
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(requests, `${windowMs} ms`),
        prefix: `live:ratelimit:${rule}`,
      }),
    ]),
  );
  const limiter = (rule: LimitRule) => limiters.get(rule)!;
  return {
    hit: async (rule, ip) => (await limiter(rule).limit(ip)).success,
    allowed: async (rule, ip) => (await limiter(rule).getRemaining(ip)).remaining > 0,
  };
}
