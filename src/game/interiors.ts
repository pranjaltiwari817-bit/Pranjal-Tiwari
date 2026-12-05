import * as THREE from 'three';
import {
  BuildingCollider,
  InteriorDoorDef,
  PropertyDecoration,
} from './types';

export const INTERIOR_ORIGIN_Y = -180;

export interface ActiveInteriorInfo {
  door: InteriorDoorDef;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  exitX: number;
  exitZ: number;
  station: {
    kind: 'heal' | 'bail' | 'decor' | 'showroom' | 'clothing' | 'garage' | 'restaurant';
    label: string;
    x: number;
    z: number;
  } | null;
  colliders: BuildingCollider[];
}

export class InteriorManager {
  private readonly root = new THREE.Group();
  private readonly interiorGroup = new THREE.Group();
  private activeInfo: ActiveInteriorInfo | null = null;
  private pointLight: THREE.PointLight | null = null;

  constructor(scene: THREE.Scene) {
    this.root.position.set(0, INTERIOR_ORIGIN_Y, 0);
    this.root.add(this.interiorGroup);
    scene.add(this.root);
  }

  public isInside(): boolean {
    return this.activeInfo !== null;
  }

  public getActiveInfo(): ActiveInteriorInfo | null {
    return this.activeInfo;
  }

  public enter(
    door: InteriorDoorDef,
    decoration?: PropertyDecoration
  ): ActiveInteriorInfo {
    this.clear();

    const kind = door.kind;
    const isLarge =
      kind === 'mansion' ||
      kind === 'hospital' ||
      kind === 'police_station' ||
      kind === 'fire_station' ||
      kind === 'showroom';
    const roomW = isLarge ? 26 : 18;
    const roomD = isLarge ? 24 : 16;
    const wallH = kind === 'mansion' ? 5.2 : 4.2;

    const decor: PropertyDecoration = decoration || {
      wallColor:
        kind === 'hospital'
          ? '#F1F5F9'
          : kind === 'police_station'
            ? '#CBD5E1'
            : kind === 'fire_station'
              ? '#FEE2E2'
              : '#E7E0D3',
      furnitureStyle: 'modern',
      lightPreset: 'bright',
    };

    // Ambient interior lighting (no castShadow for 4GB RAM 60fps safety)
    const lightColor =
      decor.lightPreset === 'warm'
        ? 0xffd7a3
        : decor.lightPreset === 'chill'
          ? 0xa5f3fc
          : 0xffffff;
    const lightInt = decor.lightPreset === 'chill' ? 1.55 : 2.1;
    this.pointLight = new THREE.PointLight(lightColor, lightInt, 48, 1.2);
    this.pointLight.position.set(0, wallH - 0.5, 0);
    this.interiorGroup.add(this.pointLight);

    const floorColor =
      kind === 'hospital'
        ? '#E2E8F0'
        : kind === 'police_station'
          ? '#475569'
          : kind === 'fire_station'
            ? '#334155'
            : decor.furnitureStyle === 'royal_awadhi'
              ? '#78350F'
              : '#94A3B8';

    const wallMat = new THREE.MeshStandardMaterial({
      color: decor.wallColor,
      roughness: 0.78,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: 0.55,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.85,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color:
        decor.furnitureStyle === 'royal_awadhi'
          ? '#7C2D12'
          : decor.furnitureStyle === 'minimal'
            ? '#CBD5E1'
            : '#475569',
      roughness: 0.65,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color:
        kind === 'hospital'
          ? '#EF4444'
          : kind === 'police_station'
            ? '#2563EB'
            : kind === 'fire_station'
              ? '#DC2626'
              : decor.furnitureStyle === 'royal_awadhi'
                ? '#D97706'
                : '#0EA5E9',
      roughness: 0.45,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.25,
      metalness: 0.85,
    });

    const addBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.interiorGroup.add(m);
      return m;
    };

    // Floor & Ceiling
    addBox(roomW, 0.3, roomD, floorMat, 0, -0.15, 0);
    addBox(roomW, 0.25, roomD, ceilMat, 0, wallH + 0.1, 0);

    // Perimeter Walls + Colliders
    const halfW = roomW * 0.5;
    const halfD = roomD * 0.5;
    addBox(roomW, wallH, 0.5, wallMat, 0, wallH * 0.5, -halfD);
    addBox(roomW, wallH, 0.5, wallMat, 0, wallH * 0.5, halfD);
    addBox(0.5, wallH, roomD, wallMat, -halfW, wallH * 0.5, 0);
    addBox(0.5, wallH, roomD, wallMat, halfW, wallH * 0.5, 0);

    const colliders: BuildingCollider[] = [
      { minX: -halfW - 2, maxX: halfW + 2, minZ: -halfD - 2, maxZ: -halfD + 0.4, maxY: wallH },
      { minX: -halfW - 2, maxX: halfW + 2, minZ: halfD - 0.4, maxZ: halfD + 2, maxY: wallH },
      { minX: -halfW - 2, maxX: -halfW + 0.4, minZ: -halfD - 2, maxZ: halfD + 2, maxY: wallH },
      { minX: halfW - 0.4, maxX: halfW + 2, minZ: -halfD - 2, maxZ: halfD + 2, maxY: wallH },
    ];

    const addFurnitureCollider = (cx: number, cz: number, fw: number, fd: number, fh = 2) => {
      colliders.push({
        minX: cx - fw * 0.5,
        maxX: cx + fw * 0.5,
        minZ: cz - fd * 0.5,
        maxZ: cz + fd * 0.5,
        maxY: fh,
      });
    };

    const addNpc = (nx: number, nz: number, shirtHex: string, hatHex?: string) => {
      const g = new THREE.Group();
      g.position.set(nx, 0, nz);
      const skin = new THREE.MeshStandardMaterial({ color: '#C88D67', roughness: 0.65 });
      const shirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.75 });
      const pants = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });

      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.78, 0.18), pants);
      legs.position.y = 0.39;
      g.add(legs);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), shirt);
      torso.position.y = 1.08;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skin);
      head.position.y = 1.54;
      g.add(head);
      if (hatHex) {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10),
          new THREE.MeshStandardMaterial({ color: hatHex })
        );
        cap.position.y = 1.66;
        g.add(cap);
      }
      this.interiorGroup.add(g);
    };

    // Glowing Exit Door Frame on South wall (z = halfD - 0.3)
    const exitX = 0;
    const exitZ = halfD - 1.5;
    addBox(2.4, 2.8, 0.35, accentMat, 0, 1.4, halfD - 0.28);
    const exitPad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.25, 20),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide })
    );
    exitPad.rotation.x = -Math.PI / 2;
    exitPad.position.set(exitX, 0.03, exitZ);
    this.interiorGroup.add(exitPad);

    let station: ActiveInteriorInfo['station'] = null;

    if (kind === 'hospital') {
      // Reception desk + Medical Cross + 3 ER Beds + Doctor & Nurse
      addBox(5.5, 1.1, 1.4, woodMat, -5, 0.55, -2);
      addFurnitureCollider(-5, -2, 5.5, 1.4);
      addNpc(-5, -3.4, '#F8FAFC'); // Reception Nurse

      for (let b = -1; b <= 1; b++) {
        const bx = 4.5 + b * 3.2;
        addBox(1.8, 0.65, 3.0, metalMat, bx, 0.32, -6);
        addBox(1.6, 0.25, 2.8, new THREE.MeshStandardMaterial({ color: '#FFFFFF' }), bx, 0.72, -6);
        addBox(1.2, 0.2, 0.6, accentMat, bx, 0.9, -7.0);
        addFurnitureCollider(bx, -6, 1.8, 3.0);
      }
      // Medical Cross emblem on back wall
      addBox(0.5, 2.2, 0.2, accentMat, 0, 2.6, -halfD + 0.35);
      addBox(2.2, 0.5, 0.2, accentMat, 0, 2.6, -halfD + 0.35);
      addNpc(4.5, -2.5, '#F8FAFC'); // Doctor

      const healPad = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.35, 20),
        new THREE.MeshBasicMaterial({ color: '#10B981', side: THREE.DoubleSide })
      );
      healPad.rotation.x = -Math.PI / 2;
      healPad.position.set(0, 0.03, -2);
      this.interiorGroup.add(healPad);
      station = { kind: 'heal', label: 'Hospital Treatment (Heal 100%)', x: 0, z: -2 };
    } else if (kind === 'police_station') {
      // Command Desk + Dispatch Computers + Holding Cell with steel bars
      addBox(6.4, 1.15, 1.5, woodMat, -4, 0.58, -2);
      addFurnitureCollider(-4, -2, 6.4, 1.5);
      addNpc(-4, -3.5, '#1E3A8A', '#1E3A8A');
      addNpc(1.5, 2.0, '#1E3A8A', '#1E3A8A');

      // Holding Cell corner
      addBox(6.5, wallH, 0.25, wallMat, 6.5, wallH * 0.5, -3);
      for (let bar = 0; bar < 7; bar++) {
        addBox(0.12, wallH, 0.12, metalMat, 3.8 + bar * 0.85, wallH * 0.5, -3);
      }
      addFurnitureCollider(6.5, -3, 6.5, 0.6);

      const bailPad = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.35, 20),
        new THREE.MeshBasicMaterial({ color: '#3B82F6', side: THREE.DoubleSide })
      );
      bailPad.rotation.x = -Math.PI / 2;
      bailPad.position.set(-4, 0.03, 0.5);
      this.interiorGroup.add(bailPad);
      station = { kind: 'bail', label: 'Kotwali Bail Desk (Clear Wanted)', x: -4, z: 0.5 };
    } else if (kind === 'fire_station') {
      // Gear Lockers + Dispatch Table + Firefighter NPCs
      for (let i = -3; i <= 3; i++) {
        addBox(1.5, 2.6, 1.0, accentMat, i * 2.5, 1.3, -halfD + 1.1);
        addFurnitureCollider(i * 2.5, -halfD + 1.1, 1.5, 1.0);
      }
      addBox(4.2, 1.0, 2.2, woodMat, 0, 0.5, -1);
      addFurnitureCollider(0, -1, 4.2, 2.2);
      addNpc(-2.2, -2.5, '#DC2626', '#FACC15');
      addNpc(2.2, -2.5, '#DC2626', '#FACC15');
    } else if (kind === 'house' || kind === 'apartment' || kind === 'mansion') {
      // Multi-Room Residence: Living Lounge, Bedroom, Kitchen & Bathroom
      // Rug + Living Room Sofa + Coffee Table + Wall TV
      addBox(4.8, 0.04, 3.6, accentMat, -3.5, 0.02, 1.2);
      addBox(3.4, 0.9, 1.2, woodMat, -3.5, 0.45, -0.4);
      addFurnitureCollider(-3.5, -0.4, 3.4, 1.2);
      addBox(1.8, 0.45, 1.0, metalMat, -3.5, 0.22, 1.3);
      addFurnitureCollider(-3.5, 1.3, 1.8, 1.0);
      addBox(2.6, 1.4, 0.14, new THREE.MeshStandardMaterial({ color: '#0F172A' }), -3.5, 2.0, -halfD + 0.4);

      // Bedroom corner (Queen Bed + Wardrobe)
      addBox(2.8, 0.65, 3.2, woodMat, 4.8, 0.32, -4.5);
      addBox(2.6, 0.25, 2.8, new THREE.MeshStandardMaterial({ color: '#F8FAFC' }), 4.8, 0.72, -4.4);
      addFurnitureCollider(4.8, -4.5, 2.8, 3.2);
      addBox(1.8, 2.4, 0.9, woodMat, halfW - 1.2, 1.2, 0.5);
      addFurnitureCollider(halfW - 1.2, 0.5, 1.8, 0.9);

      // Kitchen Counter & Dining Table
      addBox(4.0, 1.0, 1.1, metalMat, -halfW + 2.4, 0.5, -halfD + 1.2);
      addFurnitureCollider(-halfW + 2.4, -halfD + 1.2, 4.0, 1.1);

      // Bathroom Divider & Vanity
      addBox(0.25, 2.8, 4.2, wallMat, 2.2, 1.4, 2.8);
      addFurnitureCollider(2.2, 2.8, 0.4, 4.2);
      addBox(1.4, 0.9, 0.8, metalMat, halfW - 1.5, 0.45, 4.2);

      const decorPad = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.35, 20),
        new THREE.MeshBasicMaterial({ color: '#F59E0B', side: THREE.DoubleSide })
      );
      decorPad.rotation.x = -Math.PI / 2;
      decorPad.position.set(0, 0.03, -2.5);
      this.interiorGroup.add(decorPad);
      station = { kind: 'decor', label: 'Customize House & Garage', x: 0, z: -2.5 };
    } else {
      // Showroom / Clothing Store / Garage / Restaurant / Shop
      addBox(6.0, 1.05, 1.4, woodMat, 0, 0.52, -4.0);
      addFurnitureCollider(0, -4.0, 6.0, 1.4);
      addNpc(0, -5.4, '#0EA5E9');

      // Display tables / racks
      addBox(2.4, 0.9, 2.4, metalMat, -5.0, 0.45, 0);
      addBox(2.4, 0.9, 2.4, metalMat, 5.0, 0.45, 0);
      addFurnitureCollider(-5.0, 0, 2.4, 2.4);
      addFurnitureCollider(5.0, 0, 2.4, 2.4);

      const sKind =
        kind === 'showroom'
          ? 'showroom'
          : kind === 'clothing_store'
            ? 'clothing'
            : kind === 'garage'
              ? 'garage'
              : kind === 'restaurant'
                ? 'restaurant'
                : 'clothing';
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.35, 20),
        new THREE.MeshBasicMaterial({ color: '#F59E0B', side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, 0.03, -1.8);
      this.interiorGroup.add(pad);
      station = { kind: sKind, label: `Open ${door.name}`, x: 0, z: -1.8 };
    }

    const spawnX = 0;
    const spawnY = INTERIOR_ORIGIN_Y;
    const spawnZ = halfD - 3.6;

    this.activeInfo = {
      door,
      spawnX,
      spawnY,
      spawnZ,
      exitX,
      exitZ,
      station,
      colliders,
    };
    return this.activeInfo;
  }

  public clear(): void {
    this.activeInfo = null;
    if (this.pointLight) {
      this.interiorGroup.remove(this.pointLight);
      this.pointLight = null;
    }
    while (this.interiorGroup.children.length > 0) {
      const child = this.interiorGroup.children[0];
      this.interiorGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  }
}
