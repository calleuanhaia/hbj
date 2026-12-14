import { resolveAssetUrl } from './assetUrl';
import { RetroCharacterId } from './retroCharacters';

export type MuseumPoseId =
  | 'grove_stance'
  | 'lowrider_seat'
  | 'sonic_stance'
  | 'speedstar_seat'
  | 'bind_tpose';
export type MuseumCameraPresetId = 'full' | 'portrait' | 'rear';

export interface MuseumExhibitDef {
  id: string;
  retroCharId?: RetroCharacterId;
  accessionCode: string;
  name: string;
  subtitle: string;
  originGame: string;
  platformLabel: string;
  vehicleNote: string;
  quote: string;
  curatorialBio: string;
  provenanceNote: string;
  accentColor: string;
  modelPath: string;
  targetHeight: number;
  poses: Array<{ id: MuseumPoseId; label: string }>;
}

export const MUSEUM_EXHIBITS: MuseumExhibitDef[] = [
  {
    id: 'cj_ps2',
    retroCharId: 'cj_ps2',
    accessionCode: 'ACC. 2026.01',
    name: 'Carl "CJ" Johnson',
    subtitle: 'Grand Theft Auto: San Andreas',
    originGame: 'Los Santos · Grove Street Families',
    platformLabel: 'PlayStation 2 DVD (2004)',
    vehicleNote: '1960s Emerald Convertible Lowrider (GROVE)',
    quote: '“Ah shit, here we go again.”',
    curatorialBio:
      'Preserved in full PlayStation 2 geometry—white ribbed tank top, faded blue denim jeans, and black-and-white sneakers. Originally discovered inside an ultra-rare PS2 disc hidden in the Hospital Annex, CJ now races on Mt. Differential in Arcade Mode aboard his emerald hydraulic convertible.',
    provenanceNote:
      'Skeletal rig with 58 articulated joints supporting dynamic standing, driving, and original bind poses.',
    accentColor: '#10b981',
    modelPath: resolveAssetUrl('models/carl_johnson_cj.glb'),
    targetHeight: 2.0,
    poses: [
      { id: 'grove_stance', label: 'Grove Stance' },
      { id: 'lowrider_seat', label: 'Driver Pose' },
      { id: 'bind_tpose', label: 'T-Pose' },
    ],
  },
  {
    id: 'sonic_md',
    retroCharId: 'sonic_md',
    accessionCode: 'ACC. 2026.02',
    name: 'Sonic the Hedgehog',
    subtitle: 'Sonic Unleashed · All-Stars Racing',
    originGame: 'Green Hill · Sega Mega Drive',
    platformLabel: 'Mega Drive Cartridge (1991)',
    vehicleNote: 'Speed Star Roadster (Sonic & SEGA All-Stars)',
    quote: '“Gotta go fast!”',
    curatorialBio:
      'Restored with cobalt quills, white buckled cuffs, and signature red power sneakers. Recovered from a Mega Drive cartridge in the Hospital Annex, Sonic hits Mt. Differential in his Speed Star roadster fueled by Chaos Emerald Turbos.',
    provenanceNote:
      'Full 360-degree skeletal rig with articulated quills, fingers, and cockpit driving IK kinematics.',
    accentColor: '#3b82f6',
    modelPath: resolveAssetUrl('models/xbox_360_-_sonic_unleashed_-_sonic_the_hedgehog.glb'),
    targetHeight: 1.75,
    poses: [
      { id: 'sonic_stance', label: 'Hero Stance' },
      { id: 'speedstar_seat', label: 'Driver Pose' },
      { id: 'bind_tpose', label: 'T-Pose' },
    ],
  },
];

export function getMuseumExhibitById(id: string): MuseumExhibitDef {
  return MUSEUM_EXHIBITS.find((e) => e.id === id) ?? MUSEUM_EXHIBITS[0];
}
