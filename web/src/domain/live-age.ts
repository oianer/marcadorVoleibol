// Cuánto hace que se actualizaron los datos que ve quien sigue un partido (`live-sharing`,
// «Antigüedad de los datos»).

/** «ahora» hasta 10 s; luego segundos, minutos o horas. Una hora de adelanto en el reloj no resta. */
export function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 10) return 'ahora';
  if (seconds < 60) return `hace ${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `hace ${hours} h`;
}
