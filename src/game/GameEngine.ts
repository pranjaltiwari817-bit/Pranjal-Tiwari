import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProceduralAudioEngine } from './audio';
import { RealisticHumanCharacter } from './character';
import { EmergencyAndSocialAI } from './emergency';
import { INTERIOR_ORIGIN_Y, InteriorManager } from './interiors';
import { createWorldMaterials, WorldMaterialLibrary } from './materials';
import { TrafficAndPedestrianManager } from './npcs';
import {
  BuildingCollider,
  CameraViewMode,
  ContactProfile,
  GameHudState,
  GameSettings,
  InteriorDoorDef,
  MissionDefinition,
  PlayerAppearance,
  PropertyDecoration,
  VehicleCustomization,
} from './types';
import { getVehicleModelById } from './vehicleCatalog';
import { createVehicleFromModel, VehicleInstance } from './vehicles';
import { buildOpenWorld, BuiltWorld } from './worldBuilder';
import {
  getCityAtPosition,
  getGroundHeight,
  INTERIOR_DOORS,
  MISSIONS,
  WORLD_HALF_SIZE,
} from './worldData';

export interface ControlInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  crouch: boolean;
  jumpPressed: boolean;
  throttle: number;
  brakeReverse: number;
  steer: number;
  handbrake: boolean;
}

export interface EngineSaveSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  health: number;
  wantedLevel: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private ultraSupported: boolean;
  private resizeObserver: ResizeObserver | null = null;

  private materials: WorldMaterialLibrary;
  private world: BuiltWorld;
  private npcManager: TrafficAndPedestrianManager;
  private interiorManager: InteriorManager;
  private emergencyAI: EmergencyAndSocialAI;
  private playerChar: RealisticHumanCharacter;
  private audio = new ProceduralAudioEngine();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyColor = new THREE.Color('#87CEEB');
  private fogColor = new THREE.Color('#B8D8EB');

  // Player Physics State
  private playerX = 0;
  private playerY = 0;
  private playerZ = -215;
  private playerVelY = 0;
  private playerYaw = Math.PI;
  private health = 100;
  private stamina = 100;
  private isGrounded = true;

  // Buffs toggled via Cheat Codes
  private superJump = false;
  private superSprint = false;
  private infiniteStamina = false;

  // Camera State
  private cameraYaw = Math.PI;
  private cameraPitch = 0.24;
  private currentCamDist = 5.2;
  private camTargetVec = new THREE.Vector3();
  private camPosVec = new THREE.Vector3();
  private menuOrbitAngle = 0;
  private isMenuPreviewMode = true;

  // Vehicle State (keyed by modelId)
  private playerVehicles = new Map<string, VehicleInstance>();
  private activeVehicle: VehicleInstance | null = null;
  private vehicleCustomization: VehicleCustomization;
  private vehTransitionTimer = 0;

  // Rain Particle System
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private readonly maxRainCount = 750;

  // Mission & Waypoint Beacons
  private beaconGroup = new THREE.Group();
  private beaconRing: THREE.Mesh;
  private activeMission: {
    def: MissionDefinition;
    stepIndex: number;
    timeRemaining: number | null;
  } | null = null;
  private missionBanner: GameHudState['missionBanner'] = null;
  private bannerTimer = 0;
  private waypoint: { x: number; z: number; label: string } | null = null;

  // Settings & Controls
  private settings: GameSettings;
  public controls: ControlInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    crouch: false,
    jumpPressed: false,
    throttle: 0,
    brakeReverse: 0,
    steer: 0,
    handbrake: false,
  };

  // Callbacks
  private onHudUpdate: (hud: GameHudState) => void;
  private onMissionReward: (cash: number, respect: number, missionId: string) => void;
  private onEventReward: (cash: number, respect: number, label: string) => void;
  private onContextLost: () => void;
  private getPropertyDecor: (propertyId: string) => PropertyDecoration | undefined;

  // Loop & Timing
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudTimer = 0;
  private fpsAcc = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  constructor(options: {
    container: HTMLElement;
    appearance: PlayerAppearance;
    vehicleCustomization: VehicleCustomization;
    settings: GameSettings;
    initialSave?: Partial<EngineSaveSnapshot>;
    getPropertyDecor?: (propertyId: string) => PropertyDecoration | undefined;
    onHudUpdate: (hud: GameHudState) => void;
    onMissionReward: (cash: number, respect: number, missionId: string) => void;
    onEventReward?: (cash: number, respect: number, label: string) => void;
    onContextLost: () => void;
  }) {
    this.container = options.container;
    this.vehicleCustomization = options.vehicleCustomization;
    this.settings = { ...options.settings };
    this.getPropertyDecor = options.getPropertyDecor ?? (() => undefined);
    this.onHudUpdate = options.onHudUpdate;
    this.onMissionReward = options.onMissionReward;
    this.onEventReward = options.onEventReward ?? (() => {});
    this.onContextLost = options.onContextLost;

    if (options.initialSave) {
      if (typeof options.initialSave.x === 'number') this.playerX = options.initialSave.x;
      if (typeof options.initialSave.z === 'number') this.playerZ = options.initialSave.z;
      if (typeof options.initialSave.yaw === 'number') {
        this.playerYaw = options.initialSave.yaw;
        this.cameraYaw = options.initialSave.yaw;
      }
      if (typeof options.initialSave.health === 'number') {
        this.health = Math.max(15, Math.min(100, options.initialSave.health));
      }
    }

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const devMem = (navigator as { deviceMemory?: number }).deviceMemory;
    this.ultraSupported =
      !this.isSoftwareGl &&
      this.renderer.capabilities.maxTextureSize >= 4096 &&
      (devMem === undefined || devMem >= 6);

    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLost();
    });

    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor;
    this.scene.fog = new THREE.FogExp2(this.fogColor.getHex(), 0.0012);

    this.camera = new THREE.PerspectiveCamera(
      62,
      (this.container.clientWidth || window.innerWidth) /
        (this.container.clientHeight || window.innerHeight),
      0.16,
      3200
    );

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd4ff, 0x4b5338, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    this.sunLight.position.set(120, 160, 80);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // World, NPCs, Interiors & Emergency AI
    this.materials = createWorldMaterials(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl
    );
    this.world = buildOpenWorld(this.scene, this.materials, this.isSoftwareGl);
    this.npcManager = new TrafficAndPedestrianManager(this.scene, this.isSoftwareGl);
    this.interiorManager = new InteriorManager(this.scene);
    this.emergencyAI = new EmergencyAndSocialAI(this.scene);

    if (options.initialSave?.wantedLevel) {
      this.emergencyAI.setWantedLevel(options.initialSave.wantedLevel);
    }

    // Player Character
    this.playerChar = new RealisticHumanCharacter(options.appearance, !this.isSoftwareGl);
    this.playerY = getGroundHeight(this.playerX, this.playerZ);
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerChar.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerChar.root);

    // Spawn Player's Selected Garage Vehicle
    this.spawnPersonalGarageVehicle(
      options.vehicleCustomization.selectedModelId || 'vajra_gt',
      this.playerX + 10,
      this.playerZ + 5,
      Math.PI
    );

    // Mission / Waypoint Beacon
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 55, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pillar.position.y = 27.5;
    this.beaconGroup.add(pillar);

    this.beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 28),
      new THREE.MeshBasicMaterial({
        color: '#FBBF24',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconRing.position.y = 0.35;
    this.beaconGroup.add(this.beaconRing);
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);

    // Rain Particles
    this.rainPositions = new Float32Array(this.maxRainCount * 3);
    for (let i = 0; i < this.maxRainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 70;
      this.rainPositions[i * 3 + 1] = Math.random() * 34;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({
        color: 0xcbd5e1,
        size: 0.28,
        transparent: true,
        opacity: 0.65,
      })
    );
    this.rainPoints.visible = false;
    this.rainPoints.frustumCulled = false;
    this.scene.add(this.rainPoints);

    this.applySettings(this.settings);
    this.updateAtmosphere(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.startLoop();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public setMenuMode(inMenu: boolean): void {
    this.isMenuPreviewMode = inMenu;
  }

  public getSaveSnapshot(): EngineSaveSnapshot {
    if (this.interiorManager.isInside()) {
      const door = this.interiorManager.getActiveInfo()!.door;
      return {
        x: door.x,
        y: getGroundHeight(door.x, door.z + 4),
        z: door.z + 4,
        yaw: this.playerYaw,
        health: this.health,
        wantedLevel: this.emergencyAI.wantedLevel,
      };
    }
    return {
      x: Math.round(this.playerX * 10) / 10,
      y: Math.round(this.playerY * 10) / 10,
      z: Math.round(this.playerZ * 10) / 10,
      yaw: this.playerYaw,
      health: Math.round(this.health),
      wantedLevel: this.emergencyAI.wantedLevel,
    };
  }

  public resetWorldForNewGame(): void {
    this.exitInteriorIfAny();
    if (this.activeVehicle) this.exitVehicle();
    this.activeMission = null;
    this.waypoint = null;
    this.health = 100;
    this.stamina = 100;
    this.superJump = false;
    this.superSprint = false;
    this.infiniteStamina = false;
    this.emergencyAI.setWantedLevel(0);
    this.emergencyAI.extinguishAllFires();
    this.emergencyAI.dismissCompanion();
    this.playerX = 0;
    this.playerZ = -215;
    this.playerY = getGroundHeight(this.playerX, this.playerZ);
    this.playerYaw = Math.PI;
    this.cameraYaw = Math.PI;
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.spawnPersonalGarageVehicle('vajra_gt', 10, -210, Math.PI);
  }

  public updateAppearance(appearance: PlayerAppearance): void {
    this.playerChar.applyAppearance(appearance);
  }

  public updateVehicleCustomization(cust: VehicleCustomization): void {
    this.vehicleCustomization = cust;
    this.playerVehicles.forEach((veh, modelId) => {
      veh.paintMat.color.set(cust.paintColors[modelId] || veh.model.defaultColor);
      const rim = cust.rimStyle[modelId] || veh.model.rimStyle;
      veh.rimMat.color.set(
        rim === 'gold' ? '#D97706' : rim === 'matte_black' ? '#1F2937' : '#CBD5E1'
      );
      veh.engineLevel = cust.engineLevel[modelId] || 1;
      const tint = cust.headlightTint[modelId] || 'warm';
      if (veh.headlightBeam) {
        veh.headlightBeam.color.set(
          tint === 'xenon' ? '#BAE6FD' : tint === 'amber' ? '#FBBF24' : '#FFF1C9'
        );
      }
    });
  }

  public spawnPersonalGarageVehicle(
    modelId: string,
    x?: number,
    z?: number,
    yaw?: number
  ): void {
    const model = getVehicleModelById(modelId);
    const sx = x ?? this.playerX + Math.sin(this.cameraYaw + 1.2) * 5.5;
    const sz = z ?? this.playerZ + Math.cos(this.cameraYaw + 1.2) * 5.5;
    const syaw = yaw ?? this.playerYaw;

    let veh = this.playerVehicles.get(model.id);
    if (!veh) {
      // Cap spawned personal fleet at 6 to save 4GB RAM; remove oldest un-driven if exceeded
      if (this.playerVehicles.size >= 6) {
        for (const [oldId, oldVeh] of this.playerVehicles.entries()) {
          if (oldVeh !== this.activeVehicle) {
            this.scene.remove(oldVeh.root);
            this.playerVehicles.delete(oldId);
            break;
          }
        }
      }
      veh = createVehicleFromModel(
        `player_${model.id}`,
        model,
        sx,
        sz,
        syaw,
        this.vehicleCustomization.paintColors[model.id] || model.defaultColor,
        this.vehicleCustomization.rimStyle[model.id] || model.rimStyle,
        true,
        true,
        !this.isSoftwareGl
      );
      veh.engineLevel = this.vehicleCustomization.engineLevel[model.id] || 1;
      this.playerVehicles.set(model.id, veh);
      this.scene.add(veh.root);
    } else {
      veh.x = sx;
      veh.z = sz;
      veh.yaw = syaw;
      veh.speed = 0;
    }

    veh.y = getGroundHeight(veh.x, veh.z);
    veh.root.position.set(veh.x, veh.y, veh.z);
    veh.root.rotation.y = veh.yaw;
    this.updateVehicleCustomization(this.vehicleCustomization);
  }

  public summonAndEnterGarageVehicle(modelId: string): void {
    this.exitInteriorIfAny();
    if (this.activeVehicle) {
      this.exitVehicle();
    }
    const sx = this.playerX + Math.sin(this.cameraYaw) * 4.5;
    const sz = this.playerZ + Math.cos(this.cameraYaw) * 4.5;
    this.spawnPersonalGarageVehicle(modelId, sx, sz, this.cameraYaw);
    const veh = this.playerVehicles.get(modelId);
    if (veh) {
      this.enterVehicle(veh);
    }
  }

  public repairActiveVehicle(): void {
    if (this.activeVehicle) {
      this.activeVehicle.vehicleHealth = 100;
      this.showBanner('Vehicle Repaired', `${this.activeVehicle.model.name} restored to 100%`, 'success');
      this.audio.playMissionChime(true);
    } else {
      this.playerVehicles.forEach((v) => {
        v.vehicleHealth = 100;
      });
      this.showBanner('Fleet Repaired', 'Personal vehicles restored to 100%', 'success');
    }
  }

  public flipActiveVehicle(): void {
    if (!this.activeVehicle) return;
    this.activeVehicle.bodyGroup.rotation.set(0, 0, 0);
    this.activeVehicle.y = getGroundHeight(this.activeVehicle.x, this.activeVehicle.z) + 0.3;
    this.activeVehicle.speed = 0;
  }

  public boostActiveVehicle(): void {
    if (!this.activeVehicle) return;
    this.activeVehicle.speed = this.activeVehicle.spec.maxSpeed * 1.15;
    this.showBanner('Nitro Boost!', 'Maximum velocity engaged', 'info');
  }

  public toggleSirens(): void {
    if (!this.activeVehicle || !this.activeVehicle.model.isEmergency) return;
    this.activeVehicle.sirensOn = !this.activeVehicle.sirensOn;
    if (!this.activeVehicle.sirensOn) {
      if (this.activeVehicle.emergencyRedMat) this.activeVehicle.emergencyRedMat.emissiveIntensity = 0.4;
      if (this.activeVehicle.emergencyBlueMat) this.activeVehicle.emergencyBlueMat.emissiveIntensity = 0.4;
    }
  }

  public toggleCameraView(): CameraViewMode {
    const next: CameraViewMode =
      this.settings.cameraViewMode === 'third_person' ? 'first_person' : 'third_person';
    this.settings.cameraViewMode = next;
    if (next === 'third_person') {
      this.playerChar.root.visible =
        this.activeVehicle === null || this.activeVehicle.spec.type === 'motorcycle';
    }
    return next;
  }

  private getEffectiveGraphicsQuality(): 'low' | 'medium' | 'high' | 'ultra' {
    if (this.settings.graphics === 'ultra' && !this.ultraSupported) {
      return 'high';
    }
    return this.settings.graphics;
  }

  public applySettings(newSettings: GameSettings): void {
    this.settings = {
      ...newSettings,
      sensitivity: { ...newSettings.sensitivity },
      audioMix: { ...newSettings.audioMix },
    };
    this.audio.setEnabled(newSettings.soundEnabled);
    this.audio.setAudioMix(newSettings.audioMix);
    const quality = this.getEffectiveGraphicsQuality();

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.camera.far = 1200;
    } else if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.renderer.toneMappingExposure = 1.04;
      this.camera.far = 1150;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.renderer.toneMappingExposure = 1.08;
      this.camera.far = 1650;
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.renderer.toneMappingExposure = 1.09;
      this.camera.far = 2600;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.renderer.toneMappingExposure = 1.12;
      this.camera.far = 3200;
    }
    this.camera.updateProjectionMatrix();

    const rainCount =
      quality === 'low' ? 180 : quality === 'medium' ? 420 : this.maxRainCount;
    this.rainPoints.geometry.setDrawRange(0, rainCount);
    this.rainPoints.visible =
      newSettings.weather === 'rain' && !this.interiorManager.isInside();

    const wet = newSettings.weather === 'rain';
    this.materials.asphaltHighway.roughness = wet ? 0.22 : 0.84;
    this.materials.asphaltCity.roughness = wet ? 0.26 : 0.88;
  }

  public rotateCamera(deltaX: number, deltaY: number): void {
    const s = this.settings.sensitivity;
    const overallScale = 0.25 + (s.overall / 100) * 1.5;
    const horizScale = 0.25 + (s.horizontal / 100) * 1.5;
    const vertScale = 0.25 + (s.vertical / 100) * 1.5;

    this.cameraYaw -= deltaX * 0.0046 * overallScale * horizScale;
    this.cameraPitch = THREE.MathUtils.clamp(
      this.cameraPitch + deltaY * 0.0038 * overallScale * vertScale,
      -0.25,
      1.12
    );
  }

  public triggerJump(): void {
    this.controls.jumpPressed = true;
  }

  public toggleCrouch(): void {
    this.controls.crouch = !this.controls.crouch;
  }

  public toggleHeadlights(): void {
    if (!this.activeVehicle) return;
    this.activeVehicle.headlightsOn = !this.activeVehicle.headlightsOn;
    this.syncVehicleLights(this.activeVehicle);
  }

  public playHorn(): void {
    this.audio.unlock();
    this.audio.playHorn();
  }

  public captureScreenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.72);
  }

  public findNearbyDoor(): InteriorDoorDef | null {
    if (this.activeVehicle || this.interiorManager.isInside()) return null;
    for (const d of INTERIOR_DOORS) {
      if (Math.hypot(this.playerX - d.x, this.playerZ - d.z) <= 5.5) {
        return d;
      }
    }
    return null;
  }

  public enterDoor(door: InteriorDoorDef): void {
    if (this.activeVehicle) this.exitVehicle();
    const decor = door.propertyId ? this.getPropertyDecor(door.propertyId) : undefined;
    const info = this.interiorManager.enter(door, decor);

    this.world.setExteriorVisible(false);
    this.npcManager.setVisible(false);
    this.rainPoints.visible = false;
    this.beaconGroup.visible = false;
    this.playerVehicles.forEach((v) => {
      v.root.visible = false;
    });

    this.playerX = info.spawnX;
    this.playerY = info.spawnY;
    this.playerZ = info.spawnZ;
    this.playerVelY = 0;
    this.playerYaw = Math.PI;
    this.cameraYaw = Math.PI;
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.audio.playDoorChime();
    this.showBanner(`Entered ${door.name}`, 'Walk around inside or press Exit Door', 'info');
  }

  public exitInteriorIfAny(): boolean {
    const info = this.interiorManager.getActiveInfo();
    if (!info) return false;
    const door = info.door;
    this.interiorManager.clear();

    this.world.setExteriorVisible(true);
    this.npcManager.setVisible(true);
    this.rainPoints.visible = this.settings.weather === 'rain';
    this.playerVehicles.forEach((v) => {
      v.root.visible = true;
    });

    this.playerX = door.x;
    this.playerZ = door.z + 3.8;
    this.playerY = getGroundHeight(this.playerX, this.playerZ);
    this.playerVelY = 0;
    this.playerYaw = 0;
    this.cameraYaw = 0;
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.audio.playDoorChime();
    return true;
  }

  public toggleDoor(): 'entered' | 'exited' | 'none' {
    if (this.interiorManager.isInside()) {
      this.exitInteriorIfAny();
      return 'exited';
    }
    const door = this.findNearbyDoor();
    if (door) {
      this.enterDoor(door);
      return 'entered';
    }
    return 'none';
  }

  public refreshCurrentInteriorDecor(decor: PropertyDecoration): void {
    const info = this.interiorManager.getActiveInfo();
    if (!info) return;
    this.interiorManager.enter(info.door, decor);
  }

  public healPlayer(amount = 100): void {
    this.health = Math.min(100, this.health + amount);
    this.stamina = 100;
    this.showBanner('Medical Care Complete', 'Health restored to 100%', 'success');
    this.audio.playMissionChime(true);
  }

  public setHealth(h: number): void {
    this.health = Math.max(0, Math.min(100, h));
  }

  public refillStamina(): void {
    this.stamina = 100;
  }

  public setWantedLevel(stars: number): void {
    this.emergencyAI.setWantedLevel(stars);
    if (stars === 0) {
      this.showBanner('Wanted Cleared', 'UP-112 pursuit called off', 'info');
    } else {
      this.showBanner(`Wanted Level: ${stars} Star${stars > 1 ? 's' : ''}`, 'UP-112 interceptors responding!', 'fail');
    }
  }

  public triggerFire(): void {
    this.exitInteriorIfAny();
    const pos = this.emergencyAI.triggerFireIncident(this.playerX, this.playerZ);
    this.setWaypoint(pos.x, pos.z, 'Active Fire Incident');
    this.showBanner('Fire Emergency!', 'Agni-Rakshak Fire Brigade dispatched', 'info');
  }

  public extinguishNearbyFireAction(): boolean {
    const did = this.emergencyAI.extinguishNearbyFire(this.playerX, this.playerZ);
    if (did) {
      this.onEventReward(850, 90, 'Fire Extinguished');
      this.showBanner('Fire Contained!', '+₹850 Heroic Rescue Reward', 'success');
      this.audio.playMissionChime(true);
    }
    return did;
  }

  public extinguishAllFires(): void {
    const n = this.emergencyAI.extinguishAllFires();
    if (n > 0) {
      this.showBanner('All Fires Extinguished', 'Purvanchal streets safe', 'success');
    }
  }

  public dispatchAmbulance(): void {
    this.exitInteriorIfAny();
    this.emergencyAI.dispatchAmbulance(this.playerX, this.playerZ);
    this.showBanner('108 Ambulance Dispatched', 'Medics en route to your location', 'info');
  }

  public dispatchFireEngine(): void {
    this.exitInteriorIfAny();
    this.emergencyAI.dispatchFireEngine(this.playerX, this.playerZ);
    this.showBanner('Fire Brigade En Route', 'Agni-Rakshak tender responding', 'info');
  }

  public summonCompanion(contact: ContactProfile): void {
    this.exitInteriorIfAny();
    this.emergencyAI.spawnCompanion(contact, this.playerX, this.playerZ);
    this.showBanner(`${contact.name} Joined You`, `${contact.role} is following nearby`, 'success');
    this.audio.playMissionChime(true);
  }

  public dismissCompanion(): void {
    this.emergencyAI.dismissCompanion();
    this.showBanner('Companion Departed', 'Returned safely home', 'info');
  }

  public toggleBuff(buff: 'super_jump' | 'super_sprint' | 'infinite_stamina' | 'traffic'): string {
    if (buff === 'super_jump') {
      this.superJump = !this.superJump;
      return `Super Jump ${this.superJump ? 'ON' : 'OFF'}`;
    }
    if (buff === 'super_sprint') {
      this.superSprint = !this.superSprint;
      return `Hyper Sprint ${this.superSprint ? 'ON' : 'OFF'}`;
    }
    if (buff === 'infinite_stamina') {
      this.infiniteStamina = !this.infiniteStamina;
      if (this.infiniteStamina) this.stamina = 100;
      return `Infinite Stamina ${this.infiniteStamina ? 'ON' : 'OFF'}`;
    }
    const next = !this.npcManager.isTrafficEnabled();
    this.npcManager.setTrafficEnabled(next);
    return `AI Traffic ${next ? 'ON' : 'OFF'}`;
  }

  public setMusicTrack(track: number): void {
    this.audio.unlock();
    this.audio.setMusicTrack(track);
  }

  public fastTravel(x: number, z: number): void {
    this.exitInteriorIfAny();
    if (this.activeVehicle) {
      this.activeVehicle.x = x;
      this.activeVehicle.z = z;
      this.activeVehicle.y = getGroundHeight(x, z);
      this.activeVehicle.speed = 0;
      this.activeVehicle.root.position.set(x, this.activeVehicle.y, z);
      this.playerX = x;
      this.playerY = this.activeVehicle.y;
      this.playerZ = z;
    } else {
      this.playerX = x;
      this.playerZ = z;
      this.playerY = getGroundHeight(x, z);
      this.playerVelY = 0;
      this.playerChar.root.position.set(x, this.playerY, z);
    }
  }

  public setWaypoint(x: number, z: number, label: string): void {
    this.waypoint = { x, z, label };
  }

  public clearWaypoint(): void {
    this.waypoint = null;
  }

  public startMission(missionId: string): void {
    this.exitInteriorIfAny();
    const def = MISSIONS.find((m) => m.id === missionId);
    if (!def) return;
    this.activeMission = {
      def,
      stepIndex: 0,
      timeRemaining: def.timeLimitSec ?? null,
    };

    const firstStep = def.steps[0];
    const dist = Math.hypot(this.playerX - firstStep.x, this.playerZ - firstStep.z);
    if (dist > 320) {
      this.fastTravel(firstStep.x + 28, firstStep.z + 28);
    }

    if (def.suggestedModelId && !this.activeVehicle) {
      this.spawnPersonalGarageVehicle(
        def.suggestedModelId,
        this.playerX + 6,
        this.playerZ + 6,
        this.playerYaw
      );
    }

    this.showBanner(def.title, firstStep.label, 'info');
    this.audio.playMissionChime(true);
  }

  public cancelMission(): void {
    this.activeMission = null;
  }

  public showBanner(
    title: string,
    subtitle: string,
    type: 'success' | 'fail' | 'info'
  ): void {
    this.missionBanner = { title, subtitle, type };
    this.bannerTimer = 4.2;
  }

  public toggleEnterExitVehicle(): void {
    if (this.interiorManager.isInside()) return;
    if (this.activeVehicle) {
      this.exitVehicle();
      return;
    }
    const nearest = this.findNearestVehicle(7.5);
    if (nearest) {
      this.enterVehicle(nearest);
    }
  }

  private findNearestVehicle(maxDist: number): VehicleInstance | null {
    let best: VehicleInstance | null = null;
    let bestDist = maxDist;
    const all: VehicleInstance[] = [
      ...Array.from(this.playerVehicles.values()),
      ...this.npcManager.getAllEnterableVehicles(),
    ];
    for (const v of all) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private enterVehicle(veh: VehicleInstance): void {
    this.activeVehicle = veh;
    this.vehTransitionTimer = 0.36;
    veh.speed = 0;
    const isNight =
      this.settings.timeOfDay < 6.2 || this.settings.timeOfDay > 18.2;
    veh.headlightsOn = isNight;
    this.syncVehicleLights(veh);

    if (veh.spec.type === 'motorcycle') {
      this.playerChar.root.visible = true;
      veh.bodyGroup.add(this.playerChar.root);
      this.playerChar.root.position.set(0, 0.08, -0.2);
      this.playerChar.root.rotation.set(0, 0, 0);
    } else {
      this.playerChar.root.visible = false;
    }

    this.cameraYaw = veh.yaw;
    this.cameraPitch = 0.25;
  }

  private exitVehicle(): void {
    if (!this.activeVehicle) return;
    const veh = this.activeVehicle;
    this.vehTransitionTimer = 0.32;

    if (veh.spec.type === 'motorcycle') {
      this.scene.add(this.playerChar.root);
    }
    this.playerChar.root.visible = true;

    const sideX = -Math.cos(veh.yaw) * (veh.spec.width * 0.75 + 0.9);
    const sideZ = Math.sin(veh.yaw) * (veh.spec.width * 0.75 + 0.9);
    this.playerX = veh.x + sideX;
    this.playerZ = veh.z + sideZ;
    this.playerY = getGroundHeight(this.playerX, this.playerZ);
    this.playerVelY = 0;
    this.playerYaw = veh.yaw;
    this.cameraYaw = veh.yaw;
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerChar.root.rotation.y = this.playerYaw;

    veh.speed = 0;
    this.activeVehicle = null;
  }

  private syncVehicleLights(veh: VehicleInstance): void {
    const on = veh.headlightsOn;
    veh.headlightMat.emissiveIntensity = on ? 2.2 : 0.2;
    if (veh.headlightBeam) {
      veh.headlightBeam.intensity = on ? 4.5 : 0;
    }
    if (veh.headlightGlowMesh) {
      veh.headlightGlowMesh.visible = on;
    }
  }

  private resolveBuildingCollision(
    x: number,
    z: number,
    radius: number,
    entityY: number
  ): { x: number; z: number; collided: boolean } {
    let rx = x;
    let rz = z;
    let collided = false;
    const inside = this.interiorManager.getActiveInfo();
    const cols: BuildingCollider[] = inside ? inside.colliders : this.world.colliders;
    const baseEntityY = inside ? entityY - INTERIOR_ORIGIN_Y : entityY;

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (baseEntityY > c.maxY - 0.5) continue;
      if (
        rx + radius > c.minX &&
        rx - radius < c.maxX &&
        rz + radius > c.minZ &&
        rz - radius < c.maxZ
      ) {
        const penLeft = rx + radius - c.minX;
        const penRight = c.maxX - (rx - radius);
        const penTop = rz + radius - c.minZ;
        const penBottom = c.maxZ - (rz - radius);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) rx = c.minX - radius;
        else if (minPen === penRight) rx = c.maxX + radius;
        else if (minPen === penTop) rz = c.minZ - radius;
        else rz = c.maxZ + radius;
        collided = true;
      }
    }

    if (!inside) {
      rx = THREE.MathUtils.clamp(rx, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      rz = THREE.MathUtils.clamp(rz, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
    }
    return { x: rx, z: rz, collided };
  }

  private updatePlayerOnFoot(dt: number): void {
    const inside = this.interiorManager.isInside();
    const turnSens = this.settings.sensitivity.characterTurn;
    const turnLambda = 4 + (turnSens / 100) * 18;
    const prevYaw = this.playerYaw;
    this.playerYaw = dampAngle(this.playerYaw, this.cameraYaw, turnLambda, dt);
    let diffYaw = ((this.playerYaw - prevYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
    const turnRate = THREE.MathUtils.clamp(diffYaw / Math.max(dt, 0.008), -6, 6);

    const fwdX = Math.sin(this.cameraYaw);
    const fwdZ = Math.cos(this.cameraYaw);
    const rightX = -Math.cos(this.cameraYaw);
    const rightZ = Math.sin(this.cameraYaw);

    const mx = this.controls.moveX;
    const my = this.controls.moveY;
    const inputMag = Math.min(1, Math.hypot(mx, my));

    const wantsSprint =
      this.controls.sprint &&
      inputMag > 0.2 &&
      !this.controls.crouch &&
      (this.infiniteStamina || this.stamina > 3);
    if (this.infiniteStamina) {
      this.stamina = 100;
    } else if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 18 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 14 * dt);
    }

    const sprintMult = this.superSprint ? 1.85 : 1.0;
    const maxSpeed = this.controls.crouch
      ? 2.8
      : wantsSprint
        ? 9.2 * sprintMult
        : inputMag > 0.65
          ? 5.6
          : 2.9;

    const dirX = fwdX * my + rightX * mx;
    const dirZ = fwdZ * my + rightZ * mx;
    const dirLen = Math.hypot(dirX, dirZ);

    let horizontalSpeed = 0;
    if (dirLen > 0.05) {
      horizontalSpeed = maxSpeed * inputMag;
      const nx = this.playerX + (dirX / dirLen) * horizontalSpeed * dt;
      const nz = this.playerZ + (dirZ / dirLen) * horizontalSpeed * dt;

      const nextGround = inside ? INTERIOR_ORIGIN_Y : getGroundHeight(nx, nz);
      if (inside || nextGround > -0.65) {
        const res = this.resolveBuildingCollision(nx, nz, 0.45, this.playerY);
        this.playerX = res.x;
        this.playerZ = res.z;
      }
    }

    const groundY = inside ? INTERIOR_ORIGIN_Y : getGroundHeight(this.playerX, this.playerZ);
    if (this.controls.jumpPressed && this.isGrounded) {
      this.playerVelY = this.superJump ? 13.8 : 7.4;
      this.isGrounded = false;
      this.controls.crouch = false;
    }
    this.controls.jumpPressed = false;

    this.playerVelY -= 20 * dt;
    this.playerY += this.playerVelY * dt;
    if (this.playerY <= groundY) {
      this.playerY = groundY;
      this.playerVelY = 0;
      this.isGrounded = true;
    }

    this.playerChar.root.visible = this.settings.cameraViewMode === 'third_person';
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerChar.root.rotation.y = this.playerYaw;

    this.playerChar.updateAnimation(dt, {
      speed: horizontalSpeed,
      isSprinting: wantsSprint,
      isCrouching: this.controls.crouch,
      isAirborne: !this.isGrounded,
      isRidingMoto: false,
      steerAngle: 0,
      strafeRatio: mx,
      forwardRatio: my,
      turnRate,
    });

    const sirenKind = this.emergencyAI.hasActiveEmergencySiren(this.playerX, this.playerZ);
    this.audio.update(
      dt,
      false,
      0,
      false,
      !inside && this.settings.weather === 'rain',
      horizontalSpeed > 0.4 && this.isGrounded,
      wantsSprint,
      52,
      sirenKind
    );
  }

  private updateVehiclePhysics(dt: number): void {
    const veh = this.activeVehicle;
    if (!veh) return;

    const spec = veh.spec;
    const upgradeMult = 1 + (veh.engineLevel - 1) * 0.14;
    const healthPerf = veh.vehicleHealth < 25 ? 0.65 : 1.0;
    const maxFwd = spec.maxSpeed * upgradeMult * healthPerf;
    const accel = spec.acceleration * upgradeMult;

    if (this.controls.throttle > 0.05) {
      veh.speed += accel * this.controls.throttle * dt;
    } else if (this.controls.brakeReverse > 0.05) {
      if (veh.speed > 1.5) {
        veh.speed -= spec.braking * this.controls.brakeReverse * dt;
      } else {
        veh.speed -= accel * 0.55 * this.controls.brakeReverse * dt;
      }
    } else {
      veh.speed *= Math.exp(-1.2 * dt);
    }

    if (this.controls.handbrake) {
      veh.speed *= Math.exp(-4.5 * dt);
      if (Math.abs(veh.speed) > 10) {
        this.audio.playTireScreech(Math.abs(veh.speed) / maxFwd);
      }
    }

    veh.speed = THREE.MathUtils.clamp(veh.speed, -14, maxFwd);

    veh.taillightMat.emissiveIntensity =
      this.controls.brakeReverse > 0.05 || this.controls.handbrake ? 2.4 : 0.35;

    // Emergency roof lightbar flash when sirens active
    if (veh.sirensOn) {
      const flash = Math.floor(performance.now() * 0.008) % 2 === 0;
      if (veh.emergencyRedMat) veh.emergencyRedMat.emissiveIntensity = flash ? 2.4 : 0.25;
      if (veh.emergencyBlueMat) veh.emergencyBlueMat.emissiveIntensity = !flash ? 2.4 : 0.25;
    }

    const steerSens = 0.45 + (this.settings.sensitivity.vehicleSteer / 100) * 1.1;
    const targetSteer = -this.controls.steer * 0.52;
    veh.steerAngle = THREE.MathUtils.damp(
      veh.steerAngle,
      targetSteer,
      7 + steerSens * 6,
      dt
    );

    if (veh.steeringWheelPivot) {
      if (spec.type === 'motorcycle') {
        veh.steeringWheelPivot.rotation.y = veh.steerAngle * 0.7;
      } else {
        veh.steeringWheelPivot.rotation.z = veh.steerAngle * 2.2;
      }
    }

    const speedFactor = THREE.MathUtils.clamp(Math.abs(veh.speed) / 8, 0, 1);
    const reverseSign = veh.speed >= 0 ? 1 : -1;
    veh.yaw +=
      veh.steerAngle *
      spec.turnSpeed *
      veh.model.tireGrip *
      steerSens *
      speedFactor *
      reverseSign *
      dt;

    if (Math.abs(veh.speed) > 16 && Math.abs(veh.steerAngle) > 0.38) {
      this.audio.playTireScreech(0.45);
    }

    if (Math.abs(veh.speed) > 3.5 && this.settings.cameraViewMode === 'third_person') {
      this.cameraYaw = dampAngle(this.cameraYaw, veh.yaw, 2.2, dt);
    }

    const nx = veh.x + Math.sin(veh.yaw) * veh.speed * dt;
    const nz = veh.z + Math.cos(veh.yaw) * veh.speed * dt;

    const nextGround = getGroundHeight(nx, nz);
    if (nextGround > -0.75) {
      const res = this.resolveBuildingCollision(
        nx,
        nz,
        spec.width * 0.52,
        veh.y
      );
      if (res.collided) {
        const impact = Math.abs(veh.speed);
        if (impact > 9) {
          this.audio.playCrash(Math.min(1, impact / 35));
          veh.vehicleHealth = Math.max(10, veh.vehicleHealth - impact * 0.45);
          if (impact > 22) {
            this.health = Math.max(15, this.health - 6);
          }
          if (impact > 28 && this.emergencyAI.wantedLevel < 2) {
            this.emergencyAI.addCrimeHeat(1);
          }
        }
        veh.speed *= -0.25;
      }
      veh.x = res.x;
      veh.z = res.z;
    } else {
      veh.speed *= -0.35;
    }

    const groundNow = getGroundHeight(veh.x, veh.z);
    const groundAhead = getGroundHeight(
      veh.x + Math.sin(veh.yaw) * 1.8,
      veh.z + Math.cos(veh.yaw) * 1.8
    );
    const slopePitch = Math.atan2(groundNow - groundAhead, 1.8);

    veh.y = THREE.MathUtils.damp(veh.y, groundNow, 18, dt);
    veh.root.position.set(veh.x, veh.y, veh.z);
    veh.root.rotation.y = veh.yaw;
    veh.bodyGroup.rotation.x = THREE.MathUtils.damp(
      veh.bodyGroup.rotation.x,
      slopePitch,
      10 * veh.model.suspensionStiffness,
      dt
    );
    const leanAmount =
      spec.type === 'motorcycle'
        ? -veh.steerAngle * speedFactor * 0.55
        : veh.steerAngle * speedFactor * 0.08;
    veh.bodyGroup.rotation.z = THREE.MathUtils.damp(
      veh.bodyGroup.rotation.z,
      leanAmount,
      9,
      dt
    );

    for (const pivot of veh.frontSteerPivots) {
      pivot.rotation.y = veh.steerAngle * 0.7;
    }
    for (const w of veh.wheels) {
      w.rotation.x += (veh.speed * dt) / 0.36;
    }

    this.playerX = veh.x;
    this.playerY = veh.y;
    this.playerZ = veh.z;
    this.playerYaw = veh.yaw;

    if (spec.type === 'motorcycle') {
      this.playerChar.root.visible = this.settings.cameraViewMode === 'third_person';
      this.playerChar.updateAnimation(dt, {
        speed: Math.abs(veh.speed),
        isSprinting: false,
        isCrouching: false,
        isAirborne: false,
        isRidingMoto: true,
        steerAngle: veh.steerAngle,
        strafeRatio: 0,
        forwardRatio: 1,
        turnRate: veh.steerAngle * 2,
      });
    }

    const targetFov = 62 + Math.min(14, (Math.abs(veh.speed) / maxFwd) * 14);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    const activeSiren = veh.sirensOn
      ? veh.model.isEmergency || 'police'
      : this.emergencyAI.hasActiveEmergencySiren(veh.x, veh.z);

    this.audio.update(
      dt,
      true,
      veh.speed,
      this.controls.throttle > 0.1,
      this.settings.weather === 'rain',
      false,
      false,
      veh.model.enginePitchHz,
      activeSiren
    );
  }

  private updateCamera(dt: number): void {
    if (this.isMenuPreviewMode) {
      this.menuOrbitAngle += dt * 0.16;
      const focusX = 0;
      const focusY = 18;
      const focusZ = -410;
      const radius = 155;
      this.camera.position.set(
        focusX + Math.sin(this.menuOrbitAngle) * radius,
        46,
        focusZ + Math.cos(this.menuOrbitAngle) * radius
      );
      this.camera.lookAt(focusX, focusY, focusZ);
      return;
    }

    const inVeh = this.activeVehicle !== null;
    const inside = this.interiorManager.isInside();

    // 1st-person cockpit / eye-level camera view
    if (this.settings.cameraViewMode === 'first_person') {
      if (inVeh && this.activeVehicle) {
        const veh = this.activeVehicle;
        const eyeLocal = veh.driverEyeLocal.clone();
        eyeLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), veh.yaw);
        this.camera.position.set(
          veh.x + eyeLocal.x,
          veh.y + eyeLocal.y,
          veh.z + eyeLocal.z
        );
        const lookYaw = veh.yaw + (this.cameraYaw - veh.yaw) * 0.35;
        this.camTargetVec.set(
          this.camera.position.x + Math.sin(lookYaw) * 18,
          this.camera.position.y - Math.sin(this.cameraPitch) * 6,
          this.camera.position.z + Math.cos(lookYaw) * 18
        );
        this.camera.lookAt(this.camTargetVec);
      } else {
        const eyeY = this.playerY + (this.controls.crouch ? 1.1 : 1.66);
        this.camera.position.set(this.playerX, eyeY, this.playerZ);
        this.camTargetVec.set(
          this.playerX + Math.sin(this.cameraYaw) * 16,
          eyeY - Math.sin(this.cameraPitch) * 10,
          this.playerZ + Math.cos(this.cameraYaw) * 16
        );
        this.camera.lookAt(this.camTargetVec);
      }
      return;
    }

    const baseDist = inVeh
      ? Math.max(6.2, this.activeVehicle!.spec.length * 1.45)
      : inside
        ? 3.2
        : 4.5;
    const pivotHeight = inVeh
      ? this.activeVehicle!.spec.height * 0.85 + 0.55
      : this.controls.crouch
        ? 1.15
        : 1.58;

    const targetX = this.playerX;
    const targetY = this.playerY + pivotHeight;
    const targetZ = this.playerZ;

    const shoulder = inVeh ? 0 : 0.45;
    const rightX = -Math.cos(this.cameraYaw);
    const rightZ = Math.sin(this.cameraYaw);
    const pivotX = targetX + rightX * shoulder;
    const pivotZ = targetZ + rightZ * shoulder;

    const horizDist = Math.cos(this.cameraPitch) * baseDist;
    const vertDist = Math.sin(this.cameraPitch) * baseDist;

    const dirX = -Math.sin(this.cameraYaw) * horizDist;
    const dirZ = -Math.cos(this.cameraYaw) * horizDist;

    const interiorInfo = this.interiorManager.getActiveInfo();
    const cols = interiorInfo ? interiorInfo.colliders : this.world.colliders;

    let safeDistRatio = 1.0;
    const steps = 10;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = pivotX + dirX * t;
      const sy = targetY + vertDist * t;
      const sz = pivotZ + dirZ * t;

      const gh = interiorInfo ? INTERIOR_ORIGIN_Y : getGroundHeight(sx, sz);
      if (sy < gh + 0.45) {
        safeDistRatio = Math.min(safeDistRatio, Math.max(0.24, (s - 0.5) / steps));
        break;
      }

      const relY = interiorInfo ? sy - INTERIOR_ORIGIN_Y : sy;
      let hitBuilding = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (
          sx >= c.minX - 0.35 &&
          sx <= c.maxX + 0.35 &&
          sz >= c.minZ - 0.35 &&
          sz <= c.maxZ + 0.35 &&
          relY <= c.maxY + 0.35
        ) {
          hitBuilding = true;
          break;
        }
      }
      if (hitBuilding) {
        safeDistRatio = Math.min(safeDistRatio, Math.max(0.24, (s - 0.8) / steps));
        break;
      }
    }

    const desiredDist = baseDist * safeDistRatio;
    this.currentCamDist = THREE.MathUtils.damp(
      this.currentCamDist,
      desiredDist,
      desiredDist < this.currentCamDist ? 18 : 7,
      dt
    );

    const scale = this.currentCamDist / baseDist;
    const finalX = pivotX + dirX * scale;
    const minGroundY = interiorInfo
      ? INTERIOR_ORIGIN_Y + 0.45
      : getGroundHeight(pivotX + dirX * scale, pivotZ + dirZ * scale) + 0.45;
    const finalY = Math.max(minGroundY, targetY + vertDist * scale);
    const finalZ = pivotZ + dirZ * scale;

    this.camPosVec.set(finalX, finalY, finalZ);
    this.camTargetVec.set(pivotX, targetY, pivotZ);

    if (this.vehTransitionTimer > 0) {
      this.vehTransitionTimer = Math.max(0, this.vehTransitionTimer - dt);
    }
    const baseFollowLambda =
      22 - (this.settings.sensitivity.cameraFollowSmoothness / 100) * 14;
    const followLambda =
      this.vehTransitionTimer > 0 ? Math.min(baseFollowLambda, 7.5) : baseFollowLambda;

    this.camera.position.lerp(this.camPosVec, 1 - Math.exp(-followLambda * dt));
    this.camera.lookAt(this.camTargetVec);

    if (!inVeh && Math.abs(this.camera.fov - 62) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 62, 8, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateAtmosphere(dt: number): void {
    if (this.settings.autoCycleTime && !this.isMenuPreviewMode) {
      this.settings.timeOfDay = (this.settings.timeOfDay + dt * 0.08) % 24;
    }

    const inside = this.interiorManager.isInside();
    const h = this.settings.timeOfDay;
    const w = this.settings.weather;
    const weatherDim = w === 'rain' ? 0.66 : w === 'cloudy' ? 0.78 : w === 'fog' ? 0.74 : 1.0;

    const sunAngle = ((h - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunHoriz = Math.cos(sunAngle);
    const isNight = sunElev < -0.04;

    const sunX = sunHoriz * 140;
    const sunY = Math.max(18, Math.abs(sunElev) * 160);
    const sunZ = 65;

    this.sunLight.position.set(
      this.playerX + sunX,
      sunY,
      this.playerZ + sunZ
    );
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.world.skyUniforms.uSunDir.value.set(sunHoriz, Math.max(-0.15, sunElev), 0.35).normalize();

    if (inside) {
      this.skyColor.set('#0F172A');
      this.fogColor.set('#0F172A');
      this.hemiLight.intensity = 0.65;
      this.sunLight.intensity = 0.25;
    } else if ((w === 'rain' || w === 'cloudy' || w === 'fog') && !isNight) {
      const cSky = w === 'fog' ? '#B9C4CE' : w === 'cloudy' ? '#798EA2' : '#5C6C7D';
      const cTop = w === 'fog' ? '#94A3B8' : w === 'cloudy' ? '#475569' : '#3A4756';
      this.skyColor.set(cSky);
      this.fogColor.set(cSky);
      this.sunLight.intensity = w === 'cloudy' ? 1.02 : 0.74;
      this.hemiLight.intensity = 0.68;
      this.world.skyUniforms.uTopColor.value.set(cTop);
      this.world.skyUniforms.uHorizonColor.value.set(cSky);
      this.world.skyUniforms.uSunColor.value.set('#CBD5E1');
      this.world.skyUniforms.uStarVisibility.value = 0;
      this.world.cloudMat.color.set(w === 'cloudy' ? '#94A3B8' : '#64748B');
    } else if (isNight) {
      this.skyColor.set('#0B1120');
      this.fogColor.set('#0F172A');
      this.sunLight.color.set('#93C5FD');
      this.sunLight.intensity = 0.45;
      this.hemiLight.color.set('#1E293B');
      this.hemiLight.groundColor.set('#090D16');
      this.hemiLight.intensity = 0.48;
      this.world.skyUniforms.uTopColor.value.set('#060913');
      this.world.skyUniforms.uHorizonColor.value.set('#142038');
      this.world.skyUniforms.uSunColor.value.set('#93C5FD');
      this.world.skyUniforms.uStarVisibility.value = w === 'clear' ? 0.95 : 0.15;
      this.world.cloudMat.color.set('#1E293B');
    } else if (sunElev < 0.25) {
      this.skyColor.set('#E2955B');
      this.fogColor.set('#D98B5F');
      this.sunLight.color.set('#FDBA74');
      this.sunLight.intensity = 1.28 * weatherDim;
      this.hemiLight.color.set('#FDE68A');
      this.hemiLight.groundColor.set('#5B4636');
      this.hemiLight.intensity = 0.7;
      this.world.skyUniforms.uTopColor.value.set('#3B4D7A');
      this.world.skyUniforms.uHorizonColor.value.set('#F4A261');
      this.world.skyUniforms.uSunColor.value.set('#FFD166');
      this.world.skyUniforms.uStarVisibility.value = 0.15;
      this.world.cloudMat.color.set('#FED7AA');
    } else {
      this.skyColor.set('#7EC4EC');
      this.fogColor.set('#B4D8EE');
      this.sunLight.color.set('#FFF4DC');
      this.sunLight.intensity = 1.65 * weatherDim;
      this.hemiLight.color.set('#9BD4FF');
      this.hemiLight.groundColor.set('#4D5A3D');
      this.hemiLight.intensity = 0.76;
      this.world.skyUniforms.uTopColor.value.set('#2B6CB0');
      this.world.skyUniforms.uHorizonColor.value.set('#BFE3F7');
      this.world.skyUniforms.uSunColor.value.set('#FFF7D6');
      this.world.skyUniforms.uStarVisibility.value = 0;
      this.world.cloudMat.color.set('#F8FAFC');
    }

    (this.scene.background as THREE.Color).copy(this.skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.fogColor);
      this.scene.fog.density = inside
        ? 0.0002
        : w === 'fog'
          ? 0.0052
          : w === 'rain'
            ? 0.0024
            : w === 'cloudy'
              ? 0.0014
              : isNight
                ? 0.0013
                : 0.0009;
    }

    const cloudsVisible = !inside && this.getEffectiveGraphicsQuality() !== 'low';
    this.world.updateSkyAndClouds(dt, this.playerX, this.playerZ, cloudsVisible);

    const nightStrength = isNight ? 1.0 : sunElev < 0.15 ? 0.55 : 0.0;
    this.world.streetlampBulbMat.emissiveIntensity = nightStrength * 2.2;
    this.world.templeGlowMat.emissiveIntensity = 0.25 + nightStrength * 1.9;
    for (const mat of this.materials.buildingEmissiveWindows) {
      mat.emissiveIntensity = nightStrength * 0.95;
    }

    this.materials.waterUniforms.uTime.value += dt;

    if (this.rainPoints.visible) {
      const pos = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.maxRainCount; i++) {
        let y = pos.getY(i) - 38 * dt;
        if (y < 0) y = 32 + Math.random() * 4;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      this.rainPoints.position.set(this.playerX, this.playerY, this.playerZ);
    }
  }

  private updateMissionsAndBeacons(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.missionBanner = null;
      }
    }

    if (this.interiorManager.isInside()) {
      this.beaconGroup.visible = false;
      return;
    }

    let targetX: number | null = null;
    let targetZ: number | null = null;

    if (this.activeMission) {
      const step = this.activeMission.def.steps[this.activeMission.stepIndex];
      targetX = step.x;
      targetZ = step.z;

      if (this.activeMission.timeRemaining !== null) {
        this.activeMission.timeRemaining -= dt;
        if (this.activeMission.timeRemaining <= 0) {
          this.showBanner('Time Expired', this.activeMission.def.title, 'fail');
          this.audio.playMissionChime(false);
          this.activeMission = null;
        }
      }

      if (this.activeMission) {
        const dist = Math.hypot(this.playerX - step.x, this.playerZ - step.z);
        const onFootOk = !step.requireOnFoot || !this.activeVehicle;
        if (dist <= step.radius && onFootOk) {
          this.activeMission.stepIndex++;
          if (this.activeMission.stepIndex >= this.activeMission.def.steps.length) {
            const rewardCash = this.activeMission.def.rewardCash;
            const rewardRep = this.activeMission.def.rewardRespect;
            this.showBanner(
              'Mission Complete',
              `${this.activeMission.def.title} · +₹${rewardCash}`,
              'success'
            );
            this.audio.playMissionChime(true);
            this.onMissionReward(
              rewardCash,
              rewardRep,
              this.activeMission.def.id
            );
            this.activeMission = null;
          } else {
            const nextStep = this.activeMission.def.steps[this.activeMission.stepIndex];
            this.showBanner('Objective Updated', nextStep.label, 'info');
            this.audio.playMissionChime(true);
          }
        }
      }
    } else if (this.waypoint) {
      targetX = this.waypoint.x;
      targetZ = this.waypoint.z;
      if (Math.hypot(this.playerX - targetX, this.playerZ - targetZ) < 16) {
        this.waypoint = null;
      }
    }

    if (targetX !== null && targetZ !== null) {
      this.beaconGroup.visible = true;
      this.beaconGroup.position.set(
        targetX,
        getGroundHeight(targetX, targetZ),
        targetZ
      );
      const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.14;
      this.beaconRing.scale.set(pulse, pulse, 1);
    } else {
      this.beaconGroup.visible = false;
    }
  }

  private emitHudState(): void {
    const inside = this.interiorManager.getActiveInfo();
    const { city, district } = inside
      ? { city: null, district: inside.door.name }
      : getCityAtPosition(this.playerX, this.playerZ);

    const nearestVeh =
      this.activeVehicle || inside ? null : this.findNearestVehicle(7.5);
    const nearbyDoor = this.findNearbyDoor();

    let nearbyShopType: GameHudState['nearbyShopType'] = null;
    let nearbyShopName: string | null = null;

    if (inside && inside.station) {
      const sd = Math.hypot(this.playerX - inside.station.x, this.playerZ - inside.station.z);
      if (sd <= 3.6) {
        const k = inside.station.kind;
        if (k === 'heal') nearbyShopType = 'hospital';
        else if (k === 'bail') nearbyShopType = 'police';
        else if (k === 'decor') nearbyShopType = 'property';
        else nearbyShopType = k;
        nearbyShopName = inside.station.label;
      }
    } else if (!inside) {
      for (const trig of this.world.shopTriggers) {
        if (Math.hypot(this.playerX - trig.x, this.playerZ - trig.z) <= trig.radius) {
          nearbyShopType = trig.type;
          nearbyShopName = trig.name;
          break;
        }
      }
    }

    let activeMissionHud: GameHudState['activeMission'] = null;
    if (this.activeMission) {
      const step = this.activeMission.def.steps[this.activeMission.stepIndex];
      activeMissionHud = {
        id: this.activeMission.def.id,
        title: this.activeMission.def.title,
        stepIndex: this.activeMission.stepIndex,
        totalSteps: this.activeMission.def.steps.length,
        stepLabel: step.label,
        targetX: step.x,
        targetZ: step.z,
        distanceM: Math.round(Math.hypot(this.playerX - step.x, this.playerZ - step.z)),
        timeRemainingSec:
          this.activeMission.timeRemaining !== null
            ? Math.max(0, Math.ceil(this.activeMission.timeRemaining))
            : null,
      };
    }

    const headingDeg =
      (((this.cameraYaw * 180) / Math.PI) % 360 + 360) % 360;

    const trafficDots = inside
      ? []
      : [
          ...this.npcManager.getNearbyDots(this.playerX, this.playerZ, 130),
          ...this.emergencyAI.getEmergencyDots(this.playerX, this.playerZ, 130),
        ];

    this.onHudUpdate({
      ready: true,
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      headingDeg,
      currentCityName: inside ? inside.door.city.toUpperCase() : city ? city.name : 'Purvanchal Highway',
      currentDistrict: district,
      health: Math.round(this.health),
      wantedLevel: this.emergencyAI.wantedLevel,
      activeFireDistanceM: this.lastFireStatus.nearestFireDist,
      nearFireSpot: this.lastFireStatus.nearFireSpot,
      activeCompanionName: this.emergencyAI.getActiveCompanionName(),
      currentInterior: inside
        ? {
            id: inside.door.id,
            name: inside.door.name,
            kind: inside.door.kind,
            propertyId: inside.door.propertyId,
          }
        : null,
      nearbyDoor,
      inVehicle: this.activeVehicle !== null,
      vehicleModelId: this.activeVehicle?.model.id ?? null,
      vehicleType: this.activeVehicle?.spec.type ?? null,
      vehicleName: this.activeVehicle?.model.name ?? '',
      vehicleHealth: this.activeVehicle ? Math.round(this.activeVehicle.vehicleHealth) : 100,
      sirensOn: this.activeVehicle?.sirensOn ?? false,
      isEmergencyVehicle: Boolean(this.activeVehicle?.model.isEmergency),
      speedKmh: this.activeVehicle
        ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6)
        : 0,
      headlightsOn: this.activeVehicle?.headlightsOn ?? false,
      nearbyVehicleName: nearestVeh ? nearestVeh.model.name : null,
      nearbyShopType,
      nearbyShopName,
      isCrouching: this.controls.crouch,
      isSprinting: this.controls.sprint,
      stamina: Math.round(this.stamina),
      fps: this.currentFps,
      timeOfDay: this.settings.timeOfDay,
      weather: this.settings.weather,
      cameraViewMode: this.settings.cameraViewMode,
      activeMission: activeMissionHud,
      missionBanner: this.missionBanner,
      waypoint: this.waypoint,
      nearbyTrafficDots: trafficDots,
      ultraSupported: this.ultraSupported,
    });
  }

  private lastFireStatus: { nearestFireDist: number | null; nearFireSpot: boolean } = {
    nearestFireDist: null,
    nearFireSpot: false,
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.fpsAcc += rawDt;
      this.fpsFrames++;
      if (this.fpsAcc >= 0.6) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsAcc);
        this.fpsAcc = 0;
        this.fpsFrames = 0;
      }

      if (!this.isMenuPreviewMode) {
        if (this.activeVehicle) {
          this.updateVehiclePhysics(dt);
        } else {
          this.updatePlayerOnFoot(dt);
        }
        this.updateMissionsAndBeacons(dt);

        const inside = this.interiorManager.isInside();
        this.lastFireStatus = this.emergencyAI.update(
          dt,
          this.playerX,
          this.playerZ,
          this.activeVehicle !== null,
          this.activeVehicle ? this.activeVehicle.speed : 0,
          inside,
          {
            onArrested: (px, pz) => {
              if (this.activeVehicle) this.exitVehicle();
              const polDoor =
                INTERIOR_DOORS.find((d) => d.kind === 'police_station') ||
                INTERIOR_DOORS[5];
              this.onEventReward(-500, 0, 'Police Bail Detention');
              if (polDoor) {
                this.enterDoor(polDoor);
              } else {
                this.fastTravel(px, pz);
              }
              this.showBanner('Detained by UP-112', '₹500 Bail Paid · Released at Kotwali HQ', 'fail');
            },
            onAmbulanceHeal: () => {
              this.healPlayer(100);
            },
            onFireExtinguished: () => {
              this.showBanner('Fire Extinguished', 'Agni Brigade cleared the blaze', 'info');
            },
            onFireAlert: (msg) => {
              this.showBanner('Emergency Dispatch', msg, 'info');
            },
          }
        );

        // Low-health auto 108 ambulance dispatch
        if (this.health <= 25 && !inside) {
          this.emergencyAI.dispatchAmbulance(this.playerX, this.playerZ);
        }
      }

      const quality = this.getEffectiveGraphicsQuality();
      const cullDist =
        quality === 'low'
          ? 540
          : quality === 'medium'
            ? 880
            : quality === 'high'
              ? 1350
              : 1650;

      const isNight =
        this.settings.timeOfDay < 6.2 || this.settings.timeOfDay > 18.2;

      if (!this.interiorManager.isInside()) {
        this.world.updateStreaming(this.playerX, this.playerZ, cullDist);
        this.npcManager.update(
          dt,
          this.playerX,
          this.playerZ,
          this.activeVehicle?.id ?? null,
          cullDist,
          isNight
        );
      }

      this.updateAtmosphere(dt);
      this.updateCamera(dt);

      this.renderer.render(this.scene, this.camera);

      this.hudTimer += dt;
      if (this.hudTimer >= 0.08) {
        this.hudTimer = 0;
        this.emitHudState();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.interiorManager.clear();
    this.playerChar.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
