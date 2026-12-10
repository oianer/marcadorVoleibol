// Datos de la presentación para las pruebas y para los paquetes de `fixtures/`.
import { createProject } from './create-project';
import type { Project, TeamLogo } from './project';

const NAMES = [
  'Ane Etxeberria', 'Maite Zubizarreta Goikoetxea', 'Irati', 'Nerea Ibarra', 'Leire Mendizabal',
  'June', 'Uxue Arrieta', 'Amaia Lasa', 'Oihane Sarasola', 'Garazi Urkiola', 'Itziar', 'Nahia Olano',
  'Haizea Altuna', '',
]; // prettier-ignore

/** Con todos los datos de la portada, jugadoras y las dos pantallas, cortas. */
export function withPresentation(project: Project): Project {
  return {
    ...project,
    match: {
      ...project.match,
      name: 'Con presentación',
      time: '18:30',
      venue: 'Polideportivo «Anoeta»',
      note: 'Jornada 12 · Retransmisión en directo',
    },
    teams: {
      A: {
        ...project.teams.A,
        // Las 14 que admite, en desorden, con dos líberos y una sin nombre.
        players: NAMES.map((name, index) => ({
          number: (index * 7) % 23,
          name,
          libero: index === 3 || index === 9,
          captain: false,
        })),
      },
      B: {
        ...project.teams.B,
        players: [
          { number: 1, name: 'Sara', libero: false, captain: false },
          { number: 12, name: 'Lucía <Pérez> & Co.', libero: true, captain: false },
          { number: 0, name: 'Elena', libero: false, captain: false },
        ],
      },
    },
    presentation: {
      cover: { enabled: true, durationMs: 3000 },
      lineup: { enabled: true, durationMs: 4000 },
    },
  };
}

const logo: TeamLogo = { png: new Uint8Array([1, 2, 3]), width: 10, height: 20 };

/** Como el de `fixtures/presentation.zip`, con escudos de mentira. */
export function presentationSample(): Project {
  const base = createProject({
    name: 'x',
    date: '2026-12-07',
    competition: 'Liga «Ñandú» & Cía.',
    category: 'Sénior',
  });
  const { A, B } = base.teams;
  return withPresentation({
    ...base,
    teams: { A: { ...A, name: 'CV Ñuñoa', logo }, B: { ...B, name: 'Los <Tigres>', logo } },
  });
}
