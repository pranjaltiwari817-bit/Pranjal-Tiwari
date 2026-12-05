import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RealisticHumanCharacter } from '../game/character';
import { PlayerAppearance } from '../game/types';

interface CharacterPreview3DProps {
  appearance: PlayerAppearance;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  appearance,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const charRef = useRef<RealisticHumanCharacter | null>(null);
  const yawRef = useRef(0.25);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(el.clientWidth || 260, el.clientHeight || 340);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      (el.clientWidth || 260) / (el.clientHeight || 340),
      0.1,
      50
    );
    camera.position.set(0, 1.05, 3.3);
    camera.lookAt(0, 0.96, 0);

    const key = new THREE.DirectionalLight(0xfff3de, 1.8);
    key.position.set(2.5, 4, 3.5);
    scene.add(key);

    const fill = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xf59e0b, 0.9);
    rim.position.set(-2.5, 2.5, -2.5);
    scene.add(rim);

    // Pedestal disk
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.08, 28),
      new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.4,
        metalness: 0.6,
      })
    );
    ped.position.y = -0.04;
    scene.add(ped);

    const char = new RealisticHumanCharacter(appearance, false);
    scene.add(char.root);
    charRef.current = char;

    let raf = 0;
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      char.root.rotation.y = yawRef.current;
      char.updateAnimation(dt, {
        speed: 0,
        isSprinting: false,
        isCrouching: false,
        isAirborne: false,
        isRidingMoto: false,
        steerAngle: 0,
        strafeRatio: 0,
        forwardRatio: 0,
      });
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      char.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    charRef.current?.applyAppearance(appearance);
  }, [appearance]);

  const dragRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  return (
    <div
      ref={mountRef}
      onPointerDown={(e) => {
        dragRef.current = { active: true, lastX: e.clientX };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        yawRef.current += (e.clientX - dragRef.current.lastX) * 0.015;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
      className="relative h-72 w-full cursor-grab rounded-xl border border-white/10 bg-[#0A0F18] active:cursor-grabbing sm:h-80"
    >
      <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-slate-400">
        Drag to rotate 360°
      </div>
    </div>
  );
};
