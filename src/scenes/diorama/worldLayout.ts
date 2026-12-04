import type { NodeId, PlatformId } from '../architectureGraph';
import type { CameraFocusTarget } from '../../engine/useSimulationStore';

export type Vec3 = [number, number, number];

export const NODE_WORLD_POS: Record<NodeId, Vec3> = {
  // CLIENTS (West)
  'client-desktop': [-10.2, 0.25, 0.8],
  'client-mobile': [-8.0, 0.25, 4.2],

  // EDGE (North-West Fortified Gate)
  'edge-lb': [-6.2, 0.25, -4.4],
  'edge-tls': [-4.0, 0.25, -5.5],
  'edge-cache': [-1.6, 0.25, -6.2],
  'edge-gateway': [-1.6, 0.25, -3.7],

  // NODE.JS BACKEND (Central Factory Hall)
  'api-express': [-0.8, 0.25, -1.1],
  'mod-search': [2.2, 0.25, -2.0],
  'mod-appointment': [1.6, 0.25, 0.9],
  'mod-payment': [-0.5, 0.25, 2.5],
  'mod-notification': [3.3, 0.25, 2.3],

  // DATA (East Vault)
  'db-primary': [8.4, 0.25, -1.4],
  'db-backups': [11.0, 0.25, -3.5],

  // EXTERNAL (South-East)
  'ext-comms': [6.4, 0.25, 5.4],
  'ext-payment': [8.6, 0.25, 4.7],
  'ext-video': [10.6, 0.25, 5.8],

  // PLATFORM-WIDE
  'plat-monitoring': [2.0, 0.25, 6.8],
  'plat-security': [0.2, 1.4, -0.5],
};

export interface DistrictSlabDef {
  id: PlatformId;
  label: string;
  center: Vec3;
  size: [number, number, number];
}

export const DISTRICT_SLABS: DistrictSlabDef[] = [
  {
    id: 'clients',
    label: 'CLIENTS',
    center: [-9.1, 0.12, 2.5],
    size: [5.2, 0.24, 6.2],
  },
  {
    id: 'edge',
    label: 'EDGE',
    center: [-3.3, 0.12, -5.0],
    size: [7.6, 0.24, 4.6],
  },
  {
    id: 'backend',
    label: 'NODE.JS BACKEND',
    center: [1.3, 0.12, 0.6],
    size: [7.2, 0.24, 6.2],
  },
  {
    id: 'data',
    label: 'DATA VAULT',
    center: [9.3, 0.12, -2.0],
    size: [5.6, 0.24, 5.8],
  },
  {
    id: 'external',
    label: 'EXTERNAL',
    center: [8.5, 0.12, 5.3],
    size: [6.4, 0.24, 3.8],
  },
  {
    id: 'platform',
    label: 'PLATFORM-WIDE',
    center: [2.0, 0.12, 6.8],
    size: [4.2, 0.2, 2.6],
  },
];

export interface CameraPreset {
  position: Vec3;
  target: Vec3;
}

export const CAMERA_PRESETS: Record<CameraFocusTarget, CameraPreset> = {
  overview: { position: [0.5, 13.5, 19.5], target: [0.2, 0.5, 0.2] },
  clients: { position: [-14.0, 6.8, 10.5], target: [-8.8, 0.9, 2.4] },
  edge: { position: [-6.0, 6.5, 3.2], target: [-3.4, 1.0, -5.0] },
  backend: { position: [1.4, 7.6, 8.8], target: [1.3, 0.9, 0.5] },
  data: { position: [13.5, 7.0, 6.2], target: [9.0, 1.1, -1.8] },
  external: { position: [12.0, 6.0, 12.2], target: [8.4, 0.9, 5.2] },
  platform: { position: [4.5, 8.5, 14.8], target: [1.5, 1.2, 2.5] },
};
