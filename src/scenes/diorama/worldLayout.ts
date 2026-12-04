import type { NodeId, PlatformId } from '../architectureGraph';
import type { CameraFocusTarget } from '../../engine/useSimulationStore';

export type Vec3 = [number, number, number];

export const NODE_WORLD_POS: Record<NodeId, Vec3> = {
  // CLIENTS (West)
  'client-desktop': [-9.6, 0.25, 0.8],
  'client-mobile': [-7.6, 0.25, 4.0],

  // EDGE (North-West Fortified Gate)
  'edge-lb': [-5.8, 0.25, -4.1],
  'edge-tls': [-3.7, 0.25, -5.0],
  'edge-cache': [-1.5, 0.25, -5.6],
  'edge-gateway': [-1.5, 0.25, -3.4],

  // NODE.JS BACKEND (Central Factory Hall)
  'api-express': [-0.7, 0.25, -1.0],
  'mod-search': [2.0, 0.25, -1.8],
  'mod-appointment': [1.5, 0.25, 0.8],
  'mod-payment': [-0.5, 0.25, 2.3],
  'mod-notification': [3.0, 0.25, 2.1],

  // DATA (East Vault)
  'db-primary': [7.8, 0.25, -1.3],
  'db-backups': [10.1, 0.25, -3.1],

  // EXTERNAL (South-East)
  'ext-comms': [6.0, 0.25, 5.0],
  'ext-payment': [8.0, 0.25, 4.4],
  'ext-video': [9.8, 0.25, 5.3],

  // PLATFORM-WIDE
  'plat-monitoring': [1.8, 0.25, 6.1],
  'plat-security': [0.0, 0.02, -0.4],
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
    center: [-8.6, 0.12, 2.4],
    size: [4.8, 0.24, 5.6],
  },
  {
    id: 'edge',
    label: 'EDGE',
    center: [-3.1, 0.12, -4.5],
    size: [7.0, 0.24, 4.2],
  },
  {
    id: 'backend',
    label: 'NODE.JS BACKEND',
    center: [1.2, 0.12, 0.5],
    size: [6.8, 0.24, 5.8],
  },
  {
    id: 'data',
    label: 'DATA VAULT',
    center: [8.6, 0.12, -1.8],
    size: [5.2, 0.24, 5.4],
  },
  {
    id: 'external',
    label: 'EXTERNAL',
    center: [7.9, 0.12, 4.9],
    size: [5.8, 0.24, 3.6],
  },
  {
    id: 'platform',
    label: 'PLATFORM-WIDE',
    center: [1.8, 0.12, 6.1],
    size: [3.8, 0.2, 2.4],
  },
];

export interface CameraPreset {
  position: Vec3;
  target: Vec3;
}

// Pulled back for lower FOV (36) so all districts fit with clean margins
export const CAMERA_PRESETS: Record<CameraFocusTarget, CameraPreset> = {
  overview: { position: [0.4, 17.5, 25.5], target: [0.2, 0.4, 0.2] },
  clients: { position: [-14.2, 8.8, 12.8], target: [-8.2, 0.8, 2.2] },
  edge: { position: [-5.8, 8.6, 5.8], target: [-3.1, 0.8, -4.5] },
  backend: { position: [1.4, 9.8, 11.8], target: [1.2, 0.8, 0.5] },
  data: { position: [13.8, 8.8, 8.4], target: [8.5, 0.9, -1.6] },
  external: { position: [12.4, 7.8, 14.2], target: [7.8, 0.8, 4.9] },
  platform: { position: [3.2, 11.2, 18.8], target: [0.8, 0.9, 1.5] },
};
