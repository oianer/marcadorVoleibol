// Almacén en Upstash Redis (L6). Cada partido son tres claves con caducidad: la de edición, por id, y
// el resumen y el registro, por código. La comprobación y la escritura van en un script de Lua, que
// Redis ejecuta de una vez y Upstash cuenta como un solo comando.
import type { Redis } from '@upstash/redis';
import type { LiveStore } from './live-store';

// KEYS: condiciones (n), escrituras (m), renovaciones. ARGV: n, m, segundos, valores esperados ('' si
// la clave no debe existir), valores que se escriben.
const COMMIT = `
local n, m, ttl = tonumber(ARGV[1]), tonumber(ARGV[2]), ARGV[3]
for i = 1, n do
  local current = redis.call('GET', KEYS[i])
  local expected = ARGV[3 + i]
  if expected == '' then
    if current then return 0 end
  elseif current ~= expected then
    return 0
  end
end
for i = 1, m do
  redis.call('SET', KEYS[n + i], ARGV[3 + n + i], 'EX', ttl)
end
for i = n + m + 1, #KEYS do
  redis.call('EXPIRE', KEYS[i], ttl)
end
return 1
`;

/** `redis` tiene que devolver los valores tal cual (`automaticDeserialization: false`). */
export function redisStore(redis: Redis): LiveStore {
  const script = redis.createScript<number>(COMMIT);
  return {
    get: (key) => redis.get<string>(key),
    async commit({ conditions, writes, renew = [], ttlSeconds }) {
      const entries = Object.entries(writes);
      const keys = [...conditions.map(({ key }) => key), ...entries.map(([key]) => key), ...renew];
      const args = [
        conditions.length,
        entries.length,
        ttlSeconds,
        ...conditions.map(({ expected }) => expected ?? ''),
        ...entries.map(([, value]) => value),
      ].map(String);
      return Number(await script.exec(keys, args)) === 1;
    },
  };
}
