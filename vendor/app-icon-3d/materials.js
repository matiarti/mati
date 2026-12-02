/**
 * @license MIT — Daniel James Tronca / app-icon-3d (materials)
 */
import { Color, MeshPhysicalMaterial } from 'three';

const presets = {
  ceramic: { metalness: 0, roughness: 0.22, clearcoat: 0.55, transmission: 0, ior: 1.5 },
  aluminum: { metalness: 0.9, roughness: 0.28, clearcoat: 0.12, transmission: 0, ior: 1.45 },
  glass: { metalness: 0, roughness: 0.08, clearcoat: 1, transmission: 0.45, ior: 1.48 },
};

export function createAppIconMaterials(options = {}) {
  const preset = options.preset ?? 'ceramic';
  const values = presets[preset];
  const edgeColor = new Color(options.edgeColor ?? '#6e7585');
  const defaultEnv = options.envMapIntensity ?? 1.1;
  const faceEnv = options.faceEnvMapIntensity ?? defaultEnv;
  const edgeEnv = options.edgeEnvMapIntensity ?? defaultEnv;
  const face = new MeshPhysicalMaterial({
    ...values,
    envMapIntensity: faceEnv,
    ...(options.map ? { map: options.map } : {}),
    color: '#ffffff',
    ...options.overrides?.face,
  });
  const edge = new MeshPhysicalMaterial({
    ...values,
    envMapIntensity: edgeEnv,
    color: edgeColor,
    ...options.overrides?.edge,
  });
  return {
    face,
    edge,
    all: [face, edge],
    dispose() {
      face.dispose();
      edge.dispose();
    },
  };
}