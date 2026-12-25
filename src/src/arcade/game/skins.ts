import { RunnerSkin } from '../types/gameTypes';

export const RUNNER_SKINS: RunnerSkin[] = [
  {
    id: 'scout',
    name: 'Signova Scout',
    cost: 0,
    primaryColor: '#2563eb',
    secondaryColor: '#38bdf8',
    visorColor: '#fef08a',
    capeColor: '#ef4444',
    shoeColor: '#f8fafc',
  },
  {
    id: 'emerald',
    name: 'Forest Dash',
    cost: 60,
    primaryColor: '#059669',
    secondaryColor: '#34d399',
    visorColor: '#fde047',
    capeColor: '#f97316',
    shoeColor: '#ecfdf5',
  },
  {
    id: 'solar',
    name: 'Solar Gold',
    cost: 120,
    primaryColor: '#d97706',
    secondaryColor: '#fbbf24',
    visorColor: '#e0f2fe',
    capeColor: '#7c3aed',
    shoeColor: '#fef3c7',
  },
  {
    id: 'berry',
    name: 'Rainbow Pop',
    cost: 180,
    primaryColor: '#db2777',
    secondaryColor: '#f472b6',
    visorColor: '#a7f3d0',
    capeColor: '#06b6d4',
    shoeColor: '#fff1f2',
  },
  {
    id: 'cyber',
    name: 'Neon Striker',
    cost: 260,
    primaryColor: '#4f46e5',
    secondaryColor: '#22d3ee',
    visorColor: '#a3e635',
    capeColor: '#e879f9',
    shoeColor: '#22d3ee',
  },
];

export function getSkinById(id: string): RunnerSkin {
  return RUNNER_SKINS.find((s) => s.id === id) || RUNNER_SKINS[0];
}
