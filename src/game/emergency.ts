import * as THREE from 'three';
import { ContactProfile } from './types';
import { getVehicleModelById } from './vehicleCatalog';
import { createVehicleFromModel, VehicleInstance } from './vehicles';
import { getGroundHeight, LANDMARKS } from './worldData';

interface ActiveFire {
  id: string;
  x: number;
  y: number;
  z: number;
  intensity: number; // 0..100
  group: THREE.Group;
  flames: THREE.Mesh[];
  smokePuffs: THREE.Mesh[];
}

interface CompanionActor {
  contact: ContactProfile;
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  phase: number;
}

export class EmergencyAndSocialAI {
  private readonly group = new THREE.Group();
  private policeUnits: VehicleInstance[] = [];
  private ambulanceUnit: VehicleInstance | null = null;
  private fireUnit: VehicleInstance | null = null;
  private waterJet: THREE.Mesh | null = null;

  private activeFires: ActiveFire[] = [];
  private companion: CompanionActor | null = null;

  public wantedLevel = 0; // 0..5
  private arrestProgress = 0;
  private wantedCooldown = 0;
  private fireSpawnTimer = 42;
  private ambulanceHealing = false;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  public setWantedLevel(stars: number): void {
    this.wantedLevel = Math.max(0, Math.min(5, Math.round(stars)));
    this.arrestProgress = 0;
    if (this.wantedLevel === 0) {
      this.clearPoliceUnits();
    }
  }

  public addCrimeHeat(starsDelta = 1): void {
    this.wantedCooldown = 14;
    this.setWantedLevel(this.wantedLevel + starsDelta);
  }

  private clearPoliceUnits(): void {
    for (const p of this.policeUnits) {
      this.group.remove(p.root);
    }
    this.policeUnits = [];
  }

  public triggerFireIncident(nearX: number, nearZ: number): { x: number; z: number } {
    const angle = Math.random() * Math.PI * 2;
    const dist = 36 + Math.random() * 24;
    const fx = nearX + Math.cos(angle) * dist;
    const fz = nearZ + Math.sin(angle) * dist;
    const fy = getGroundHeight(fx, fz);

    const fg = new THREE.Group();
    fg.position.set(fx, fy, fz);

    const flames: THREE.Mesh[] = [];
    const flameColors = ['#FACC15', '#F97316', '#EF4444'];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(0.9 + (i % 2) * 0.4, 2.8 + i * 0.5, 8),
        new THREE.MeshBasicMaterial({
          color: flameColors[i % flameColors.length],
          transparent: true,
          opacity: 0.88,
        })
      );
      m.position.set((i - 1.5) * 0.7, 1.4, ((i % 2) - 0.5) * 0.7);
      fg.add(m);
      flames.push(m);
    }

    const smokePuffs: THREE.Mesh[] = [];
    const smokeMat = new THREE.MeshBasicMaterial({
      color: '#334155',
      transparent: true,
      opacity: 0.55,
    });
    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), smokeMat);
      puff.position.set(0, 3.2 + s * 1.4, 0);
      fg.add(puff);
      smokePuffs.push(puff);
    }

    this.group.add(fg);
    this.activeFires.push({
      id: `fire_${Date.now()}`,
      x: fx,
      y: fy,
      z: fz,
      intensity: 100,
      group: fg,
      flames,
      smokePuffs,
    });

    this.dispatchFireEngine(fx, fz);
    return { x: fx, z: fz };
  }

  public dispatchFireEngine(targetX: number, targetZ: number): void {
    if (!this.fireUnit) {
      const model = getVehicleModelById('agni_rakshak_fire');
      const angle = Math.random() * Math.PI * 2;
      const sx = targetX + Math.cos(angle) * 115;
      const sz = targetZ + Math.sin(angle) * 115;
      const unit = createVehicleFromModel(
        'ai_fire_engine',
        model,
        sx,
        sz,
        0,
        model.defaultColor,
        model.rimStyle,
        false,
        false,
        false
      );
      unit.sirensOn = true;
      unit.headlightsOn = true;
      this.fireUnit = unit;
      this.group.add(unit.root);

      const jet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 16, 8),
        new THREE.MeshBasicMaterial({
          color: '#38BDF8',
          transparent: true,
          opacity: 0.72,
        })
      );
      jet.rotation.x = Math.PI / 2;
      jet.position.set(0, 2.7, 9);
      jet.visible = false;
      unit.root.add(jet);
      this.waterJet = jet;
    }
  }

  public dispatchAmbulance(targetX: number, targetZ: number): void {
    this.ambulanceHealing = true;
    if (!this.ambulanceUnit) {
      const model = getVehicleModelById('ayodhya_ambulance');
      const sx = targetX + 95;
      const sz = targetZ + 65;
      const unit = createVehicleFromModel(
        'ai_ambulance',
        model,
        sx,
        sz,
        0,
        model.defaultColor,
        model.rimStyle,
        false,
        false,
        false
      );
      unit.sirensOn = true;
      unit.headlightsOn = true;
      this.ambulanceUnit = unit;
      this.group.add(unit.root);
    }
  }

  public extinguishAllFires(): number {
    const count = this.activeFires.length;
    for (const f of this.activeFires) {
      this.group.remove(f.group);
    }
    this.activeFires = [];
    if (this.waterJet) this.waterJet.visible = false;
    return count;
  }

  public extinguishNearbyFire(px: number, pz: number): boolean {
    for (let i = 0; i < this.activeFires.length; i++) {
      const f = this.activeFires[i];
      if (Math.hypot(f.x - px, f.z - pz) < 26) {
        this.group.remove(f.group);
        this.activeFires.splice(i, 1);
        if (this.waterJet) this.waterJet.visible = false;
        return true;
      }
    }
    return false;
  }

  public spawnCompanion(contact: ContactProfile, nearX: number, nearZ: number): void {
    this.dismissCompanion();

    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: '#C88D67', roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: contact.shirtColor, roughness: 0.75 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
    head.position.y = 1.62;
    root.add(head);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.22), shirtMat);
    torso.position.y = 1.18;
    root.add(torso);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), pantsMat);
    leftLeg.position.set(-0.1, 0.38, 0);
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), pantsMat);
    rightLeg.position.set(0.1, 0.38, 0);
    root.add(rightLeg);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), shirtMat);
    leftArm.position.set(-0.27, 1.14, 0);
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), shirtMat);
    rightArm.position.set(0.27, 1.14, 0);
    root.add(rightArm);

    const cx = nearX + 2.4;
    const cz = nearZ + 1.8;
    root.position.set(cx, getGroundHeight(cx, cz), cz);
    this.group.add(root);

    this.companion = {
      contact,
      root,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      x: cx,
      z: cz,
      yaw: 0,
      phase: 0,
    };
  }

  public dismissCompanion(): void {
    if (this.companion) {
      this.group.remove(this.companion.root);
      this.companion = null;
    }
  }

  public getActiveCompanionName(): string | null {
    return this.companion ? this.companion.contact.name : null;
  }

  public hasActiveEmergencySiren(px: number, pz: number): 'none' | 'police' | 'ambulance' | 'fire' {
    if (this.policeUnits.some((u) => Math.hypot(u.x - px, u.z - pz) < 95)) {
      return 'police';
    }
    if (this.ambulanceUnit && Math.hypot(this.ambulanceUnit.x - px, this.ambulanceUnit.z - pz) < 95) {
      return 'ambulance';
    }
    if (this.fireUnit && Math.hypot(this.fireUnit.x - px, this.fireUnit.z - pz) < 95) {
      return 'fire';
    }
    return 'none';
  }

  public update(
    dt: number,
    px: number,
    pz: number,
    inVehicle: boolean,
    playerSpeedMs: number,
    isInsideInterior: boolean,
    callbacks: {
      onArrested: (policeLandmarkX: number, policeLandmarkZ: number) => void;
      onAmbulanceHeal: () => void;
      onFireExtinguished: (byBrigade: boolean) => void;
      onFireAlert: (msg: string) => void;
    }
  ): { nearestFireDist: number | null; nearFireSpot: boolean } {
    this.group.visible = !isInsideInterior;
    if (isInsideInterior) {
      return { nearestFireDist: null, nearFireSpot: false };
    }

    const nowSec = performance.now() * 0.001;

    // 1. Police Wanted Pursuit AI
    if (this.wantedLevel > 0) {
      const targetUnits = this.wantedLevel >= 3 ? 2 : 1;
      while (this.policeUnits.length < targetUnits) {
        const model = getVehicleModelById('up112_interceptor');
        const angle = (this.policeUnits.length * Math.PI) + 0.8;
        const sx = px + Math.cos(angle) * 95;
        const sz = pz + Math.sin(angle) * 95;
        const unit = createVehicleFromModel(
          `ai_police_${this.policeUnits.length}`,
          model,
          sx,
          sz,
          0,
          model.defaultColor,
          model.rimStyle,
          false,
          false,
          false
        );
        unit.sirensOn = true;
        unit.headlightsOn = true;
        this.policeUnits.push(unit);
        this.group.add(unit.root);
      }

      let closestPoliceDist = 9999;
      for (const p of this.policeUnits) {
        const dx = px - p.x;
        const dz = pz - p.z;
        const dist = Math.hypot(dx, dz);
        closestPoliceDist = Math.min(closestPoliceDist, dist);

        // Respawn ahead if left very far behind
        if (dist > 280) {
          p.x = px + Math.cos(nowSec) * 110;
          p.z = pz + Math.sin(nowSec) * 110;
        }

        const desiredYaw = Math.atan2(dx, dz);
        p.yaw = desiredYaw;
        const chaseSpeed = dist > 10 ? 18 + this.wantedLevel * 2.5 : 0;
        if (chaseSpeed > 0) {
          p.x += Math.sin(p.yaw) * chaseSpeed * dt;
          p.z += Math.cos(p.yaw) * chaseSpeed * dt;
          for (const w of p.wheels) w.rotation.x += (chaseSpeed * dt) / 0.36;
        }
        p.y = getGroundHeight(p.x, p.z);
        p.root.position.set(p.x, p.y, p.z);
        p.root.rotation.y = p.yaw;
        this.animateLightbar(p, nowSec);
      }

      if (closestPoliceDist < 12 && Math.abs(playerSpeedMs) < 3.5) {
        this.arrestProgress += dt;
        if (this.arrestProgress > 3.0) {
          this.arrestProgress = 0;
          this.setWantedLevel(0);
          const polLm = LANDMARKS.find((l) => l.category === 'police') || LANDMARKS[0];
          callbacks.onArrested(polLm.x, polLm.z + 15);
        }
      } else if (closestPoliceDist > 125) {
        this.wantedCooldown -= dt;
        if (this.wantedCooldown <= 0) {
          this.wantedCooldown = 12;
          this.setWantedLevel(this.wantedLevel - 1);
        }
      }
    }

    // 2. Dynamic Fire Incidents & Fire Engine AI
    this.fireSpawnTimer -= dt;
    if (this.fireSpawnTimer <= 0 && this.activeFires.length === 0) {
      this.fireSpawnTimer = 85;
      this.triggerFireIncident(px, pz);
      callbacks.onFireAlert('Fire alert nearby! Agni Fire Brigade dispatched.');
    }

    let nearestFireDist: number | null = null;
    for (let i = this.activeFires.length - 1; i >= 0; i--) {
      const f = this.activeFires[i];
      const d = Math.hypot(f.x - px, f.z - pz);
      if (nearestFireDist === null || d < nearestFireDist) {
        nearestFireDist = d;
      }

      f.flames.forEach((fl, idx) => {
        const s = 0.8 + Math.sin(nowSec * 11 + idx * 1.7) * 0.25;
        fl.scale.set(1, s * (f.intensity / 100 + 0.35), 1);
      });
      f.smokePuffs.forEach((sp, idx) => {
        sp.position.y = 2.8 + ((nowSec * 1.8 + idx) % 4) * 1.3;
        const sc = 0.8 + ((nowSec * 0.9 + idx) % 2) * 0.45;
        sp.scale.setScalar(sc);
      });

      if (f.intensity <= 0) {
        this.group.remove(f.group);
        this.activeFires.splice(i, 1);
        callbacks.onFireExtinguished(true);
      }
    }

    if (this.fireUnit) {
      this.animateLightbar(this.fireUnit, nowSec);
      const targetFire = this.activeFires[0];
      if (targetFire) {
        const dx = targetFire.x - this.fireUnit.x;
        const dz = targetFire.z - this.fireUnit.z;
        const d = Math.hypot(dx, dz);
        this.fireUnit.yaw = Math.atan2(dx, dz);
        if (d > 14) {
          const spd = 17;
          this.fireUnit.x += Math.sin(this.fireUnit.yaw) * spd * dt;
          this.fireUnit.z += Math.cos(this.fireUnit.yaw) * spd * dt;
          for (const w of this.fireUnit.wheels) w.rotation.x += (spd * dt) / 0.5;
          if (this.waterJet) this.waterJet.visible = false;
        } else {
          if (this.waterJet) this.waterJet.visible = true;
          targetFire.intensity -= dt * 16;
        }
        this.fireUnit.y = getGroundHeight(this.fireUnit.x, this.fireUnit.z);
        this.fireUnit.root.position.set(this.fireUnit.x, this.fireUnit.y, this.fireUnit.z);
        this.fireUnit.root.rotation.y = this.fireUnit.yaw;
      } else {
        if (this.waterJet) this.waterJet.visible = false;
        this.group.remove(this.fireUnit.root);
        this.fireUnit = null;
      }
    }

    // 3. 108 Ambulance Rescue AI
    if (this.ambulanceUnit) {
      this.animateLightbar(this.ambulanceUnit, nowSec);
      const dx = px - this.ambulanceUnit.x;
      const dz = pz - this.ambulanceUnit.z;
      const d = Math.hypot(dx, dz);
      this.ambulanceUnit.yaw = Math.atan2(dx, dz);
      if (d > 9) {
        const spd = 21;
        this.ambulanceUnit.x += Math.sin(this.ambulanceUnit.yaw) * spd * dt;
        this.ambulanceUnit.z += Math.cos(this.ambulanceUnit.yaw) * spd * dt;
        for (const w of this.ambulanceUnit.wheels) w.rotation.x += (spd * dt) / 0.44;
        this.ambulanceUnit.y = getGroundHeight(this.ambulanceUnit.x, this.ambulanceUnit.z);
        this.ambulanceUnit.root.position.set(this.ambulanceUnit.x, this.ambulanceUnit.y, this.ambulanceUnit.z);
        this.ambulanceUnit.root.rotation.y = this.ambulanceUnit.yaw;
      } else if (this.ambulanceHealing) {
        this.ambulanceHealing = false;
        callbacks.onAmbulanceHeal();
        this.group.remove(this.ambulanceUnit.root);
        this.ambulanceUnit = null;
      }
    }

    // 4. Friend Companion Follow AI
    if (this.companion) {
      const c = this.companion;
      if (inVehicle) {
        // Companion rides inside with player
        c.root.visible = false;
        c.x = px + 2.2;
        c.z = pz + 1.5;
      } else {
        c.root.visible = true;
        const targetX = px + 2.2;
        const targetZ = pz + 1.8;
        const dx = targetX - c.x;
        const dz = targetZ - c.z;
        const d = Math.hypot(dx, dz);
        if (d > 24) {
          c.x = px + 2.5;
          c.z = pz + 2.2;
        } else if (d > 1.3) {
          c.yaw = Math.atan2(dx, dz);
          const spd = Math.min(7.5, d * 2.2);
          c.x += Math.sin(c.yaw) * spd * dt;
          c.z += Math.cos(c.yaw) * spd * dt;
          c.phase += dt * spd * 1.4;
          const sw = Math.sin(c.phase) * 0.48;
          c.leftLeg.rotation.x = sw;
          c.rightLeg.rotation.x = -sw;
          c.leftArm.rotation.x = -sw * 0.7;
          c.rightArm.rotation.x = sw * 0.7;
        } else {
          c.leftLeg.rotation.x = 0;
          c.rightLeg.rotation.x = 0;
          c.leftArm.rotation.x = 0;
          c.rightArm.rotation.x = 0;
        }
        c.root.position.set(c.x, getGroundHeight(c.x, c.z), c.z);
        c.root.rotation.y = c.yaw;
      }
    }

    return {
      nearestFireDist: nearestFireDist !== null ? Math.round(nearestFireDist) : null,
      nearFireSpot: nearestFireDist !== null && nearestFireDist < 24,
    };
  }

  private animateLightbar(v: VehicleInstance, timeSec: number): void {
    const flash = Math.floor(timeSec * 8) % 2 === 0;
    if (v.emergencyRedMat) {
      v.emergencyRedMat.emissiveIntensity = flash ? 2.4 : 0.25;
    }
    if (v.emergencyBlueMat) {
      v.emergencyBlueMat.emissiveIntensity = !flash ? 2.4 : 0.25;
    }
  }

  public getEmergencyDots(
    px: number,
    pz: number,
    maxRange: number
  ): Array<{
    dx: number;
    dz: number;
    kind: 'police' | 'ambulance' | 'fire' | 'companion';
  }> {
    const dots: Array<{
      dx: number;
      dz: number;
      kind: 'police' | 'ambulance' | 'fire' | 'companion';
    }> = [];
    for (const p of this.policeUnits) {
      const dx = p.x - px;
      const dz = p.z - pz;
      if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
        dots.push({ dx, dz, kind: 'police' });
      }
    }
    if (this.ambulanceUnit) {
      const dx = this.ambulanceUnit.x - px;
      const dz = this.ambulanceUnit.z - pz;
      if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
        dots.push({ dx, dz, kind: 'ambulance' });
      }
    }
    if (this.fireUnit) {
      const dx = this.fireUnit.x - px;
      const dz = this.fireUnit.z - pz;
      if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
        dots.push({ dx, dz, kind: 'fire' });
      }
    }
    if (this.companion && this.companion.root.visible) {
      const dx = this.companion.x - px;
      const dz = this.companion.z - pz;
      if (Math.abs(dx) < maxRange && Math.abs(dz) < maxRange) {
        dots.push({ dx, dz, kind: 'companion' });
      }
    }
    return dots;
  }
}
