import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Landmark } from '../types';
import {
  createStudioEnvironment,
  detectSoftwareWebGL,
  HandSkeletonRig,
} from '../services/threeHandScene';

export type AvatarViewAngle = 'front' | 'angle45' | 'side' | 'top';

interface ThreeArticulatedHandProps {
  landmarks: Landmark[] | null;
  showLandmarks: boolean;
  showBones: boolean;
  showSculptedHand: boolean;
  mirrorX?: boolean;
  viewAngle?: AvatarViewAngle;
  resetSignal?: number;
  autoOrbit?: boolean;
  className?: string;
}

const AVATAR_CAMERA_POS: Record<AvatarViewAngle, [number, number, number]> = {
  front: [0, 0.15, 3.7],
  angle45: [2.2, 1.1, 3.0],
  side: [3.6, 0.2, 0.25],
  top: [0, 3.8, 0.35],
};

export const ThreeArticulatedHand: React.FC<ThreeArticulatedHandProps> = ({
  landmarks,
  showLandmarks,
  showBones,
  showSculptedHand,
  mirrorX = false,
  viewAngle = 'front',
  resetSignal = 0,
  autoOrbit = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoOrbitRef = useRef(autoOrbit);
  autoOrbitRef.current = autoOrbit;

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    avatarRig: HandSkeletonRig;
    overlayRig: HandSkeletonRig;
    dispose: () => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftware = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: isSoftware ? 'default' : 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e1c);
    scene.fog = new THREE.Fog(0x090e1c, 7, 15);

    const studioEnv = createStudioEnvironment(renderer);
    scene.environment = studioEnv.envMap;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(...AVATAR_CAMERA_POS[viewAngle]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.7;
    controls.maxDistance = 7.5;
    controls.autoRotateSpeed = 1.6;
    controls.target.set(0, 0, 0);

    // 3-point warm key + cool rim lighting for sculpted anatomical surfaces
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.85);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(2.5, 4.2, 4.0);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-3.5, 1.5, -3.0);
    const bounceLight = new THREE.DirectionalLight(0xa855f7, 0.35);
    bounceLight.position.set(0, -3.0, 2.0);
    scene.add(hemi, keyLight, rimLight, bounceLight);

    // Grounded turntable ring + subtle floor grid
    const ringGeo = new THREE.RingGeometry(1.35, 1.42, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    const turntableRing = new THREE.Mesh(ringGeo, ringMat);
    turntableRing.position.y = -1.35;
    scene.add(turntableRing);

    const grid = new THREE.GridHelper(5.5, 14, 0x1e3a5f, 0x131d36);
    grid.position.y = -1.36;
    scene.add(grid);

    const avatarRig = new HandSkeletonRig({ mode: 'avatar', opacity: 1.0 });
    const overlayRig = new HandSkeletonRig({ mode: 'skeleton', opacity: 0.92 });
    // Slight scale offset on skeleton overlay so landmarks/bones stay crisp over sculpted phalanges
    overlayRig.group.scale.setScalar(1.015);
    scene.add(avatarRig.group, overlayRig.group);

    let rafId = 0;
    let alive = true;
    const animate = () => {
      if (!alive) return;
      rafId = requestAnimationFrame(animate);
      controls.autoRotate = autoOrbitRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(200, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    const dispose = () => {
      alive = false;
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.dispose();
      avatarRig.dispose();
      overlayRig.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      grid.dispose();
      studioEnv.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      avatarRig,
      overlayRig,
      dispose,
    };

    return () => {
      dispose();
      sceneRefs.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    refs.avatarRig.group.visible = showSculptedHand && Boolean(landmarks);
    if (showSculptedHand && landmarks) {
      refs.avatarRig.updateFromLandmarks(landmarks, {
        mirrorX,
        showJoints: true,
        showBones: true,
        showSkin: true,
        colorByFinger: false,
      });
    }

    const showOverlay = (showLandmarks || showBones) && Boolean(landmarks);
    refs.overlayRig.group.visible = showOverlay;
    if (showOverlay && landmarks) {
      refs.overlayRig.updateFromLandmarks(landmarks, {
        mirrorX,
        showJoints: showLandmarks,
        showBones: showBones,
        showSkin: false,
        colorByFinger: true,
      });
    }
  }, [landmarks, showLandmarks, showBones, showSculptedHand, mirrorX]);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const [x, y, z] = AVATAR_CAMERA_POS[viewAngle];
    refs.camera.position.set(x, y, z);
    refs.controls.target.set(0, 0, 0);
    refs.controls.update();
  }, [viewAngle, resetSignal]);

  return (
    <div className={`relative w-full h-full bg-[#090E1C] rounded-2xl overflow-hidden border border-slate-800 ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-[#0F172A]/95 border border-slate-700 text-[11px] font-mono text-cyan-400">
          3D Articulated ASL Hand
        </span>
        {landmarks ? (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-700 text-[11px] font-mono text-emerald-300">
            Pose Grounded (21 3D Landmarks)
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-amber-950/90 border border-amber-700 text-[11px] font-mono text-amber-300">
            Extracting Verified 3D Pose...
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#0F172A]/95 border border-slate-800 text-[10px] text-slate-400 font-mono">
        Drag to orbit · Scroll to zoom · Right-drag to pan
      </div>
    </div>
  );
};
