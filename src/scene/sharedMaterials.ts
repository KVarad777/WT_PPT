import * as THREE from 'three';

export const clayInk = new THREE.MeshStandardMaterial({
  color: '#0A0A0A',
  roughness: 0.92,
  metalness: 0.05,
  flatShading: true,
});

export const clayCharcoal = new THREE.MeshStandardMaterial({
  color: '#16130F',
  roughness: 0.88,
  metalness: 0.06,
  flatShading: true,
});

export const claySlabTop = new THREE.MeshStandardMaterial({
  color: '#1B1813',
  roughness: 0.86,
  metalness: 0.06,
  flatShading: true,
});

export const clayBone = new THREE.MeshStandardMaterial({
  color: '#EDE7DB',
  roughness: 0.84,
  metalness: 0.04,
  flatShading: true,
});

export const clayMuted = new THREE.MeshStandardMaterial({
  color: '#6E685F',
  roughness: 0.86,
  metalness: 0.06,
  flatShading: true,
});

// Reserved strictly for active packet / focused slot highlight
export const clayYellow = new THREE.MeshStandardMaterial({
  color: '#F5C542',
  emissive: '#F5C542',
  emissiveIntensity: 0.45,
  roughness: 0.55,
  metalness: 0.12,
  flatShading: true,
});

export const clayMint = new THREE.MeshStandardMaterial({
  color: '#6EE7B7',
  emissive: '#6EE7B7',
  emissiveIntensity: 0.25,
  roughness: 0.62,
  metalness: 0.1,
  flatShading: true,
});

export const clayCoral = new THREE.MeshStandardMaterial({
  color: '#FF6B4A',
  emissive: '#FF6B4A',
  emissiveIntensity: 0.28,
  roughness: 0.62,
  metalness: 0.1,
  flatShading: true,
});

export const ghostBackupMat = new THREE.MeshStandardMaterial({
  color: '#EDE7DB',
  transparent: true,
  opacity: 0.24,
  roughness: 0.84,
  metalness: 0.04,
  flatShading: true,
  depthWrite: false,
});

export const edgeLineBone = new THREE.LineBasicMaterial({
  color: '#EDE7DB',
  transparent: true,
  opacity: 0.16,
});
