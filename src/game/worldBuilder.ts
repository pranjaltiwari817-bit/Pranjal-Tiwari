import * as THREE from 'three';
import { WorldMaterialLibrary } from './materials';
import { BuildingCollider } from './types';
import {
  CITIES,
  FLYOVERS_AND_BRIDGES,
  getGroundHeight,
  INTERIOR_DOORS,
  LANDMARKS,
  PROPERTIES,
  RIVERS,
  ROAD_SEGMENTS,
} from './worldData';

interface StreamChunk {
  cx: number;
  cz: number;
  group: THREE.Group;
}

export interface WorldShopTrigger {
  type:
    | 'clothing'
    | 'garage'
    | 'restaurant'
    | 'petrol'
    | 'showroom'
    | 'hospital'
    | 'police'
    | 'fire'
    | 'property';
  name: string;
  x: number;
  z: number;
  radius: number;
}

export interface SkyDomeUniforms {
  uTopColor: { value: THREE.Color };
  uHorizonColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uStarVisibility: { value: number };
}

export interface BuiltWorld {
  worldRoot: THREE.Group;
  colliders: BuildingCollider[];
  shopTriggers: WorldShopTrigger[];
  streetlampBulbMat: THREE.MeshStandardMaterial;
  templeGlowMat: THREE.MeshStandardMaterial;
  skyUniforms: SkyDomeUniforms;
  cloudGroup: THREE.Group;
  cloudMat: THREE.MeshStandardMaterial;
  updateStreaming: (px: number, pz: number, cullDist: number) => void;
  updateSkyAndClouds: (
    dt: number,
    px: number,
    pz: number,
    cloudsVisible: boolean
  ) => void;
  setExteriorVisible: (visible: boolean) => void;
}

const CHUNK_SIZE = 500;

export function buildOpenWorld(
  scene: THREE.Scene,
  mats: WorldMaterialLibrary,
  isSoftwareGl: boolean
): BuiltWorld {
  const colliders: BuildingCollider[] = [];
  const shopTriggers: WorldShopTrigger[] = [];
  const chunks = new Map<string, StreamChunk>();
  const castShadows = !isSoftwareGl;
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  const getChunk = (x: number, z: number): THREE.Group => {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx}_${cz}`;
    let chunk = chunks.get(key);
    if (!chunk) {
      const group = new THREE.Group();
      worldRoot.add(group);
      chunk = {
        cx: cx * CHUNK_SIZE + CHUNK_SIZE * 0.5,
        cz: cz * CHUNK_SIZE + CHUNK_SIZE * 0.5,
        group,
      };
      chunks.set(key, chunk);
    }
    return chunk.group;
  };

  const addCollider = (x: number, z: number, w: number, d: number, h: number) => {
    colliders.push({
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      maxY: h,
    });
  };

  // 1. Continuous Open-World Terrain (extends far beyond playable zone)
  const terrainGeo = new THREE.PlaneGeometry(6800, 6800, 120, 120);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    let vy = getGroundHeight(vx, vz);
    // Do not raise terrain inside bridges/flyovers — terrain sits at base level under flyovers
    for (const r of RIVERS) {
      const dist = Math.abs(vz - r.zCenter);
      if (dist < r.halfWidth) {
        vy = -2.4 * Math.min(1, (1 - dist / r.halfWidth) * 2.5);
      }
    }
    if (vy > 0.05) {
      // Check if vy came from a flyover/bridge: if near any bridge, keep base terrain at 0
      for (const b of FLYOVERS_AND_BRIDGES) {
        const minX = Math.min(b.x1, b.x2) - b.width;
        const maxX = Math.max(b.x1, b.x2) + b.width;
        const minZ = Math.min(b.z1, b.z2) - b.width;
        const maxZ = Math.max(b.z1, b.z2) + b.width;
        if (vx >= minX && vx <= maxX && vz >= minZ && vz <= maxZ) {
          vy = b.isBridgeOverWater ? -2.2 : 0;
          break;
        }
      }
    }
    posAttr.setY(i, vy);
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, mats.grassTerrain);
  terrainMesh.receiveShadow = true;
  worldRoot.add(terrainMesh);

  // 2. Saryu & Gomti Rivers + Ayodhya Stone Ghats
  for (const river of RIVERS) {
    const waterGeo = new THREE.PlaneGeometry(6600, river.halfWidth * 2, 160, 12);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.waterRiver);
    waterMesh.position.set(0, -0.35, river.zCenter);
    waterMesh.receiveShadow = true;
    worldRoot.add(waterMesh);

    // Concrete embankment walls along cities
    const bankMat = mats.concreteBridge;
    const bankNorth = new THREE.Mesh(
      new THREE.BoxGeometry(4600, 1.8, 4),
      bankMat
    );
    bankNorth.position.set(0, -0.2, river.zCenter - river.halfWidth);
    worldRoot.add(bankNorth);

    const bankSouth = new THREE.Mesh(
      new THREE.BoxGeometry(4600, 1.8, 4),
      bankMat
    );
    bankSouth.position.set(0, -0.2, river.zCenter + river.halfWidth);
    worldRoot.add(bankSouth);
  }

  // Saryu Stepped Ghats (Ram Ki Paidi in Ayodhya)
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(340, 0.45, 7),
      mats.sandstoneTemple
    );
    step.position.set(-140, 0.8 - s * 0.35, -672 - s * 3.8);
    step.receiveShadow = true;
    worldRoot.add(step);
  }

  // 3. Connected Highway & City Road Network
  const roadRoot = new THREE.Group();
  worldRoot.add(roadRoot);

  for (const road of ROAD_SEGMENTS) {
    const dx = road.x2 - road.x1;
    const dz = road.z2 - road.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const baseMat =
      road.kind === 'highway'
        ? mats.asphaltHighway
        : road.kind === 'city'
          ? mats.asphaltCity
          : mats.villageDirt;
    const mat = baseMat.clone();
    if (mat.map) {
      mat.map = mat.map.clone();
      mat.map.repeat.set(1, Math.max(1, Math.round(len / 34)));
      mat.map.needsUpdate = true;
    }
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -1;

    const geo = new THREE.PlaneGeometry(road.width, len);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((road.x1 + road.x2) * 0.5, 0.04, (road.z1 + road.z2) * 0.5);
    mesh.rotation.y = angle;
    mesh.receiveShadow = true;
    roadRoot.add(mesh);

    // Sidewalks for city roads
    if (road.kind === 'city') {
      const swGeo = new THREE.BoxGeometry(road.width + 4.4, 0.14, len);
      const sw = new THREE.Mesh(swGeo, mats.concreteBridge);
      sw.position.set((road.x1 + road.x2) * 0.5, -0.02, (road.z1 + road.z2) * 0.5);
      sw.rotation.y = angle;
      sw.receiveShadow = true;
      roadRoot.add(sw);
    }
  }

  // 4. Elevated Flyovers & River Bridges (exact match to getGroundHeight)
  for (const b of FLYOVERS_AND_BRIDGES) {
    const dx = b.x2 - b.x1;
    const dz = b.z2 - b.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const segs = 22;
    const deckMat = mats.asphaltHighway;
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(b.x1, 0, b.z1);
    bridgeGroup.rotation.y = angle;
    worldRoot.add(bridgeGroup);

    const segLen = len / segs;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const hAt = (t: number) => {
        if (t < b.rampFraction) {
          const s = t / b.rampFraction;
          return b.peakHeight * (s * s * (3 - 2 * s));
        }
        if (t > 1 - b.rampFraction) {
          const s = (1 - t) / b.rampFraction;
          return b.peakHeight * (s * s * (3 - 2 * s));
        }
        return b.peakHeight;
      };
      const y0 = hAt(t0);
      const y1 = hAt(t1);
      const yMid = (y0 + y1) * 0.5;
      const slope = Math.atan2(y1 - y0, segLen);
      const hypLen = Math.hypot(segLen, y1 - y0) + 0.15;

      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, 0.65, hypLen),
        deckMat
      );
      deck.position.set(0, yMid - 0.3, (i + 0.5) * segLen);
      deck.rotation.x = -slope;
      deck.receiveShadow = true;
      deck.castShadow = castShadows;
      bridgeGroup.add(deck);

      // Side concrete parapets
      const railL = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 1.0, hypLen),
        mats.concreteBridge
      );
      railL.position.set(-b.width * 0.5 + 0.35, yMid + 0.35, (i + 0.5) * segLen);
      railL.rotation.x = -slope;
      bridgeGroup.add(railL);

      const railR = railL.clone();
      railR.position.x = b.width * 0.5 - 0.35;
      bridgeGroup.add(railR);

      // Support piers every 4 segments
      if (i > 2 && i < segs - 2 && i % 4 === 0) {
        const pier = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.35, yMid + 3, 10),
          mats.concreteBridge
        );
        pier.position.set(0, yMid * 0.5 - 1.5, (i + 0.5) * segLen);
        pier.castShadow = castShadows;
        bridgeGroup.add(pier);
      }
    }

    // Iconic suspension arches on Saryu & Gomti main bridges
    if (b.isBridgeOverWater) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(b.width * 0.65, 0.7, 8, 22, Math.PI),
        mats.goldOrnament
      );
      arch.position.set(0, b.peakHeight, len * 0.5);
      arch.rotation.y = Math.PI / 2;
      bridgeGroup.add(arch);
    }
  }

  // 5. Glowing Night Materials
  const streetlampBulbMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: new THREE.Color('#FBBF24'),
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });

  const templeGlowMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    emissive: new THREE.Color('#F59E0B'),
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });

  // 6. Iconic Ram Mandir Complex in Ayodhya (0, -480)
  const buildRamMandir = () => {
    const g = new THREE.Group();
    g.position.set(0, 0, -480);
    worldRoot.add(g);

    // Jagati Plinth Base
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(92, 4.5, 118),
      mats.sandstoneTemple
    );
    plinth.position.y = 2.25;
    plinth.castShadow = castShadows;
    plinth.receiveShadow = true;
    g.add(plinth);
    addCollider(0, -480, 92, 118, 4.5);

    // Grand South Staircase & Torana Gate
    for (let i = 0; i < 6; i++) {
      const stair = new THREE.Mesh(
        new THREE.BoxGeometry(26, 0.75, 4.5),
        mats.sandstoneCarved
      );
      stair.position.set(0, 0.4 + i * 0.7, 68 - i * 2);
      g.add(stair);
    }

    // Main Mandapa Halls
    const mandapa = new THREE.Mesh(
      new THREE.BoxGeometry(56, 14, 72),
      mats.sandstoneCarved
    );
    mandapa.position.set(0, 11.5, -2);
    mandapa.castShadow = castShadows;
    mandapa.receiveShadow = true;
    g.add(mandapa);

    // Stepped Mandapa Roof Domes (Nritya, Rang, Gudh Mandapas)
    const domeOffsetsZ = [26, 10, -6];
    domeOffsetsZ.forEach((dz, idx) => {
      const radius = 10 + idx * 1.5;
      const dome = new THREE.Mesh(
        new THREE.ConeGeometry(radius, 11 + idx * 2.5, 8),
        mats.sandstoneCarved
      );
      dome.position.set(0, 23 + idx * 1.2, dz);
      dome.castShadow = castShadows;
      g.add(dome);

      const kalash = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 10, 10),
        mats.goldOrnament
      );
      kalash.position.set(0, 29 + idx * 2.4, dz);
      g.add(kalash);
    });

    // Tall Main Garbhagriha Shikhara Spire (Nagara Architecture)
    const shikharaLevels = [
      { w: 26, h: 12, y: 24 },
      { w: 21, h: 12, y: 35 },
      { w: 16, h: 11, y: 45 },
      { w: 11, h: 9, y: 54 },
      { w: 6.5, h: 7, y: 61 },
    ];
    shikharaLevels.forEach((lvl) => {
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(lvl.w * 0.44, lvl.w * 0.56, lvl.h, 8),
        mats.sandstoneCarved
      );
      tier.position.set(0, lvl.y, -26);
      tier.castShadow = castShadows;
      g.add(tier);
    });

    // Golden Amalaka & Kalasha Pinnacle + Flag Mast
    const amalaka = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.9, 8, 16),
      mats.goldOrnament
    );
    amalaka.rotation.x = Math.PI / 2;
    amalaka.position.set(0, 65.5, -26);
    g.add(amalaka);

    const kalashMain = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 5.5, 10),
      mats.goldOrnament
    );
    kalashMain.position.set(0, 69, -26);
    g.add(kalashMain);

    const dhwajPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 8, 8),
      mats.goldOrnament
    );
    dhwajPole.position.set(0, 74, -26);
    g.add(dhwajPole);

    const dhwajFlag = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 2.4, 4.5),
      mats.shopAwningSaffron
    );
    dhwajFlag.position.set(0, 76.5, -23.8);
    g.add(dhwajFlag);

    // Prakara Courtyard Perimeter Wall & Illuminated Diya Pillars
    const wallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(5, 8, 140),
      mats.sandstoneTemple
    );
    wallLeft.position.set(-64, 4, 0);
    g.add(wallLeft);
    addCollider(-64, -480, 5, 140, 8);

    const wallRight = wallLeft.clone();
    wallRight.position.x = 64;
    g.add(wallRight);
    addCollider(64, -480, 5, 140, 8);

    for (let p = -50; p <= 50; p += 25) {
      for (const sx of [-52, 52]) {
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 8, 8),
          templeGlowMat
        );
        lamp.position.set(sx, 7.2, p);
        g.add(lamp);
      }
    }

    // Ceremonial Torana Entrance Arch on Road Approach (z = -380)
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, 105);
    g.add(archGroup);
    const pillarL = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 14, 3.4),
      mats.sandstoneCarved
    );
    pillarL.position.set(-10, 7, 0);
    archGroup.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.x = 10;
    archGroup.add(pillarR);
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(25, 3.5, 4),
      mats.sandstoneCarved
    );
    lintel.position.set(0, 14.5, 0);
    archGroup.add(lintel);
  };
  buildRamMandir();

  // 7. Lucknow Heritage Landmark: Rumi Darwaza & Bara Imambara (-1450, -620)
  const buildLucknowHeritage = () => {
    const g = new THREE.Group();
    g.position.set(-1450, 0, -620);
    worldRoot.add(g);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(74, 18, 22),
      mats.sandstoneTemple
    );
    base.position.set(0, 9, -22);
    base.castShadow = castShadows;
    g.add(base);
    addCollider(-1450, -642, 74, 22, 18);

    // Three domes
    [-20, 0, 20].forEach((dx, idx) => {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(idx === 1 ? 11 : 7, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mats.sandstoneCarved
      );
      dome.position.set(dx, 18, -22);
      g.add(dome);
      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(0.8, 3.5, 8),
        mats.goldOrnament
      );
      finial.position.set(dx, idx === 1 ? 30 : 26, -22);
      g.add(finial);
    });

    // Rumi Darwaza Vaulted Arch
    const pierL = new THREE.Mesh(
      new THREE.BoxGeometry(7, 20, 9),
      mats.sandstoneCarved
    );
    pierL.position.set(-10, 10, 14);
    g.add(pierL);
    addCollider(-1460, -606, 7, 9, 20);

    const pierR = pierL.clone();
    pierR.position.x = 10;
    g.add(pierR);
    addCollider(-1440, -606, 7, 9, 20);

    const topBridge = new THREE.Mesh(
      new THREE.BoxGeometry(27, 6, 9),
      mats.sandstoneCarved
    );
    topBridge.position.set(0, 20, 14);
    g.add(topBridge);
  };
  buildLucknowHeritage();

  // 8. Railway Stations, Tracks & Parked Trains in All 5 Cities
  const buildRailwayStation = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const st = new THREE.Group();
    st.position.set(x, 0, z);
    chunk.add(st);

    // Station Main Building
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(46, 11, 16),
      mats.buildingFacades[1]
    );
    hall.position.set(0, 5.5, -14);
    hall.castShadow = castShadows;
    hall.receiveShadow = true;
    st.add(hall);
    addCollider(x, z - 14, 46, 16, 11);

    // Station Dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.terracottaRoof
    );
    dome.position.set(0, 11, -14);
    st.add(dome);

    // Platform & Canopy
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(78, 1.1, 10),
      mats.concreteBridge
    );
    platform.position.set(0, 0.55, 0);
    platform.receiveShadow = true;
    st.add(platform);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(72, 0.4, 8),
      mats.shopAwningTeal
    );
    canopy.position.set(0, 5.5, 0);
    st.add(canopy);

    // Steel Rails
    for (const rz of [7.5, 9.5]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(160, 0.25, 0.25),
        mats.railTrack
      );
      rail.position.set(0, 0.15, rz);
      st.add(rail);
    }

    // Parked Express Train Coaches
    for (let c = -1; c <= 1; c++) {
      const coach = new THREE.Mesh(
        new THREE.BoxGeometry(22, 3.8, 3.2),
        c === -1 ? mats.shopAwningRed : mats.shopAwningTeal
      );
      coach.position.set(c * 24, 2.3, 8.5);
      coach.castShadow = castShadows;
      st.add(coach);
      addCollider(x + c * 24, z + 8.5, 22, 3.2, 4.2);
    }
    void name;
  };

  // 9. Interactive Shops, Garages, Petrol Pumps, Restaurants & Landmarks
  const buildPetrolPump = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.2, 20),
      mats.concreteBridge
    );
    pad.position.y = 0.1;
    pad.receiveShadow = true;
    g.add(pad);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.9, 14),
      mats.shopAwningSaffron
    );
    canopy.position.set(0, 6.2, 0);
    canopy.castShadow = castShadows;
    g.add(canopy);

    for (const px of [-7, 7]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 6, 1.1),
        mats.concreteBridge
      );
      col.position.set(px, 3, 0);
      g.add(col);
      addCollider(x + px, z, 1.5, 1.5, 6);

      const pump = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 2.1, 0.9),
        mats.shopAwningRed
      );
      pump.position.set(px, 1.1, 2.8);
      g.add(pump);
    }

    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(12, 4.2, 7),
      mats.buildingFacades[2]
    );
    kiosk.position.set(0, 2.1, -11);
    g.add(kiosk);
    addCollider(x, z - 11, 12, 7, 4.2);

    shopTriggers.push({ type: 'petrol', name, x, z, radius: 15 });
  };

  const buildGarage = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(22, 7.5, 16),
      mats.buildingFacades[4]
    );
    body.position.set(0, 3.75, -8);
    body.castShadow = castShadows;
    g.add(body);
    addCollider(x, z - 8, 22, 16, 7.5);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(16, 2.2, 0.8),
      mats.shopAwningSaffron
    );
    sign.position.set(0, 7.2, 0.2);
    g.add(sign);

    // Interactive service pad marker
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.9, 24),
      templeGlowMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.08, 7);
    g.add(pad);

    shopTriggers.push({ type: 'garage', name, x, z: z + 7, radius: 11 });
  };

  const buildClothingShop = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const store = new THREE.Mesh(
      new THREE.BoxGeometry(18, 9, 14),
      mats.buildingFacades[2]
    );
    store.position.set(0, 4.5, -7);
    store.castShadow = castShadows;
    g.add(store);
    addCollider(x, z - 7, 18, 14, 9);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.6, 4.2),
      mats.shopAwningRed
    );
    awning.position.set(0, 3.8, 2.1);
    awning.rotation.x = 0.2;
    g.add(awning);

    const pad = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.2, 24),
      templeGlowMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.08, 5);
    g.add(pad);

    shopTriggers.push({ type: 'clothing', name, x, z: z + 5, radius: 10 });
  };

  const buildClockTower = (x: number, z: number) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(10, 6, 10),
      mats.sandstoneTemple
    );
    base.position.y = 3;
    g.add(base);
    addCollider(x, z, 10, 10, 6);

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 22, 6.5),
      mats.sandstoneCarved
    );
    shaft.position.y = 17;
    shaft.castShadow = castShadows;
    g.add(shaft);

    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(4.8, 7, 4),
      mats.terracottaRoof
    );
    spire.position.y = 31.5;
    spire.rotation.y = Math.PI / 4;
    g.add(spire);
  };

  const buildHospital = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const hospMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.45 });
    const crossMat = new THREE.MeshStandardMaterial({
      color: '#DC2626',
      emissive: new THREE.Color('#DC2626'),
      emissiveIntensity: 0.4,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 20), hospMat);
    body.position.set(0, 6, 0);
    body.castShadow = castShadows;
    g.add(body);
    addCollider(x, z, 28, 20, 12);

    // ER Canopy & Glowing Red Cross
    const erCanopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 5), mats.shopAwningRed);
    erCanopy.position.set(0, 4.2, 12);
    g.add(erCanopy);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 0.5), crossMat);
    crossV.position.set(0, 9.2, 10.2);
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 0.5), crossMat);
    crossH.position.set(0, 9.2, 10.2);
    g.add(crossH);

    shopTriggers.push({ type: 'hospital', name, x, z: z + 13, radius: 11 });
  };

  const buildPoliceStation = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const polMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
    const blueBeaconMat = new THREE.MeshStandardMaterial({
      color: '#3B82F6',
      emissive: new THREE.Color('#3B82F6'),
      emissiveIntensity: 0.65,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(26, 10, 20), polMat);
    body.position.set(0, 5, 0);
    body.castShadow = castShadows;
    g.add(body);
    addCollider(x, z, 26, 20, 10);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(18, 1.8, 0.6), blueBeaconMat);
    banner.position.set(0, 8.2, 10.2);
    g.add(banner);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 4), mats.concreteBridge);
    awning.position.set(0, 3.8, 12);
    g.add(awning);

    shopTriggers.push({ type: 'police', name, x, z: z + 13, radius: 11 });
  };

  const buildFireStation = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const fireMat = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.5 });
    const bayMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(26, 9, 20), fireMat);
    body.position.set(0, 4.5, 0);
    body.castShadow = castShadows;
    g.add(body);
    addCollider(x, z, 26, 20, 9);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 16, 5.5), fireMat);
    tower.position.set(-9, 8, -5);
    g.add(tower);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 0.5), bayMat);
    shutter.position.set(4, 2.75, 10.1);
    g.add(shutter);

    shopTriggers.push({ type: 'fire', name, x, z: z + 13, radius: 11 });
  };

  const buildShowroom = (x: number, z: number, name: string) => {
    const chunk = getChunk(x, z);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    chunk.add(g);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(28, 10, 20),
      mats.buildingFacades[2]
    );
    body.position.set(0, 5, 0);
    body.castShadow = castShadows;
    g.add(body);
    addCollider(x, z, 28, 20, 10);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(22, 2.0, 0.6),
      mats.goldOrnament
    );
    sign.position.set(0, 9.2, 10.2);
    g.add(sign);

    const pad = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.8, 24),
      templeGlowMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.08, 13);
    g.add(pad);

    shopTriggers.push({ type: 'showroom', name, x, z: z + 13, radius: 12 });
  };

  for (const poi of LANDMARKS) {
    if (poi.category === 'station') {
      buildRailwayStation(poi.x, poi.z, poi.name);
    } else if (poi.category === 'petrol') {
      buildPetrolPump(poi.x, poi.z, poi.name);
    } else if (poi.category === 'garage') {
      buildGarage(poi.x, poi.z, poi.name);
    } else if (poi.category === 'clothing') {
      buildClothingShop(poi.x, poi.z, poi.name);
    } else if (poi.category === 'restaurant') {
      buildPetrolPump(poi.x, poi.z, poi.name);
      shopTriggers.push({
        type: 'restaurant',
        name: poi.name,
        x: poi.x,
        z: poi.z + 6,
        radius: 11,
      });
    } else if (poi.category === 'hospital') {
      buildHospital(poi.x, poi.z, poi.name);
    } else if (poi.category === 'police') {
      buildPoliceStation(poi.x, poi.z, poi.name);
    } else if (poi.category === 'fire') {
      buildFireStation(poi.x, poi.z, poi.name);
    } else if (poi.category === 'showroom') {
      buildShowroom(poi.x, poi.z, poi.name);
    } else if (poi.id === 'sultanpur_chowk' || poi.id === 'ambedkar_chowk') {
      buildClockTower(poi.x, poi.z);
    }
  }

  for (const prop of PROPERTIES) {
    shopTriggers.push({
      type: 'property',
      name: prop.name,
      x: prop.x,
      z: prop.z + 18,
      radius: 11,
    });
  }

  // Enterable Doorway Archways across all 5 cities
  const doorFrameMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.4,
    metalness: 0.5,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: new THREE.Color('#0EA5E9'),
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.85,
  });
  for (const door of INTERIOR_DOORS) {
    const chunk = getChunk(door.x, door.z);
    const dg = new THREE.Group();
    dg.position.set(door.x, 0, door.z);
    dg.rotation.y = door.yaw;
    chunk.add(dg);

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.45), doorFrameMat);
    postL.position.set(-1.35, 1.6, 0);
    dg.add(postL);
    const postR = postL.clone();
    postR.position.x = 1.35;
    dg.add(postR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.45, 0.55), doorFrameMat);
    lintel.position.set(0, 3.25, 0);
    dg.add(lintel);

    const portalMat =
      door.kind === 'hospital' || door.kind === 'fire_station'
        ? templeGlowMat
        : doorGlowMat;
    const matDisk = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 20), portalMat);
    matDisk.rotation.x = -Math.PI / 2;
    matDisk.position.set(0, 0.08, 1.2);
    dg.add(matDisk);
  }

  // 10. City Blocks: Apartments, Shopping Streets, Towers & Parks across all 5 Cities
  const cityBuildingBlocks: Array<{
    cityIndex: number;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    facadeIdx: number;
    awning?: boolean;
  }> = [
    // Ayodhya Market & Residential Sectors
    { cityIndex: 0, x: -75, z: -135, w: 28, d: 20, h: 14, facadeIdx: 3, awning: true },
    { cityIndex: 0, x: 75, z: -135, w: 30, d: 20, h: 16, facadeIdx: 0, awning: true },
    { cityIndex: 0, x: -165, z: -200, w: 26, d: 24, h: 18, facadeIdx: 1, awning: true },
    { cityIndex: 0, x: 165, z: -200, w: 26, d: 24, h: 16, facadeIdx: 3, awning: true },
    { cityIndex: 0, x: -290, z: -155, w: 32, d: 26, h: 24, facadeIdx: 0 },
    { cityIndex: 0, x: -290, z: -315, w: 30, d: 28, h: 22, facadeIdx: 4 },
    { cityIndex: 0, x: 290, z: -320, w: 32, d: 28, h: 26, facadeIdx: 2 },
    { cityIndex: 0, x: -85, z: 45, w: 30, d: 24, h: 20, facadeIdx: 0 },
    { cityIndex: 0, x: 75, z: -30, w: 24, d: 18, h: 12, facadeIdx: 3, awning: true },
    { cityIndex: 0, x: -75, z: -30, w: 24, d: 18, h: 12, facadeIdx: 1, awning: true },

    // Lucknow High-Rises, Hazratganj Markets & Apartments
    { cityIndex: 1, x: -1245, z: -330, w: 34, d: 30, h: 52, facadeIdx: 2 },
    { cityIndex: 1, x: -1345, z: -340, w: 32, d: 28, h: 42, facadeIdx: 2 },
    { cityIndex: 1, x: -1560, z: -480, w: 34, d: 28, h: 36, facadeIdx: 1 },
    { cityIndex: 1, x: -1345, z: -600, w: 30, d: 26, h: 28, facadeIdx: 0 },
    { cityIndex: 1, x: -1560, z: -165, w: 30, d: 24, h: 22, facadeIdx: 3, awning: true },
    { cityIndex: 1, x: -1360, z: -75, w: 32, d: 24, h: 26, facadeIdx: 0, awning: true },
    { cityIndex: 1, x: -1655, z: -620, w: 34, d: 28, h: 30, facadeIdx: 4 },
    { cityIndex: 1, x: -1255, z: -75, w: 28, d: 24, h: 38, facadeIdx: 2 },

    // Ambedkar Nagar Textile Hub & Apartments
    { cityIndex: 2, x: 1330, z: -140, w: 30, d: 26, h: 22, facadeIdx: 3, awning: true },
    { cityIndex: 2, x: 1560, z: -140, w: 30, d: 26, h: 24, facadeIdx: 0 },
    { cityIndex: 2, x: 1330, z: -330, w: 32, d: 24, h: 28, facadeIdx: 4 },
    { cityIndex: 2, x: 1550, z: -320, w: 28, d: 22, h: 18, facadeIdx: 1, awning: true },
    { cityIndex: 2, x: 1360, z: 90, w: 34, d: 28, h: 26, facadeIdx: 0 },
    { cityIndex: 2, x: 1560, z: 110, w: 30, d: 24, h: 20, facadeIdx: 2 },

    // Sultanpur Bazaar, Offices & Residential
    { cityIndex: 3, x: -95, z: 1160, w: 28, d: 24, h: 24, facadeIdx: 0 },
    { cityIndex: 3, x: 105, z: 1160, w: 28, d: 24, h: 20, facadeIdx: 3, awning: true },
    { cityIndex: 3, x: -105, z: 1350, w: 30, d: 26, h: 28, facadeIdx: 4 },
    { cityIndex: 3, x: 115, z: 1360, w: 30, d: 24, h: 22, facadeIdx: 1, awning: true },
    { cityIndex: 3, x: -290, z: 1200, w: 32, d: 26, h: 26, facadeIdx: 0 },
    { cityIndex: 3, x: 290, z: 1320, w: 32, d: 26, h: 30, facadeIdx: 2 },

    // Amethi Markets, Grain Silos & Houses
    { cityIndex: 4, x: -1260, z: 1140, w: 26, d: 22, h: 16, facadeIdx: 3, awning: true },
    { cityIndex: 4, x: -1490, z: 1320, w: 30, d: 24, h: 20, facadeIdx: 0 },
    { cityIndex: 4, x: -1270, z: 1340, w: 24, d: 22, h: 14, facadeIdx: 1, awning: true },
    { cityIndex: 4, x: -1490, z: 1140, w: 26, d: 22, h: 18, facadeIdx: 4 },
  ];

  for (const b of cityBuildingBlocks) {
    const chunk = getChunk(b.x, b.z);
    const mat = mats.buildingFacades[b.facadeIdx % mats.buildingFacades.length];
    const bGrp = new THREE.Group();
    bGrp.position.set(b.x, 0, b.z);
    chunk.add(bGrp);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
    mesh.position.y = b.h * 0.5;
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;
    bGrp.add(mesh);

    // Rooftop parapet / penthouse utility box (3+ part silhouette)
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.55, 2.2, b.d * 0.55),
      mats.concreteBridge
    );
    cap.position.y = b.h + 1.1;
    bGrp.add(cap);

    if (b.awning) {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.5, 0.5, 3.2),
        b.facadeIdx % 2 === 0 ? mats.shopAwningSaffron : mats.shopAwningRed
      );
      awning.position.set(0, 3.6, b.d * 0.5 + 1.5);
      awning.rotation.x = 0.18;
      bGrp.add(awning);
    }

    addCollider(b.x, b.z, b.w, b.d, b.h);
  }

  // 11. Villages & Agricultural Crop Farms across Countryside
  const villageCenters = [
    { x: -720, z: 350 },
    { x: 720, z: 350 },
    { x: -720, z: -1150 },
    { x: 720, z: -1150 },
    { x: -720, z: 1520 },
    { x: 720, z: 1480 },
  ];

  for (const v of villageCenters) {
    const chunk = getChunk(v.x, v.z);
    const vg = new THREE.Group();
    vg.position.set(v.x, 0, v.z);
    chunk.add(vg);

    // 4 Village Houses with Pitched Terracotta Roofs
    const hutOffsets = [
      [-32, -26],
      [34, -26],
      [-34, 28],
      [34, 28],
    ];
    for (const [ox, oz] of hutOffsets) {
      const wx = v.x + ox;
      const wz = v.z + oz;
      const gy = getGroundHeight(wx, wz);

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(10, 4.2, 8),
        mats.sandstoneTemple
      );
      wall.position.set(ox, gy + 2.1, oz);
      wall.castShadow = castShadows;
      vg.add(wall);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(7.6, 3.4, 4),
        mats.terracottaRoof
      );
      roof.position.set(ox, gy + 5.8, oz);
      roof.rotation.y = Math.PI / 4;
      vg.add(roof);

      addCollider(wx, wz, 10, 8, 5);
    }

    // Lush Green & Golden Wheat Farm Plots
    const farmPlots = [
      [-110, -75, true],
      [110, -75, false],
      [-110, 80, false],
      [110, 80, true],
    ] as const;
    for (const [fx, fz, isGold] of farmPlots) {
      const gy = getGroundHeight(v.x + fx, v.z + fz);
      const field = new THREE.Mesh(
        new THREE.BoxGeometry(68, 0.55, 52),
        isGold ? mats.farmCropGold : mats.farmCropGreen
      );
      field.position.set(fx, gy + 0.25, fz);
      field.receiveShadow = true;
      vg.add(field);
    }
  }

  // 12. InstancedMesh Foliage Trees & Highway Streetlamps (4GB RAM Optimized!)
  const treePositions: Array<{ x: number; y: number; z: number; scale: number }> = [];
  const isNearRoadOrRiver = (tx: number, tz: number) => {
    for (const r of RIVERS) {
      if (Math.abs(tz - r.zCenter) < r.halfWidth + 14) return true;
    }
    for (const road of ROAD_SEGMENTS) {
      const dx = road.x2 - road.x1;
      const dz = road.z2 - road.z1;
      const l2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((tx - road.x1) * dx + (tz - road.z1) * dz) / l2));
      const px = road.x1 + t * dx;
      const pz = road.z1 + t * dz;
      if (Math.hypot(tx - px, tz - pz) < road.width * 0.8 + 10) return true;
    }
    for (const col of colliders) {
      if (
        tx >= col.minX - 6 &&
        tx <= col.maxX + 6 &&
        tz >= col.minZ - 6 &&
        tz <= col.maxZ + 6
      ) {
        return true;
      }
    }
    return false;
  };

  // Deterministic pseudo-random tree placement across all 5 cities & countryside
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 620; i++) {
    const tx = (rand() - 0.5) * 4400;
    const tz = (rand() - 0.5) * 4000;
    if (isNearRoadOrRiver(tx, tz)) continue;
    const ty = getGroundHeight(tx, tz);
    if (ty < -0.1) continue;
    treePositions.push({
      x: tx,
      y: ty,
      z: tz,
      scale: 0.82 + rand() * 0.45,
    });
  }

  // Park avenues inside each city
  for (const city of CITIES) {
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      const d = 185 + (k % 3) * 45;
      const tx = city.centerX + Math.cos(a) * d;
      const tz = city.centerZ + Math.sin(a) * d;
      if (!isNearRoadOrRiver(tx, tz)) {
        treePositions.push({ x: tx, y: 0, z: tz, scale: 0.9 + (k % 3) * 0.15 });
      }
    }
  }

  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.3, 0.5, 4.0, 7),
    new THREE.MeshStandardMaterial({ color: '#5C4033', roughness: 0.92 }),
    treePositions.length
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.65, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84 }),
    treePositions.length
  );
  const crownUpperMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 }),
    treePositions.length
  );
  const treeAoMesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(2.7, 10),
    new THREE.MeshBasicMaterial({
      color: '#08100A',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    treePositions.length
  );
  trunkMesh.castShadow = castShadows;
  crownMesh.castShadow = castShadows;
  crownUpperMesh.castShadow = castShadows;

  const dummy = new THREE.Object3D();
  const treeColor = new THREE.Color();
  const upperTreeColor = new THREE.Color();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, tp.y + 2.0 * tp.scale, tp.z);
    dummy.scale.setScalar(tp.scale);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 4.6 * tp.scale, tp.z);
    dummy.scale.set(tp.scale * 1.05, tp.scale * 0.9, tp.scale * 1.05);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(
      tp.x + Math.sin(idx) * 0.35 * tp.scale,
      tp.y + 6.35 * tp.scale,
      tp.z + Math.cos(idx) * 0.35 * tp.scale
    );
    dummy.scale.set(tp.scale * 0.95, tp.scale * 0.85, tp.scale * 0.95);
    dummy.updateMatrix();
    crownUpperMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, tp.y + 0.05, tp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(tp.scale);
    dummy.updateMatrix();
    treeAoMesh.setMatrixAt(idx, dummy.matrix);

    const hue = 0.27 + (idx % 5) * 0.015;
    const light = 0.23 + (idx % 4) * 0.04;
    treeColor.setHSL(hue, 0.48, light);
    upperTreeColor.setHSL(hue + 0.01, 0.52, light + 0.05);
    crownMesh.setColorAt(idx, treeColor);
    crownUpperMesh.setColorAt(idx, upperTreeColor);
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  crownUpperMesh.instanceMatrix.needsUpdate = true;
  treeAoMesh.instanceMatrix.needsUpdate = true;
  if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  if (crownUpperMesh.instanceColor) crownUpperMesh.instanceColor.needsUpdate = true;
  trunkMesh.computeBoundingSphere();
  crownMesh.computeBoundingSphere();
  crownUpperMesh.computeBoundingSphere();
  treeAoMesh.computeBoundingSphere();
  worldRoot.add(trunkMesh);
  worldRoot.add(crownMesh);
  worldRoot.add(crownUpperMesh);
  worldRoot.add(treeAoMesh);

  // Roadside & Park Instanced Shrubs / Vegetation Clusters
  const shrubPositions: Array<{ x: number; y: number; z: number; scale: number }> = [];
  for (let i = 0; i < 360; i++) {
    const sx = (rand() - 0.5) * 3800;
    const sz = (rand() - 0.5) * 3600;
    if (isNearRoadOrRiver(sx, sz)) continue;
    const sy = getGroundHeight(sx, sz);
    if (sy < -0.1) continue;
    shrubPositions.push({
      x: sx,
      y: sy,
      z: sz,
      scale: 0.65 + rand() * 0.6,
    });
  }
  const shrubMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.05, 0),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 }),
    shrubPositions.length
  );
  shrubPositions.forEach((sp, idx) => {
    dummy.position.set(sp.x, sp.y + 0.55 * sp.scale, sp.z);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(sp.scale * 1.2, sp.scale * 0.72, sp.scale * 1.1);
    dummy.updateMatrix();
    shrubMesh.setMatrixAt(idx, dummy.matrix);
    treeColor.setHSL(0.25 + (idx % 6) * 0.014, 0.45, 0.21 + (idx % 3) * 0.04);
    shrubMesh.setColorAt(idx, treeColor);
  });
  shrubMesh.instanceMatrix.needsUpdate = true;
  if (shrubMesh.instanceColor) shrubMesh.instanceColor.needsUpdate = true;
  shrubMesh.computeBoundingSphere();
  worldRoot.add(shrubMesh);

  // Instanced Highway & City Streetlamps
  const lampPositions: Array<{ x: number; y: number; z: number }> = [];
  for (const road of ROAD_SEGMENTS) {
    if (road.kind === 'village') continue;
    const dx = road.x2 - road.x1;
    const dz = road.z2 - road.z1;
    const len = Math.hypot(dx, dz);
    const step = road.kind === 'highway' ? 110 : 75;
    const count = Math.floor(len / step);
    const ux = dx / len;
    const uz = dz / len;
    const px = -uz;
    const pz = ux;

    for (let i = 1; i < count; i++) {
      const along = i * step;
      const side = i % 2 === 0 ? 1 : -1;
      const lx = road.x1 + ux * along + px * side * (road.width * 0.56);
      const lz = road.z1 + uz * along + pz * side * (road.width * 0.56);
      const ly = getGroundHeight(lx, lz);
      if (ly < -0.1) continue;
      lampPositions.push({ x: lx, y: ly, z: lz });
    }
  }

  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.16, 7.2, 6),
    mats.concreteBridge,
    lampPositions.length
  );
  const bulbInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.42, 8, 6),
    streetlampBulbMat,
    lampPositions.length
  );
  lampPositions.forEach((lp, idx) => {
    dummy.position.set(lp.x, lp.y + 3.6, lp.z);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.x, lp.y + 7.2, lp.z);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  worldRoot.add(poleInst);
  worldRoot.add(bulbInst);

  // 13. Atmospheric Sky Dome Shader & Drifting 3D Clouds
  const skyUniforms: SkyDomeUniforms = {
    uTopColor: { value: new THREE.Color('#2B6CB0') },
    uHorizonColor: { value: new THREE.Color('#B4D8EE') },
    uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.3).normalize() },
    uSunColor: { value: new THREE.Color('#FFF4D2') },
    uStarVisibility: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(2850, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStarVisibility;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        float grad = pow(h, 0.55);
        vec3 col = mix(uHorizonColor, uTopColor, grad);

        // Solar halo & warm scattering
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 10.0) * 0.28;
        col += uSunColor * smoothstep(0.9965, 0.9994, sunDot) * 1.15;

        // Crisp procedural night stars in upper sky
        if (uStarVisibility > 0.01 && dir.y > 0.06) {
          float starCell = hash(floor(dir * 260.0));
          float star = step(0.9935, starCell) * smoothstep(0.06, 0.35, dir.y);
          col += vec3(0.88, 0.94, 1.0) * star * uStarVisibility;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  worldRoot.add(skyDome);

  // Drifting Volumetric-Style Low-Poly Clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
    fog: false,
  });
  const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
  const cloudItems: Array<{ group: THREE.Group; ox: number; oz: number; speed: number; y: number }> = [];
  for (let c = 0; c < 22; c++) {
    const cg = new THREE.Group();
    const ox = (rand() - 0.5) * 2600;
    const oz = (rand() - 0.5) * 2600;
    const cy = 240 + rand() * 85;
    const puffs = 3 + (c % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      const radius = 26 + rand() * 22;
      puff.scale.set(radius * 1.65, radius * 0.58, radius * 1.25);
      puff.position.set(
        (p - puffs * 0.5) * 28,
        (rand() - 0.5) * 8,
        (rand() - 0.5) * 18
      );
      cg.add(puff);
    }
    cg.position.set(ox, cy, oz);
    cloudGroup.add(cg);
    cloudItems.push({ group: cg, ox, oz, speed: 6 + rand() * 8, y: cy });
  }
  worldRoot.add(cloudGroup);

  const updateSkyAndClouds = (
    dt: number,
    px: number,
    pz: number,
    cloudsVisible: boolean
  ) => {
    skyDome.position.set(px, 0, pz);
    cloudGroup.visible = cloudsVisible;
    if (!cloudsVisible) return;

    const span = 2600;
    const half = span * 0.5;
    for (let i = 0; i < cloudItems.length; i++) {
      const ci = cloudItems[i];
      ci.ox += ci.speed * dt;
      // Wrap smoothly relative to player so clouds always surround the sky
      const relX = ((((ci.ox - px) + half) % span) + span) % span - half;
      const relZ = ((((ci.oz - pz) + half) % span) + span) % span - half;
      ci.group.position.set(px + relX, ci.y, pz + relZ);
    }
  };

  const updateStreaming = (px: number, pz: number, cullDist: number) => {
    const maxDist = cullDist + CHUNK_SIZE * 0.75;
    chunks.forEach((chunk) => {
      const d = Math.hypot(chunk.cx - px, chunk.cz - pz);
      chunk.group.visible = d <= maxDist;
    });
  };

  const setExteriorVisible = (visible: boolean) => {
    worldRoot.visible = visible;
  };

  return {
    worldRoot,
    colliders,
    shopTriggers,
    streetlampBulbMat,
    templeGlowMat,
    skyUniforms,
    cloudGroup,
    cloudMat,
    updateStreaming,
    updateSkyAndClouds,
    setExteriorVisible,
  };
}
