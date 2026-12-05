import * as THREE from 'three';
import { VehicleModelDef, VehicleSpec, VehicleType } from './types';
import { getVehicleModelById } from './vehicleCatalog';

export interface VehicleInstance {
  id: string;
  model: VehicleModelDef;
  spec: VehicleSpec;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  interiorGroup: THREE.Group;
  steeringWheelPivot: THREE.Object3D | null;
  driverEyeLocal: THREE.Vector3;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  paintMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  emergencyRedMat: THREE.MeshStandardMaterial | null;
  emergencyBlueMat: THREE.MeshStandardMaterial | null;
  headlightBeam: THREE.SpotLight | null;
  headlightGlowMesh: THREE.Mesh | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  headlightsOn: boolean;
  sirensOn: boolean;
  vehicleHealth: number; // 0..100
  isPlayerOwned: boolean;
  engineLevel: number;
  // Optional traffic/AI path state
  trafficAxis?: 'x' | 'z';
  trafficDir?: 1 | -1;
  trafficFixedCoord?: number;
  trafficMin?: number;
  trafficMax?: number;
}

export function modelToSpec(model: VehicleModelDef): VehicleSpec {
  return {
    type: model.baseType,
    name: model.name,
    subtitle: model.description,
    price: model.price,
    maxSpeed: model.maxSpeed,
    acceleration: model.acceleration,
    braking: model.braking,
    turnSpeed: model.turnSpeed,
    length: model.length,
    width: model.width,
    height: model.height,
    defaultColor: model.defaultColor,
  };
}

export function buildVehicleFromModel(
  model: VehicleModelDef,
  paintHex: string,
  rimStyle: 'chrome' | 'matte_black' | 'gold' = model.rimStyle,
  withSpotlight = false,
  castShadow = true
): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  interiorGroup: THREE.Group;
  steeringWheelPivot: THREE.Object3D | null;
  driverEyeLocal: THREE.Vector3;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  paintMat: THREE.MeshPhysicalMaterial;
  rimMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  emergencyRedMat: THREE.MeshStandardMaterial | null;
  emergencyBlueMat: THREE.MeshStandardMaterial | null;
  headlightBeam: THREE.SpotLight | null;
  headlightGlowMesh: THREE.Mesh | null;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  root.add(bodyGroup);
  bodyGroup.add(interiorGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintHex),
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(model.accentColor),
    roughness: 0.42,
    metalness: 0.35,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#181B22',
    roughness: 0.68,
    metalness: 0.25,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.16,
    metalness: 0.94,
  });

  const rimColor =
    rimStyle === 'gold'
      ? '#D97706'
      : rimStyle === 'matte_black'
        ? '#1F2937'
        : '#CBD5E1';
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: rimStyle === 'matte_black' ? 0.6 : 0.2,
    metalness: rimStyle === 'matte_black' ? 0.35 : 0.92,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.66,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#141417',
    roughness: 0.88,
    metalness: 0.05,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: new THREE.Color('#FDE68A'),
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#991B1B',
    emissive: new THREE.Color('#EF4444'),
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });

  let emergencyRedMat: THREE.MeshStandardMaterial | null = null;
  let emergencyBlueMat: THREE.MeshStandardMaterial | null = null;

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    l: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    mesh.position.set(x, y, z);
    if (rx !== 0) mesh.rotation.x = rx;
    if (rz !== 0) mesh.rotation.z = rz;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const makeWheel = (
    x: number,
    y: number,
    z: number,
    radius: number,
    width: number,
    isFront: boolean
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    root.add(pivot);
    if (isFront) frontSteerPivots.push(pivot);

    const wheelSpin = new THREE.Group();
    pivot.add(wheelSpin);
    wheels.push(wheelSpin);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 16),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = castShadow;
    wheelSpin.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelSpin.add(rim);

    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.03, radius * 1.08, radius * 0.16),
      darkTrimMat
    );
    wheelSpin.add(spoke);
  };

  let steeringWheelPivot: THREE.Object3D | null = null;
  const driverEyeLocal = new THREE.Vector3(-0.38, 1.18, 0.12);

  const buildCabinInterior = (
    dashX: number,
    dashY: number,
    dashZ: number,
    dashW: number
  ) => {
    // Dashboard console
    addBox(interiorGroup, dashW, 0.24, 0.42, darkTrimMat, 0, dashY, dashZ);
    // Glowing instrument gauge cluster
    const gaugeMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 0.75,
    });
    addBox(interiorGroup, 0.34, 0.11, 0.04, gaugeMat, dashX, dashY + 0.13, dashZ - 0.18);
    // Center infotainment display
    addBox(interiorGroup, 0.24, 0.15, 0.04, gaugeMat, 0, dashY + 0.12, dashZ - 0.19);
    // Driver & passenger seat backs
    addBox(interiorGroup, 0.46, 0.56, 0.14, accentMat, dashX, dashY - 0.1, dashZ - 0.92);
    addBox(interiorGroup, 0.46, 0.56, 0.14, accentMat, -dashX, dashY - 0.1, dashZ - 0.92);

    // Animated Steering Wheel
    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(dashX, dashY + 0.06, dashZ - 0.3);
    wheelPivot.rotation.x = 0.35;
    interiorGroup.add(wheelPivot);

    const wheelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.022, 8, 18),
      darkTrimMat
    );
    wheelPivot.add(wheelRing);
    addBox(wheelPivot, 0.3, 0.032, 0.02, chromeMat, 0, 0, 0);
    addBox(wheelPivot, 0.036, 0.16, 0.02, chromeMat, 0, -0.07, 0);
    steeringWheelPivot = wheelPivot;
  };

  const tpl = model.bodyTemplate;
  const isTwoWheeler =
    tpl === 'sportbike' ||
    tpl === 'superbike' ||
    tpl === 'cruiser' ||
    tpl === 'adv_bike' ||
    tpl === 'dirtbike' ||
    tpl === 'scooter';

  if (isTwoWheeler) {
    // 2-Wheelers: sportbike, superbike, cruiser, adv_bike, dirtbike, scooter
    const lenScale = model.length / 2.2;
    const wheelR = tpl === 'scooter' ? 0.24 : tpl === 'dirtbike' || tpl === 'adv_bike' ? 0.36 : 0.32;
    const isScooter = tpl === 'scooter';
    const isCruiser = tpl === 'cruiser';

    if (isScooter) {
      // Step-through scooter apron + floorboard + seat
      addBox(bodyGroup, 0.42, 0.12, 1.05 * lenScale, darkTrimMat, 0, 0.34, 0.05);
      addBox(bodyGroup, 0.44, 0.52, 0.28, paintMat, 0, 0.62, 0.45);
      addBox(bodyGroup, 0.42, 0.34, 0.78, paintMat, 0, 0.58, -0.35);
      addBox(bodyGroup, 0.36, 0.12, 0.68, darkTrimMat, 0, 0.78, -0.32);
    } else {
      // Frame & Engine block
      addBox(bodyGroup, 0.34, 0.4, 1.05 * lenScale, darkTrimMat, 0, 0.52, 0);
      // Tank
      const tankY = isCruiser ? 0.78 : 0.87;
      addBox(bodyGroup, 0.38, 0.24, 0.56, paintMat, 0, tankY, 0.2, isCruiser ? -0.22 : -0.14);
      // Fairing for superbike / sportbike / adv_bike
      if (tpl === 'superbike' || tpl === 'sportbike' || tpl === 'adv_bike') {
        addBox(bodyGroup, 0.44, 0.34, 0.58, paintMat, 0, 0.86, 0.54, -0.35);
        addBox(bodyGroup, 0.36, 0.22, 0.14, glassMat, 0, 1.08, 0.62, -0.45);
      }
      if (tpl === 'adv_bike') {
        // Rear luggage panniers
        addBox(bodyGroup, 0.18, 0.3, 0.42, accentMat, -0.3, 0.74, -0.58);
        addBox(bodyGroup, 0.18, 0.3, 0.42, accentMat, 0.3, 0.74, -0.58);
      }
      // Seat
      addBox(bodyGroup, 0.32, 0.14, 0.68, darkTrimMat, 0, isCruiser ? 0.7 : 0.8, -0.34);
      // Exhaust(s)
      addBox(bodyGroup, 0.1, 0.1, 0.92, chromeMat, 0.22, 0.36, -0.35);
      if (model.exhaustStyle === 'dual') {
        addBox(bodyGroup, 0.1, 0.1, 0.92, chromeMat, -0.22, 0.36, -0.35);
      }
    }

    // Steering fork & handlebar
    const fork = new THREE.Group();
    fork.position.set(0, 0.72, 0.58 * lenScale);
    bodyGroup.add(fork);
    frontSteerPivots.push(fork);
    steeringWheelPivot = fork;
    addBox(fork, 0.08, 0.68, 0.08, chromeMat, -0.1, -0.14, 0.04, isCruiser ? -0.48 : -0.32);
    addBox(fork, 0.08, 0.68, 0.08, chromeMat, 0.1, -0.14, 0.04, isCruiser ? -0.48 : -0.32);
    addBox(fork, isCruiser ? 0.84 : 0.7, 0.05, 0.05, darkTrimMat, 0, 0.26, -0.05);
    addBox(fork, 0.18, 0.16, 0.12, headlightMat, 0, 0.14, 0.14);
    addBox(bodyGroup, 0.14, 0.08, 0.08, taillightMat, 0, 0.76, -0.82 * lenScale);

    driverEyeLocal.set(0, 1.38, -0.1);
    makeWheel(0, wheelR, 0.76 * lenScale, wheelR, isScooter ? 0.12 : 0.14, true);
    makeWheel(0, wheelR, -0.74 * lenScale, wheelR, isScooter ? 0.13 : 0.16, false);
  } else if (tpl === 'bus_city') {
    const L = model.length;
    const W = model.width;
    addBox(bodyGroup, W, 1.05, L, paintMat, 0, 1.04, 0);
    addBox(bodyGroup, W - 0.06, 1.12, L - 0.25, glassMat, 0, 2.1, 0);
    addBox(bodyGroup, W, 0.26, L, paintMat, 0, 2.75, 0);
    addBox(bodyGroup, W + 0.02, 0.14, L - 0.05, accentMat, 0, 1.48, 0);
    // Roof AC pods
    addBox(bodyGroup, 1.4, 0.22, 2.4, chromeMat, 0, 2.98, 0.9);
    addBox(bodyGroup, 1.4, 0.22, 2.0, chromeMat, 0, 2.98, -2.1);
    // Destination board + headlights + tails
    addBox(bodyGroup, 1.6, 0.24, 0.1, headlightMat, 0, 2.66, L * 0.5 + 0.02);
    addBox(bodyGroup, 0.34, 0.18, 0.1, headlightMat, -0.88, 0.72, L * 0.5 + 0.02);
    addBox(bodyGroup, 0.34, 0.18, 0.1, headlightMat, 0.88, 0.72, L * 0.5 + 0.02);
    addBox(bodyGroup, 0.26, 0.36, 0.1, taillightMat, -0.95, 0.88, -L * 0.5 - 0.02);
    addBox(bodyGroup, 0.26, 0.36, 0.1, taillightMat, 0.95, 0.88, -L * 0.5 - 0.02);

    buildCabinInterior(-0.68, 1.45, L * 0.42, 2.1);
    driverEyeLocal.set(-0.68, 2.05, L * 0.34);

    makeWheel(-W * 0.47, 0.5, L * 0.3, 0.5, 0.34, true);
    makeWheel(W * 0.47, 0.5, L * 0.3, 0.5, 0.34, true);
    makeWheel(-W * 0.47, 0.5, -L * 0.28, 0.5, 0.38, false);
    makeWheel(W * 0.47, 0.5, -L * 0.28, 0.5, 0.38, false);
  } else if (tpl === 'truck_cargo' || tpl === 'fire_engine') {
    const isFire = tpl === 'fire_engine';
    const L = model.length;
    const W = model.width;
    // Cab
    addBox(bodyGroup, W - 0.08, 2.05, 2.4, paintMat, 0, 1.7, L * 0.31);
    addBox(bodyGroup, W - 0.2, 0.78, 0.15, glassMat, 0, 2.08, L * 0.31 + 1.18);
    addBox(bodyGroup, 1.65, 0.55, 0.15, chromeMat, 0, 1.08, L * 0.31 + 1.2);

    if (isFire) {
      // Fire pump body + side hose lockers + extendable red/white aerial ladder
      addBox(bodyGroup, W - 0.04, 1.78, L * 0.58, paintMat, 0, 1.68, -L * 0.18);
      addBox(bodyGroup, W + 0.02, 0.2, L * 0.58, accentMat, 0, 1.4, -L * 0.18);
      // Roll-up chrome locker doors
      addBox(bodyGroup, 0.06, 1.1, 1.4, chromeMat, -W * 0.49, 1.62, -L * 0.08);
      addBox(bodyGroup, 0.06, 1.1, 1.4, chromeMat, W * 0.49, 1.62, -L * 0.08);
      // Turntable + Aerial Ladder + Water Cannon Nozzle on roof!
      addBox(bodyGroup, 0.95, 0.25, 4.6, chromeMat, 0, 2.72, -L * 0.16, 0.05);
      addBox(bodyGroup, 0.22, 0.22, 0.65, chromeMat, 0, 2.95, 0.5);
    } else {
      const cargoMat = new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        roughness: 0.7,
        metalness: 0.22,
      });
      addBox(bodyGroup, W - 0.02, 2.35, L * 0.6, cargoMat, 0, 2.02, -L * 0.17);
      addBox(bodyGroup, W + 0.02, 0.18, L * 0.58, accentMat, 0, 2.1, -L * 0.17);
    }
    // Chassis & exhaust stacks
    addBox(bodyGroup, W - 0.12, 0.3, L * 0.94, darkTrimMat, 0, 0.78, 0);
    addBox(bodyGroup, 0.12, 2.35, 0.12, chromeMat, -W * 0.46, 2.05, L * 0.15);
    addBox(bodyGroup, 0.12, 2.35, 0.12, chromeMat, W * 0.46, 2.05, L * 0.15);
    // Lights
    addBox(bodyGroup, 0.32, 0.18, 0.1, headlightMat, -0.88, 0.9, L * 0.31 + 1.21);
    addBox(bodyGroup, 0.32, 0.18, 0.1, headlightMat, 0.88, 0.9, L * 0.31 + 1.21);
    addBox(bodyGroup, 0.3, 0.22, 0.1, taillightMat, -0.92, 0.85, -L * 0.48);
    addBox(bodyGroup, 0.3, 0.22, 0.1, taillightMat, 0.92, 0.85, -L * 0.48);

    buildCabinInterior(-0.62, 1.72, L * 0.31 + 0.75, 1.9);
    driverEyeLocal.set(-0.62, 2.15, L * 0.31 + 0.25);

    makeWheel(-W * 0.46, 0.52, L * 0.31, 0.52, 0.34, true);
    makeWheel(W * 0.46, 0.52, L * 0.31, 0.52, 0.34, true);
    makeWheel(-W * 0.46, 0.52, -L * 0.28, 0.52, 0.38, false);
    makeWheel(W * 0.46, 0.52, -L * 0.28, 0.52, 0.38, false);
  } else if (tpl === 'ambulance_van' || tpl === 'suv' || tpl === 'offroad_4x4' || tpl === 'pickup') {
    const isMonster = model.id === 'bhimrao_monster' || (tpl === 'offroad_4x4' && model.height > 2.2);
    const isAmb = tpl === 'ambulance_van';
    const isPickup = tpl === 'pickup';
    const L = model.length;
    const W = model.width;
    const lift = isMonster ? 0.58 : isPickup ? 0.12 : 0.08;
    const wheelR = isMonster ? 0.74 : 0.44;

    if (isAmb) {
      // Box ambulance module + forward nose
      addBox(bodyGroup, W - 0.04, 0.72, L * 0.36, paintMat, 0, 0.76, L * 0.28);
      addBox(bodyGroup, W - 0.12, 0.65, 1.0, glassMat, 0, 1.38, L * 0.16);
      addBox(bodyGroup, W, 1.56, L * 0.62, paintMat, 0, 1.24, -L * 0.18);
      // Red medical stripe & side/rear cross emblems
      addBox(bodyGroup, W + 0.02, 0.2, L * 0.63, accentMat, 0, 1.08, -L * 0.18);
      addBox(bodyGroup, 0.04, 0.46, 0.16, accentMat, -W * 0.5 - 0.01, 1.55, -L * 0.18);
      addBox(bodyGroup, 0.04, 0.16, 0.46, accentMat, -W * 0.5 - 0.01, 1.55, -L * 0.18);
      addBox(bodyGroup, 0.04, 0.46, 0.16, accentMat, W * 0.5 + 0.01, 1.55, -L * 0.18);
      addBox(bodyGroup, 0.04, 0.16, 0.46, accentMat, W * 0.5 + 0.01, 1.55, -L * 0.18);
    } else if (isPickup) {
      // Cab + open cargo bed
      addBox(bodyGroup, W - 0.06, 0.62, L * 0.94, paintMat, 0, 0.68 + lift, 0);
      addBox(bodyGroup, W - 0.18, 0.58, L * 0.38, glassMat, 0, 1.28 + lift, 0.45);
      addBox(bodyGroup, W - 0.2, 0.1, L * 0.36, paintMat, 0, 1.6 + lift, 0.45);
      // Open cargo walls + roll bar
      addBox(bodyGroup, W - 0.26, 0.12, L * 0.42, darkTrimMat, 0, 0.92 + lift, -L * 0.24);
      addBox(bodyGroup, 0.1, 0.52, 0.1, chromeMat, -W * 0.4, 1.24 + lift, -0.35);
      addBox(bodyGroup, 0.1, 0.52, 0.1, chromeMat, W * 0.4, 1.24 + lift, -0.35);
      addBox(bodyGroup, W * 0.8, 0.08, 0.1, chromeMat, 0, 1.5 + lift, -0.35);
    } else {
      addBox(bodyGroup, W - 0.06, 0.68, L * 0.94, paintMat, 0, 0.7 + lift, 0);
      addBox(bodyGroup, W - 0.18, 0.6, L * 0.56, glassMat, 0, 1.32 + lift, -0.32);
      addBox(bodyGroup, W - 0.2, 0.1, L * 0.54, paintMat, 0, 1.64 + lift, -0.32);
      // Rear spare tire
      const spare = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14),
        tireMat
      );
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 0.9 + lift, -L * 0.49);
      bodyGroup.add(spare);
    }

    // Bumpers & lights
    if (model.bumperStyle === 'bullbar' || model.bumperStyle === 'winch') {
      addBox(bodyGroup, 1.55, 0.34, 0.16, chromeMat, 0, 0.6 + lift, L * 0.49);
    }
    addBox(bodyGroup, W, 0.18, 0.25, darkTrimMat, 0, 0.38 + lift, L * 0.46);
    addBox(bodyGroup, 0.32, 0.16, 0.08, headlightMat, -W * 0.35, 0.78 + lift, L * 0.48);
    addBox(bodyGroup, 0.32, 0.16, 0.08, headlightMat, W * 0.35, 0.78 + lift, L * 0.48);
    addBox(bodyGroup, 0.28, 0.28, 0.08, taillightMat, -W * 0.36, 0.85 + lift, -L * 0.48);
    addBox(bodyGroup, 0.28, 0.28, 0.08, taillightMat, W * 0.36, 0.85 + lift, -L * 0.48);

    buildCabinInterior(-0.42, 0.98 + lift, L * 0.18, W - 0.35);
    driverEyeLocal.set(-0.42, 1.4 + lift, L * 0.06);

    makeWheel(-W * 0.47, wheelR, L * 0.31, wheelR, isMonster ? 0.48 : 0.32, true);
    makeWheel(W * 0.47, wheelR, L * 0.31, wheelR, isMonster ? 0.48 : 0.32, true);
    makeWheel(-W * 0.47, wheelR, -L * 0.3, wheelR, isMonster ? 0.48 : 0.32, false);
    makeWheel(W * 0.47, wheelR, -L * 0.3, wheelR, isMonster ? 0.48 : 0.32, false);
  } else {
    // Cars: coupe, supercar_wedge, hyper_aero, race_gt, ev_sleek, sedan, luxury_limo, muscle, classic_vintage, police_cruiser
    const L = model.length;
    const W = model.width;
    const isLowAero =
      tpl === 'coupe' ||
      tpl === 'supercar_wedge' ||
      tpl === 'hyper_aero' ||
      tpl === 'race_gt' ||
      tpl === 'ev_sleek';
    const isPolice = tpl === 'police_cruiser';
    const isClassic = tpl === 'classic_vintage';
    const isMuscle = tpl === 'muscle';
    const hullH = isLowAero ? 0.42 : 0.52;
    const cabH = isLowAero ? 0.38 : 0.5;
    const cabY = isLowAero ? 0.84 : 1.02;

    addBox(bodyGroup, W - 0.05, hullH, L * 0.95, paintMat, 0, 0.48, 0);
    // Sloped nose for sports/super/hyper
    if (isLowAero) {
      addBox(bodyGroup, W - 0.16, 0.16, L * 0.33, paintMat, 0, 0.65, L * 0.28, 0.12);
    }
    // Classic raised chrome grille / Police white doors & pushbar
    if (isPolice) {
      addBox(bodyGroup, W + 0.01, 0.44, L * 0.38, accentMat, 0, 0.5, 0.0);
      addBox(bodyGroup, 1.35, 0.3, 0.16, darkTrimMat, 0, 0.5, L * 0.5);
    } else if (isClassic || tpl === 'luxury_limo') {
      addBox(bodyGroup, 0.88, 0.32, 0.12, chromeMat, 0, 0.54, L * 0.49);
      addBox(bodyGroup, W + 0.02, 0.05, L * 0.9, chromeMat, 0, 0.4, 0);
    }

    // Cabin canopy
    const cabLen = tpl === 'luxury_limo' ? L * 0.52 : L * 0.44;
    addBox(bodyGroup, W - 0.28, cabH, cabLen, glassMat, 0, cabY, -0.16);
    addBox(bodyGroup, W - 0.32, 0.08, cabLen * 0.82, paintMat, 0, cabY + cabH * 0.5 + 0.03, -0.18);

    // Hood feature
    if (model.hoodStyle === 'blower') {
      addBox(bodyGroup, 0.36, 0.18, 0.52, chromeMat, 0, 0.78, L * 0.24);
    } else if (model.hoodStyle === 'stripe') {
      addBox(bodyGroup, 0.36, 0.03, L * 0.36, accentMat, 0, isLowAero ? 0.73 : 0.76, L * 0.25);
    } else if (model.hoodStyle === 'vented') {
      addBox(bodyGroup, 0.68, 0.04, 0.36, darkTrimMat, 0, isLowAero ? 0.71 : 0.75, L * 0.22);
    }

    // Rear spoiler
    if (model.spoilerStyle === 'gt_wing' || model.spoilerStyle === 'split_wing') {
      addBox(bodyGroup, W - 0.08, 0.06, 0.34, darkTrimMat, 0, cabY + 0.14, -L * 0.45);
      addBox(bodyGroup, 0.08, 0.24, 0.14, darkTrimMat, -0.58, cabY, -L * 0.44);
      addBox(bodyGroup, 0.08, 0.24, 0.14, darkTrimMat, 0.58, cabY, -L * 0.44);
    } else if (model.spoilerStyle === 'lip') {
      addBox(bodyGroup, W - 0.18, 0.08, 0.18, accentMat, 0, 0.74, -L * 0.46);
    }

    // Splitter / Bumper + Headlights & Taillights
    if (model.bumperStyle === 'splitter' || isMuscle) {
      addBox(bodyGroup, W, 0.1, 0.28, darkTrimMat, 0, 0.27, L * 0.47);
    }
    addBox(bodyGroup, 0.34, 0.12, 0.08, headlightMat, -W * 0.34, 0.55, L * 0.48);
    addBox(bodyGroup, 0.34, 0.12, 0.08, headlightMat, W * 0.34, 0.55, L * 0.48);
    addBox(bodyGroup, 0.42, 0.11, 0.08, taillightMat, -W * 0.32, 0.62, -L * 0.48);
    addBox(bodyGroup, 0.42, 0.11, 0.08, taillightMat, W * 0.32, 0.62, -L * 0.48);

    // Exhaust pipes
    addBox(bodyGroup, 0.12, 0.1, 0.2, chromeMat, -0.44, 0.28, -L * 0.49);
    if (model.exhaustStyle !== 'single') {
      addBox(bodyGroup, 0.12, 0.1, 0.2, chromeMat, 0.44, 0.28, -L * 0.49);
    }

    buildCabinInterior(-0.38, isLowAero ? 0.72 : 0.84, 0.45, W - 0.42);
    driverEyeLocal.set(-0.38, isLowAero ? 1.01 : 1.18, 0.04);

    const wR = isLowAero ? 0.34 : 0.36;
    makeWheel(-W * 0.47, wR, L * 0.31, wR, 0.27, true);
    makeWheel(W * 0.47, wR, L * 0.31, wR, 0.27, true);
    makeWheel(-W * 0.47, wR, -L * 0.31, wR, 0.29, false);
    makeWheel(W * 0.47, wR, -L * 0.31, wR, 0.29, false);
  }

  // Roof Feature: Lightbar / Roof Rack / Sunroof
  if (model.roofFeature === 'lightbar' || model.roofFeature === 'beacon') {
    const barY =
      tpl === 'fire_engine'
        ? 2.8
        : tpl === 'ambulance_van'
          ? 2.08
          : 1.36;
    const barZ = tpl === 'fire_engine' ? model.length * 0.31 : 0.0;
    emergencyRedMat = new THREE.MeshStandardMaterial({
      color: '#EF4444',
      emissive: new THREE.Color('#EF4444'),
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    emergencyBlueMat = new THREE.MeshStandardMaterial({
      color: '#3B82F6',
      emissive: new THREE.Color('#3B82F6'),
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    addBox(bodyGroup, 1.05, 0.12, 0.26, darkTrimMat, 0, barY, barZ);
    addBox(bodyGroup, 0.42, 0.14, 0.28, emergencyRedMat, -0.3, barY + 0.01, barZ);
    addBox(bodyGroup, 0.42, 0.14, 0.28, emergencyBlueMat, 0.3, barY + 0.01, barZ);
  } else if (model.roofFeature === 'roof_rack' && !isTwoWheeler) {
    const rY = model.height * 0.94;
    addBox(bodyGroup, 0.08, 0.07, 2.0, darkTrimMat, -0.7, rY, -0.35);
    addBox(bodyGroup, 0.08, 0.07, 2.0, darkTrimMat, 0.7, rY, -0.35);
  }

  // Soft contact shadow disk underneath vehicle
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(model.length * 0.52, 16),
    new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  let headlightBeam: THREE.SpotLight | null = null;
  let headlightGlowMesh: THREE.Mesh | null = null;

  if (withSpotlight) {
    headlightBeam = new THREE.SpotLight(0xfff1c9, 0, 58, Math.PI / 4.8, 0.45, 1.4);
    const frontZ = model.length * 0.48;
    headlightBeam.position.set(0, 0.9, frontZ);
    headlightBeam.target.position.set(0, 0, frontZ + 22);
    headlightBeam.castShadow = false;
    root.add(headlightBeam);
    root.add(headlightBeam.target);

    const coneGeo = new THREE.ConeGeometry(3.2, 14, 14, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    headlightGlowMesh = new THREE.Mesh(coneGeo, coneMat);
    headlightGlowMesh.rotation.x = -Math.PI / 2;
    headlightGlowMesh.position.set(0, 0.55, frontZ + 7.2);
    headlightGlowMesh.visible = false;
    root.add(headlightGlowMesh);
  }

  return {
    root,
    bodyGroup,
    interiorGroup,
    steeringWheelPivot,
    driverEyeLocal,
    wheels,
    frontSteerPivots,
    paintMat,
    rimMat,
    headlightMat,
    taillightMat,
    emergencyRedMat,
    emergencyBlueMat,
    headlightBeam,
    headlightGlowMesh,
  };
}

export function createVehicleFromModel(
  id: string,
  model: VehicleModelDef,
  x: number,
  z: number,
  yaw: number,
  paintHex?: string,
  rimStyle: 'chrome' | 'matte_black' | 'gold' = model.rimStyle,
  withSpotlight = false,
  isPlayerOwned = false,
  castShadow = true
): VehicleInstance {
  const built = buildVehicleFromModel(
    model,
    paintHex || model.defaultColor,
    rimStyle,
    withSpotlight,
    castShadow
  );
  built.root.position.set(x, 0, z);
  built.root.rotation.y = yaw;

  return {
    id,
    model,
    spec: modelToSpec(model),
    ...built,
    x,
    y: 0,
    z,
    yaw,
    speed: 0,
    steerAngle: 0,
    headlightsOn: false,
    sirensOn: false,
    vehicleHealth: 100,
    isPlayerOwned,
    engineLevel: 1,
  };
}

// Legacy compatibility helper mapping basic VehicleType -> hero VehicleModelDef
const LEGACY_TYPE_TO_MODEL: Record<VehicleType, string> = {
  sports: 'vajra_gt',
  suv: 'sherpa_4x4',
  luxury: 'nawab_royale',
  motorcycle: 'tejas_350r',
  bus: 'veh_121',
  truck: 'veh_127',
};

export function createVehicleInstance(
  id: string,
  type: VehicleType,
  x: number,
  z: number,
  yaw: number,
  paintHex?: string,
  rimStyle: 'chrome' | 'matte_black' | 'gold' = 'chrome',
  withSpotlight = false,
  isPlayerOwned = false,
  castShadow = true
): VehicleInstance {
  const model = getVehicleModelById(LEGACY_TYPE_TO_MODEL[type] || 'vajra_gt');
  return createVehicleFromModel(
    id,
    model,
    x,
    z,
    yaw,
    paintHex,
    rimStyle,
    withSpotlight,
    isPlayerOwned,
    castShadow
  );
}
