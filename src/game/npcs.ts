import * as THREE from 'three';
import { getVehicleModelById, VEHICLE_CATALOG } from './vehicleCatalog';
import { createVehicleFromModel, VehicleInstance } from './vehicles';
import { CITIES, getGroundHeight, ROAD_SEGMENTS } from './worldData';

interface PedestrianActor {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  x: number;
  z: number;
  dirAngle: number;
  speed: number;
  phase: number;
  turnTimer: number;
  homeX: number;
  homeZ: number;
}

const NPC_SHIRTS = ['#F59E0B', '#E2E8F0', '#1D4ED8', '#B91C1C', '#0F766E', '#6D28D9'];
const NPC_PANTS = ['#1E293B', '#334155', '#4B5563', '#27272A'];
const NPC_SKINS = ['#C88D67', '#B57B56', '#D8A27C', '#9E6644'];

export class TrafficAndPedestrianManager {
  public readonly trafficVehicles: VehicleInstance[] = [];
  public readonly parkedVehicles: VehicleInstance[] = [];
  private readonly pedestrians: PedestrianActor[] = [];
  private readonly group = new THREE.Group();
  private trafficEnabled = true;

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    scene.add(this.group);
    this.spawnParkedVehicles(!isSoftwareGl);
    this.spawnTraffic(!isSoftwareGl);
    this.spawnPedestrians();
  }

  public setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  public setTrafficEnabled(enabled: boolean): void {
    this.trafficEnabled = enabled;
    for (const v of this.trafficVehicles) {
      v.root.visible = enabled;
    }
  }

  public isTrafficEnabled(): boolean {
    return this.trafficEnabled;
  }

  private spawnParkedVehicles(castShadow: boolean): void {
    const spots: Array<{
      modelId: string;
      x: number;
      z: number;
      yaw: number;
      color?: string;
    }> = [
      // Ayodhya
      { modelId: 'vajra_gt', x: -16, z: -232, yaw: Math.PI * 0.5 },
      { modelId: 'tejas_350r', x: 18, z: -265, yaw: -Math.PI * 0.5 },
      { modelId: 'sherpa_4x4', x: 150, z: 30, yaw: Math.PI },
      { modelId: 'veh_121', x: -245, z: -60, yaw: 0 },
      { modelId: 'nawab_royale', x: 18, z: -360, yaw: Math.PI },
      { modelId: 'ayodhya_ambulance', x: -120, z: -310, yaw: 0 },
      { modelId: 'up112_interceptor', x: 120, z: -310, yaw: 0 },
      { modelId: 'agni_rakshak_fire', x: 242, z: -310, yaw: 0 },
      // Lucknow
      { modelId: 'garuda_v10', x: -1305, z: -228, yaw: Math.PI * 0.5 },
      { modelId: 'nawab_royale', x: -1450, z: -535, yaw: 0 },
      { modelId: 'sherpa_4x4', x: -1245, z: -465, yaw: -Math.PI * 0.5 },
      { modelId: 'agni_1000rr', x: -1610, z: -315, yaw: 0 },
      { modelId: 'up112_interceptor', x: -1290, z: -322, yaw: 0 },
      { modelId: 'ayodhya_ambulance', x: -1560, z: -462, yaw: 0 },
      // Ambedkar Nagar
      { modelId: 'veh_127', x: 1300, z: 22, yaw: Math.PI * 0.5 },
      { modelId: 'sherpa_4x4', x: 1470, z: -125, yaw: Math.PI },
      { modelId: 'tejas_350r', x: 1580, z: 25, yaw: -Math.PI * 0.5 },
      { modelId: 'agni_rakshak_fire', x: 1338, z: -142, yaw: 0 },
      // Sultanpur
      { modelId: 'nawab_royale', x: -15, z: 1232, yaw: Math.PI * 0.5 },
      { modelId: 'veh_122', x: -210, z: 1095, yaw: 0 },
      { modelId: 'vajra_gt', x: -150, z: 1105, yaw: Math.PI },
      { modelId: 'ayodhya_ambulance', x: -132, z: 1358, yaw: 0 },
      // Amethi
      { modelId: 'bhimrao_monster', x: -1330, z: 1225, yaw: Math.PI * 0.5 },
      { modelId: 'sherpa_4x4', x: -1210, z: 1345, yaw: 0 },
      { modelId: 'tejas_350r', x: -1590, z: 1150, yaw: Math.PI * 0.5 },
      { modelId: 'agni_rakshak_fire', x: -1472, z: 1158, yaw: 0 },
    ];

    spots.forEach((s, idx) => {
      const model = getVehicleModelById(s.modelId);
      const v = createVehicleFromModel(
        `parked_${idx}`,
        model,
        s.x,
        s.z,
        s.yaw,
        s.color || model.defaultColor,
        model.rimStyle,
        true,
        false,
        castShadow
      );
      v.y = getGroundHeight(s.x, s.z);
      v.root.position.y = v.y;
      this.parkedVehicles.push(v);
      this.group.add(v.root);
    });
  }

  private spawnTraffic(castShadow: boolean): void {
    const highways = ROAD_SEGMENTS.filter((r) => r.kind === 'highway');
    // Pick diverse pool of non-emergency traffic vehicles across the 156-vehicle catalog
    const civilPool = VEHICLE_CATALOG.filter((v) => !v.isEmergency);

    let idx = 0;
    highways.forEach((road) => {
      const isHorizontal = Math.abs(road.x2 - road.x1) > Math.abs(road.z2 - road.z1);
      const min = isHorizontal ? Math.min(road.x1, road.x2) + 80 : Math.min(road.z1, road.z2) + 80;
      const max = isHorizontal ? Math.max(road.x1, road.x2) - 80 : Math.max(road.z1, road.z2) - 80;
      const fixed = isHorizontal ? road.z1 : road.x1;

      const carsPerRoad = 3;
      for (let i = 0; i < carsPerRoad; i++) {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const laneOffset = dir * 4.5;
        const along = min + ((max - min) * (i + 0.5)) / carsPerRoad;
        const x = isHorizontal ? along : fixed - laneOffset;
        const z = isHorizontal ? fixed + laneOffset : along;
        const yaw = isHorizontal
          ? dir === 1
            ? Math.PI / 2
            : -Math.PI / 2
          : dir === 1
            ? 0
            : Math.PI;

        const model = civilPool[(idx * 7 + i * 11) % civilPool.length];
        const veh = createVehicleFromModel(
          `traffic_${idx}`,
          model,
          x,
          z,
          yaw,
          model.defaultColor,
          model.rimStyle,
          false,
          false,
          castShadow
        );
        veh.trafficAxis = isHorizontal ? 'x' : 'z';
        veh.trafficDir = dir;
        veh.trafficFixedCoord = isHorizontal ? fixed + laneOffset : fixed - laneOffset;
        veh.trafficMin = min;
        veh.trafficMax = max;
        veh.speed = 11 + (idx % 4) * 2.5;
        veh.y = getGroundHeight(x, z);
        veh.root.position.y = veh.y;

        this.trafficVehicles.push(veh);
        this.group.add(veh.root);
        idx++;
      }
    });
  }

  private spawnPedestrians(): void {
    const headGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.56, 0.22);
    const limbGeo = new THREE.BoxGeometry(0.11, 0.58, 0.11);
    const legGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14);

    CITIES.forEach((city, cIdx) => {
      const count = 9;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + cIdx;
        const dist = 45 + (i % 4) * 55;
        const x = city.centerX + Math.cos(angle) * dist;
        const z = city.centerZ + Math.sin(angle) * dist;

        const root = new THREE.Group();
        const skinMat = new THREE.MeshStandardMaterial({
          color: NPC_SKINS[(cIdx + i) % NPC_SKINS.length],
          roughness: 0.7,
        });
        const shirtMat = new THREE.MeshStandardMaterial({
          color: NPC_SHIRTS[(cIdx * 2 + i) % NPC_SHIRTS.length],
          roughness: 0.85,
        });
        const pantsMat = new THREE.MeshStandardMaterial({
          color: NPC_PANTS[(cIdx + i) % NPC_PANTS.length],
          roughness: 0.88,
        });

        const head = new THREE.Mesh(headGeo, skinMat);
        head.position.y = 1.62;
        root.add(head);

        const torso = new THREE.Mesh(torsoGeo, shirtMat);
        torso.position.y = 1.18;
        torso.castShadow = false;
        root.add(torso);

        const leftLeg = new THREE.Mesh(legGeo, pantsMat);
        leftLeg.position.set(-0.1, 0.38, 0);
        root.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeo, pantsMat);
        rightLeg.position.set(0.1, 0.38, 0);
        root.add(rightLeg);

        const leftArm = new THREE.Mesh(limbGeo, shirtMat);
        leftArm.position.set(-0.26, 1.14, 0);
        root.add(leftArm);

        const rightArm = new THREE.Mesh(limbGeo, shirtMat);
        rightArm.position.set(0.26, 1.14, 0);
        root.add(rightArm);

        root.position.set(x, getGroundHeight(x, z), z);
        this.group.add(root);

        this.pedestrians.push({
          root,
          leftLeg,
          rightLeg,
          leftArm,
          rightArm,
          x,
          z,
          dirAngle: Math.random() * Math.PI * 2,
          speed: 1.35 + (i % 3) * 0.25,
          phase: Math.random() * Math.PI * 2,
          turnTimer: 2 + Math.random() * 4,
          homeX: city.centerX,
          homeZ: city.centerZ,
        });
      }
    });
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    activePlayerVehicleId: string | null,
    cullDistance: number,
    isNight: boolean
  ): void {
    if (!this.group.visible) return;

    // Update moving AI traffic
    for (const v of this.trafficVehicles) {
      if (v.id === activePlayerVehicleId) continue;

      if (!this.trafficEnabled) {
        v.root.visible = false;
        continue;
      }

      const distToPlayer = Math.hypot(v.x - playerX, v.z - playerZ);
      v.root.visible = distToPlayer < cullDistance;

      v.headlightMat.emissiveIntensity = isNight ? 1.4 : 0.2;

      const blockedByPlayer = distToPlayer < 13;
      const moveSpeed = blockedByPlayer ? 0 : v.speed;

      if (v.trafficAxis === 'x' && v.trafficDir && v.trafficMin !== undefined && v.trafficMax !== undefined) {
        v.x += v.trafficDir * moveSpeed * dt;
        if (v.x > v.trafficMax) v.x = v.trafficMin;
        if (v.x < v.trafficMin) v.x = v.trafficMax;
      } else if (v.trafficAxis === 'z' && v.trafficDir && v.trafficMin !== undefined && v.trafficMax !== undefined) {
        v.z += v.trafficDir * moveSpeed * dt;
        if (v.z > v.trafficMax) v.z = v.trafficMin;
        if (v.z < v.trafficMin) v.z = v.trafficMax;
      }

      v.y = getGroundHeight(v.x, v.z);
      v.root.position.set(v.x, v.y, v.z);
      if (v.root.visible && moveSpeed > 0) {
        for (const w of v.wheels) {
          w.rotation.x += (moveSpeed * dt) / 0.38;
        }
      }
    }

    // Cull parked vehicles & toggle night lights
    for (const v of this.parkedVehicles) {
      if (v.id === activePlayerVehicleId) continue;
      const dist = Math.hypot(v.x - playerX, v.z - playerZ);
      v.root.visible = dist < cullDistance;
      v.headlightMat.emissiveIntensity = v.headlightsOn || isNight ? 1.2 : 0.2;
    }

    // Update walking pedestrians near player
    for (const p of this.pedestrians) {
      const dist = Math.hypot(p.x - playerX, p.z - playerZ);
      p.root.visible = dist < Math.min(cullDistance, 260);
      if (!p.root.visible) continue;

      p.turnTimer -= dt;
      if (p.turnTimer <= 0) {
        p.turnTimer = 3 + Math.random() * 4;
        const distHome = Math.hypot(p.x - p.homeX, p.z - p.homeZ);
        if (distHome > 210) {
          p.dirAngle = Math.atan2(p.homeX - p.x, p.homeZ - p.z);
        } else {
          p.dirAngle += (Math.random() - 0.5) * 1.8;
        }
      }

      p.x += Math.sin(p.dirAngle) * p.speed * dt;
      p.z += Math.cos(p.dirAngle) * p.speed * dt;
      const py = getGroundHeight(p.x, p.z);
      p.root.position.set(p.x, py, p.z);
      p.root.rotation.y = p.dirAngle;

      p.phase += dt * 6.5;
      const s = Math.sin(p.phase) * 0.45;
      p.leftLeg.rotation.x = s;
      p.rightLeg.rotation.x = -s;
      p.leftArm.rotation.x = -s * 0.7;
      p.rightArm.rotation.x = s * 0.7;
    }
  }

  public getAllEnterableVehicles(): VehicleInstance[] {
    return [...this.parkedVehicles, ...this.trafficVehicles];
  }

  public getNearbyDots(
    playerX: number,
    playerZ: number,
    maxRange: number
  ): Array<{ dx: number; dz: number; kind: 'car' | 'npc' }> {
    const dots: Array<{ dx: number; dz: number; kind: 'car' | 'npc' }> = [];
    if (this.trafficEnabled) {
      for (const v of this.trafficVehicles) {
        const dx = v.x - playerX;
        const dz = v.z - playerZ;
        if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
          dots.push({ dx, dz, kind: 'car' });
        }
      }
    }
    for (const p of this.pedestrians) {
      const dx = p.x - playerX;
      const dz = p.z - playerZ;
      if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
        dots.push({ dx, dz, kind: 'npc' });
      }
    }
    return dots;
  }
}
