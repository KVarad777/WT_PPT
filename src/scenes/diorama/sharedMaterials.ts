import * as THREE from 'three';

export const clayInk = new THREE.MeshStandardMaterial({
  color: '#0A0A0A',
  roughness: 0.92,
  metalness: 0.06,
  flatShading: true,
});

export const clayCharcoal = new THREE.MeshStandardMaterial({
  color: '#16130F',
  roughness: 0.88,
  metalness: 0.08,
  flatShading: true,
});

export const claySlabTop = new THREE.MeshStandardMaterial({
  color: '#1D1914',
  roughness: 0.85,
  metalness: 0.08,
  flatShading: true,
});

export const clayBone = new THREE.MeshStandardMaterial({
  color: '#EDE7DB',
  roughness: 0.82,
  metalness: 0.05,
  flatShading: true,
});

export const clayMuted = new THREE.MeshStandardMaterial({
  color: '#6E685F',
  roughness: 0.85,
  metalness: 0.08,
  flatShading: true,
});

export const clayYellow = new THREE.MeshStandardMaterial({
  color: '#F5C542',
  emissive: '#F5C542',
  emissiveIntensity: 0.25,
  roughness: 0.65,
  metalness: 0.15,
  flatShading: true,
});

export const clayMint = new THREE.MeshStandardMaterial({
  color: '#6EE7B7',
  emissive: '#6EE7B7',
  emissiveIntensity: 0.28,
  roughness: 0.6,
  metalness: 0.12,
  flatShading: true,
});

export const clayCoral = new THREE.MeshStandardMaterial({
  color: '#FF6B4A',
  emissive: '#FF6B4A',
  emissiveIntensity: 0.3,
  roughness: 0.6,
  metalness: 0.12,
  flatShading: true,
});

export const ghostBackupMat = new THREE.MeshStandardMaterial({
  color: '#EDE7DB',
  transparent: true,
  opacity: 0.24,
  roughness: 0.8,
  metalness: 0.05,
  flatShading: true,
});

export const edgeLineYellow = new THREE.LineBasicMaterial({
  color: '#F5C542',
  transparent: true,
  opacity: 0.48,
});

export const domeWireMat = new THREE.MeshBasicMaterial({
  color: '#F5C542',
  wireframe: true,
  transparent: true,
  opacity: 0.12,
});
