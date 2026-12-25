import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Landmark } from '../types';
import { HAND_CONNECTIONS } from './featureExtractor';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftware = /swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoftware;
  } catch {
    return false;
  }
}

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  const renderTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  return {
    envMap: renderTarget.texture,
    dispose: () => {
      renderTarget.dispose();
    },
  };
}

/**
 * Assigns a clear anatomical color per hand finger group so landmarks & joints are immediately readable.
 */
export function getJointColorHex(index: number): number {
  if (index === 0) return 0xa855f7; // Wrist (purple)
  if (index >= 1 && index <= 4) return 0xf59e0b; // Thumb (amber)
  if (index >= 5 && index <= 8) return 0x06b6d4; // Index (cyan)
  if (index >= 9 && index <= 12) return 0x3b82f6; // Middle (blue)
  if (index >= 13 && index <= 16) return 0x8b5cf6; // Ring (violet)
  return 0x10b981; // Pinky (emerald)
}

export function getBoneColorHex(a: number, b: number): number {
  const maxIdx = Math.max(a, b);
  if (a === 0 && b === 17) return 0x64748b;
  if (a === 5 && b === 9) return 0x64748b;
  if (a === 9 && b === 13) return 0x64748b;
  if (a === 13 && b === 17) return 0x64748b;
  return getJointColorHex(maxIdx);
}

/**
 * Converts 21 MediaPipe normalized coordinates (x,y in [0,1], y-down) into centered, aspect-balanced
 * Three.js world space (y-up, right-handed, centered around palm centroid).
 */
export function mapLandmarksToWorld(
  landmarks: Landmark[],
  out: THREE.Vector3[],
  options?: { mirrorX?: boolean; scale?: number }
): void {
  const mirrorSign = options?.mirrorX ? -1 : 1;
  const targetScale = options?.scale ?? 3.6;

  // Compute palm center from wrist & MCPs for stable centered framing
  const palmIndices = [0, 1, 5, 9, 13, 17];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const idx of palmIndices) {
    cx += landmarks[idx].x;
    cy += landmarks[idx].y;
    cz += landmarks[idx].z;
  }
  cx /= palmIndices.length;
  cy /= palmIndices.length;
  cz /= palmIndices.length;

  // Compute reference palm span so hand stays consistently sized across camera distances
  const span = Math.hypot(
    landmarks[9].x - landmarks[0].x,
    landmarks[9].y - landmarks[0].y,
    landmarks[9].z - landmarks[0].z
  );
  const normFactor = span > 0.02 ? 0.28 / span : 1.0;

  for (let i = 0; i < 21; i++) {
    const pt = landmarks[i];
    const wx = (pt.x - cx) * mirrorSign * normFactor * targetScale;
    const wy = -(pt.y - cy) * normFactor * targetScale;
    const wz = -(pt.z - cz) * normFactor * targetScale;
    out[i].set(wx, wy, wz);
  }
}

export interface HandRigConfig {
  mode: 'avatar' | 'skeleton';
  opacity?: number;
}

/**
 * Reusable articulated Three.js hand rig supporting both skeleton overlay mode
 * and sculpted anatomical phalanx + palm chassis mode (3D Learning Avatar).
 * Zero allocations inside updateFromLandmarks().
 */
export class HandSkeletonRig {
  public readonly group = new THREE.Group();
  public readonly jointsGroup = new THREE.Group();
  public readonly bonesGroup = new THREE.Group();
  public readonly skinGroup = new THREE.Group();

  private jointMeshes: THREE.Mesh[] = [];
  private boneMeshes: THREE.Mesh[] = [];
  private palmMesh: THREE.Mesh | null = null;
  private wristMesh: THREE.Mesh | null = null;
  private palmGeo: THREE.BufferGeometry | null = null;

  private readonly worldPts: THREE.Vector3[] = Array.from({ length: 21 }, () => new THREE.Vector3());
  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _dir = new THREE.Vector3();
  private readonly _mid = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();
  private readonly _palmNormal = new THREE.Vector3();
  private readonly _palmV1 = new THREE.Vector3();
  private readonly _palmV2 = new THREE.Vector3();

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(config: HandRigConfig) {
    const opacity = config.opacity ?? 1.0;
    const transparent = opacity < 1.0;

    // Shared geometries
    const tipGeo = new THREE.SphereGeometry(config.mode === 'avatar' ? 0.078 : 0.068, 20, 16);
    const wristGeo = new THREE.SphereGeometry(config.mode === 'avatar' ? 0.11 : 0.088, 20, 16);
    const jointGeo = new THREE.SphereGeometry(config.mode === 'avatar' ? 0.088 : 0.056, 18, 14);
    const boneGeo = new THREE.CylinderGeometry(
      config.mode === 'avatar' ? 0.068 : 0.028,
      config.mode === 'avatar' ? 0.082 : 0.032,
      1.0,
      16
    );

    this.disposables.push(tipGeo, wristGeo, jointGeo, boneGeo);

    // Build 21 Joint Caps
    for (let i = 0; i < 21; i++) {
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      const isWrist = i === 0;
      const color = config.mode === 'avatar' ? 0xe2c7b5 : getJointColorHex(i);
      const mat = new THREE.MeshStandardMaterial({
        color: isTip && config.mode === 'avatar' ? 0xf1d9c9 : color,
        roughness: config.mode === 'avatar' ? 0.42 : 0.25,
        metalness: config.mode === 'avatar' ? 0.06 : 0.3,
        emissive: config.mode === 'avatar' ? 0x000000 : getJointColorHex(i),
        emissiveIntensity: config.mode === 'avatar' ? 0 : 0.18,
        transparent,
        opacity,
      });
      this.disposables.push(mat);

      const mesh = new THREE.Mesh(isWrist ? wristGeo : isTip ? tipGeo : jointGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.jointMeshes.push(mesh);
      this.jointsGroup.add(mesh);
    }

    // Build 20 Anatomical Bone / Phalanx Cylinders along HAND_CONNECTIONS
    for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
      const [a, b] = HAND_CONNECTIONS[i];
      const isPalmBridge =
        (a === 5 && b === 9) || (a === 9 && b === 13) || (a === 13 && b === 17) || (a === 0 && b === 17);
      const isAvatar = config.mode === 'avatar';

      const color = isAvatar
        ? isPalmBridge
          ? 0xd4b29e
          : 0xdfbda9
        : getBoneColorHex(a, b);

      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: isAvatar ? 0.46 : 0.3,
        metalness: isAvatar ? 0.05 : 0.22,
        transparent,
        opacity: isAvatar && isPalmBridge ? 0.92 * opacity : opacity,
      });
      this.disposables.push(mat);

      const mesh = new THREE.Mesh(boneGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.boneMeshes.push(mesh);
      this.bonesGroup.add(mesh);
    }

    // Avatar Sculpted Palm Plate & Wrist Cuff
    if (config.mode === 'avatar') {
      // Dynamic vertex-updated double-sided sculpted palm plate across landmarks [0, 1, 2, 5, 9, 13, 17]
      const palmVerts = new Float32Array(12 * 3); // 6 front + 6 back vertices (thickness)
      const palmIndices = [
        // Front face triangles (indices 0..5 correspond to [0, 1, 5, 9, 13, 17])
        0, 1, 2,
        0, 2, 3,
        0, 3, 4,
        0, 4, 5,
        // Back face triangles (indices 6..11)
        6, 8, 7,
        6, 9, 8,
        6, 10, 9,
        6, 11, 10,
        // Perimeter quads connecting front and back
        0, 6, 1, 1, 6, 7,
        1, 7, 2, 2, 7, 8,
        2, 8, 3, 3, 8, 9,
        3, 9, 4, 4, 9, 10,
        4, 10, 5, 5, 10, 11,
        5, 11, 0, 0, 11, 6,
      ];
      this.palmGeo = new THREE.BufferGeometry();
      this.palmGeo.setAttribute('position', new THREE.BufferAttribute(palmVerts, 3));
      this.palmGeo.setIndex(palmIndices);
      this.palmGeo.computeVertexNormals();

      const palmMat = new THREE.MeshStandardMaterial({
        color: 0xd9b8a4,
        roughness: 0.48,
        metalness: 0.05,
        flatShading: false,
      });
      this.disposables.push(this.palmGeo, palmMat);
      this.palmMesh = new THREE.Mesh(this.palmGeo, palmMat);
      this.palmMesh.castShadow = true;
      this.palmMesh.receiveShadow = true;
      this.skinGroup.add(this.palmMesh);

      const cuffGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.24, 20);
      const cuffMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.4,
        metalness: 0.35,
      });
      this.disposables.push(cuffGeo, cuffMat);
      this.wristMesh = new THREE.Mesh(cuffGeo, cuffMat);
      this.wristMesh.castShadow = true;
      this.skinGroup.add(this.wristMesh);
    }

    this.group.add(this.skinGroup);
    this.group.add(this.bonesGroup);
    this.group.add(this.jointsGroup);
  }

  public updateFromLandmarks(
    landmarks: Landmark[] | null,
    options?: {
      mirrorX?: boolean;
      scale?: number;
      showJoints?: boolean;
      showBones?: boolean;
      showSkin?: boolean;
      colorByFinger?: boolean;
    }
  ): boolean {
    if (!landmarks || landmarks.length !== 21) {
      this.group.visible = false;
      return false;
    }

    this.group.visible = true;
    mapLandmarksToWorld(landmarks, this.worldPts, options);

    this.jointsGroup.visible = options?.showJoints !== false;
    this.bonesGroup.visible = options?.showBones !== false;
    this.skinGroup.visible = options?.showSkin !== false;

    for (let i = 0; i < 21; i++) {
      const m = this.jointMeshes[i];
      m.position.copy(this.worldPts[i]);
      if (options?.colorByFinger !== undefined) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.color.setHex(options.colorByFinger ? getJointColorHex(i) : 0xe2c7b5);
      }
    }

    for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
      const [a, b] = HAND_CONNECTIONS[i];
      const pA = this.worldPts[a];
      const pB = this.worldPts[b];
      const mesh = this.boneMeshes[i];

      this._dir.subVectors(pB, pA);
      const len = this._dir.length();
      if (len < 1e-4) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      this._mid.addVectors(pA, pB).multiplyScalar(0.5);
      mesh.position.copy(this._mid);

      this._dir.normalize();
      this._quat.setFromUnitVectors(this._up, this._dir);
      mesh.quaternion.copy(this._quat);

      // Taper thickness down from metacarpal -> proximal -> middle -> distal
      const isMetacarpal = a === 0 || (a === 5 && b === 9) || (a === 9 && b === 13) || (a === 13 && b === 17);
      const isDistal = b === 4 || b === 8 || b === 12 || b === 16 || b === 20;
      const radialScale = isMetacarpal ? 1.15 : isDistal ? 0.78 : 0.95;
      mesh.scale.set(radialScale, len, radialScale);

      if (options?.colorByFinger !== undefined) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(options.colorByFinger ? getBoneColorHex(a, b) : 0xdfbda9);
      }
    }

    // Update sculpted palm thickness plate & wrist cuff
    if (this.palmGeo && this.palmMesh) {
      const palmOrder = [0, 1, 5, 9, 13, 17];
      this._palmV1.subVectors(this.worldPts[5], this.worldPts[0]);
      this._palmV2.subVectors(this.worldPts[17], this.worldPts[0]);
      this._palmNormal.crossVectors(this._palmV1, this._palmV2).normalize();
      if (this._palmNormal.lengthSq() < 0.01) {
        this._palmNormal.set(0, 0, 1);
      }
      const halfThick = 0.075;
      const posAttr = this.palmGeo.getAttribute('position') as THREE.BufferAttribute;

      for (let i = 0; i < 6; i++) {
        const p = this.worldPts[palmOrder[i]];
        posAttr.setXYZ(
          i,
          p.x + this._palmNormal.x * halfThick,
          p.y + this._palmNormal.y * halfThick,
          p.z + this._palmNormal.z * halfThick
        );
        posAttr.setXYZ(
          i + 6,
          p.x - this._palmNormal.x * halfThick,
          p.y - this._palmNormal.y * halfThick,
          p.z - this._palmNormal.z * halfThick
        );
      }
      posAttr.needsUpdate = true;
      this.palmGeo.computeVertexNormals();
    }

    if (this.wristMesh) {
      this._dir.subVectors(this.worldPts[9], this.worldPts[0]);
      if (this._dir.lengthSq() > 1e-5) {
        this._dir.normalize();
        this.wristMesh.position.copy(this.worldPts[0]).addScaledVector(this._dir, -0.14);
        this._quat.setFromUnitVectors(this._up, this._dir);
        this.wristMesh.quaternion.copy(this._quat);
      }
    }

    return true;
  }

  public getWorldPoint(index: number, target: THREE.Vector3): THREE.Vector3 {
    return target.copy(this.worldPts[index] || this.worldPts[0]);
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
