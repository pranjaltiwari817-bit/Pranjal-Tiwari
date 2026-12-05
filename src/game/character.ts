import * as THREE from 'three';
import {
  BeardStyle,
  ClothingItem,
  HairstyleId,
  PlayerAppearance,
} from './types';
import { CHARACTER_PRESETS, CLOTHING_CATALOG } from './worldData';

export interface CharacterAnimationInput {
  speed: number; // horizontal speed in m/s
  isSprinting: boolean;
  isCrouching: boolean;
  isAirborne: boolean;
  isRidingMoto: boolean;
  steerAngle: number;
  strafeRatio: number; // -1..1
  forwardRatio: number; // -1..1
  turnRate?: number; // angular turn speed in rad/s
}

function createFaceTexture(
  skinHex: string,
  hairHex: string,
  beard: BeardStyle
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle subsurface facial contour (forehead/cheekbone highlight + jaw shadow)
  const grad = ctx.createRadialGradient(256, 240, 40, 256, 260, 240);
  grad.addColorStop(0, 'rgba(255,226,204,0.22)');
  grad.addColorStop(0.65, 'rgba(255,220,195,0.04)');
  grad.addColorStop(1, 'rgba(55,28,16,0.24)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Cheekbone & nose-bridge highlights + subtle temple shading
  ctx.fillStyle = 'rgba(255, 232, 214, 0.14)';
  ctx.beginPath();
  ctx.ellipse(180, 268, 36, 18, -0.2, 0, Math.PI * 2);
  ctx.ellipse(332, 268, 36, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm cheek undertones
  ctx.fillStyle = 'rgba(182, 86, 66, 0.12)';
  ctx.beginPath();
  ctx.ellipse(180, 290, 32, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(332, 290, 32, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye socket shadow
  ctx.fillStyle = 'rgba(65, 35, 22, 0.14)';
  ctx.beginPath();
  ctx.ellipse(204, 236, 32, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(308, 236, 32, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beard / Stubble around jaw (lower half)
  if (beard === 'stubble' || beard === 'beard') {
    ctx.fillStyle =
      beard === 'beard' ? hairHex : 'rgba(28, 22, 20, 0.34)';
    ctx.beginPath();
    ctx.moveTo(148, 296);
    ctx.quadraticCurveTo(156, 424, 256, 444);
    ctx.quadraticCurveTo(356, 424, 364, 296);
    ctx.lineTo(332, 304);
    ctx.quadraticCurveTo(324, 388, 256, 396);
    ctx.quadraticCurveTo(188, 388, 180, 304);
    ctx.closePath();
    ctx.fill();

    // Mustache
    ctx.beginPath();
    ctx.ellipse(256, 324, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows (layered strokes)
  ctx.strokeStyle = hairHex;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(176, 208);
  ctx.quadraticCurveTo(206, 196, 232, 206);
  ctx.moveTo(280, 206);
  ctx.quadraticCurveTo(306, 196, 336, 208);
  ctx.stroke();

  // Eyes (sclera, limbal ring, warm brown iris, pupil, specular glint)
  const drawEye = (cx: number, cy: number) => {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer limbal ring
    ctx.fillStyle = '#1F120A';
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = '#4A2C18';
    ctx.beginPath();
    ctx.arc(cx, cy, 8.0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 3, cy - 3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid crease
    ctx.strokeStyle = '#2A1810';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 21, 11, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  };
  drawEye(204, 236);
  drawEye(308, 236);

  // Lips (upper + lower lip tone)
  ctx.fillStyle = '#8F4D46';
  ctx.beginPath();
  ctx.ellipse(256, 344, 26, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A8645B';
  ctx.beginPath();
  ctx.ellipse(256, 351, 24, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,25,20,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(230, 347);
  ctx.lineTo(282, 347);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFabricMaterial(
  colorHex: string,
  roughness = 0.82,
  metalness = 0.04
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness,
    metalness,
  });
}

export class RealisticHumanCharacter {
  public readonly root = new THREE.Group();
  private readonly hips = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftShoulder = new THREE.Group();
  private readonly leftElbow = new THREE.Group();
  private readonly rightShoulder = new THREE.Group();
  private readonly rightElbow = new THREE.Group();
  private readonly leftHip = new THREE.Group();
  private readonly leftKnee = new THREE.Group();
  private readonly rightHip = new THREE.Group();
  private readonly rightKnee = new THREE.Group();

  private readonly hairGroup = new THREE.Group();
  private readonly hatGroup = new THREE.Group();
  private readonly sunglassesGroup = new THREE.Group();
  private readonly watchGroup = new THREE.Group();
  private readonly collarGroup = new THREE.Group();

  private skinMat: THREE.MeshStandardMaterial;
  private faceMat: THREE.MeshStandardMaterial;
  private hairMat: THREE.MeshStandardMaterial;
  private topMat: THREE.MeshStandardMaterial;
  private topAccentMat: THREE.MeshStandardMaterial;
  private bottomMat: THREE.MeshStandardMaterial;
  private shoeMat: THREE.MeshStandardMaterial;
  private soleMat: THREE.MeshStandardMaterial;

  private upperArmSkinMeshes: THREE.Mesh[] = [];
  private forearmSkinMeshes: THREE.Mesh[] = [];
  private sleeveLongMeshes: THREE.Mesh[] = [];
  private faceTexture: THREE.CanvasTexture | null = null;

  private walkPhase = 0;
  private crouchBlend = 0;
  private sprintBlend = 0;
  private speedBlend = 0;
  private landSquash = 0;
  private wasAirborne = false;
  private baseHipY = 0.96;

  constructor(initialAppearance: PlayerAppearance, castShadow = true) {
    this.skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialAppearance.skinTone),
      roughness: 0.62,
      metalness: 0.02,
    });
    this.faceMat = new THREE.MeshStandardMaterial({
      roughness: 0.58,
      metalness: 0.02,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialAppearance.hairColor),
      roughness: 0.78,
      metalness: 0.05,
    });
    this.topMat = makeFabricMaterial('#EAE6DF', 0.8);
    this.topAccentMat = makeFabricMaterial('#C9C2B6', 0.7);
    this.bottomMat = makeFabricMaterial('#243B55', 0.85);
    this.shoeMat = makeFabricMaterial('#E5E7EB', 0.52, 0.08);
    this.soleMat = makeFabricMaterial('#1E293B', 0.85, 0.02);

    this.buildSkeleton(castShadow);
    this.applyAppearance(initialAppearance);
  }

  private buildSkeleton(castShadow: boolean): void {
    const addMesh = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number]
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // Grounded Contact Shadow Disk (ambient occlusion under feet)
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 18),
      new THREE.MeshBasicMaterial({
        color: '#000000',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.025;
    this.root.add(contactShadow);

    // Hips / Pelvis (pivot at y = 0.96)
    this.hips.position.set(0, this.baseHipY, 0);
    this.root.add(this.hips);
    addMesh(
      this.hips,
      new THREE.CapsuleGeometry(0.135, 0.08, 6, 12),
      this.bottomMat,
      [0, 0.0, 0],
      [0, 0, Math.PI / 2]
    );
    // Belt
    addMesh(
      this.hips,
      new THREE.CylinderGeometry(0.155, 0.158, 0.045, 14),
      new THREE.MeshStandardMaterial({ color: '#1F1A17', roughness: 0.45, metalness: 0.2 }),
      [0, 0.06, 0]
    );

    // Torso
    this.torso.position.set(0, 0.08, 0);
    this.hips.add(this.torso);

    // Tapered athletic chest/abdomen
    addMesh(
      this.torso,
      new THREE.CylinderGeometry(0.185, 0.148, 0.46, 14),
      this.topMat,
      [0, 0.23, 0]
    );
    // Shoulder breadth cap
    addMesh(
      this.torso,
      new THREE.CapsuleGeometry(0.09, 0.28, 6, 12),
      this.topMat,
      [0, 0.42, 0],
      [0, 0, Math.PI / 2]
    );

    // Collar / Jacket lapel group
    this.collarGroup.position.set(0, 0.46, 0);
    this.torso.add(this.collarGroup);

    // Neck & Head
    addMesh(
      this.torso,
      new THREE.CylinderGeometry(0.056, 0.064, 0.11, 12),
      this.skinMat,
      [0, 0.51, 0]
    );

    this.headGroup.position.set(0, 0.57, 0);
    this.torso.add(this.headGroup);

    // Realistic Head Cranium + Jaw (slightly elongated ellipsoid, front faces +Z!)
    const headGeo = new THREE.SphereGeometry(0.115, 20, 18);
    headGeo.scale(0.88, 1.08, 0.96);
    // Rotate sphere so UV center faces +Z nicely
    const headMesh = addMesh(
      this.headGroup,
      headGeo,
      this.faceMat,
      [0, 0.115, 0],
      [0, -Math.PI / 2, 0]
    );
    headMesh.castShadow = castShadow;

    // 3D Sculpted Nose Bridge
    addMesh(
      this.headGroup,
      new THREE.BoxGeometry(0.024, 0.048, 0.032),
      this.skinMat,
      [0, 0.11, 0.108],
      [-0.18, 0, 0]
    );
    // Ears
    addMesh(
      this.headGroup,
      new THREE.SphereGeometry(0.022, 8, 8),
      this.skinMat,
      [-0.102, 0.115, 0]
    );
    addMesh(
      this.headGroup,
      new THREE.SphereGeometry(0.022, 8, 8),
      this.skinMat,
      [0.102, 0.115, 0]
    );

    this.headGroup.add(this.hairGroup);
    this.headGroup.add(this.sunglassesGroup);
    this.headGroup.add(this.hatGroup);

    // Arms (Left & Right) with realistic hands & fingers
    const buildArm = (
      side: -1 | 1,
      shoulderGrp: THREE.Group,
      elbowGrp: THREE.Group
    ) => {
      shoulderGrp.position.set(side * 0.225, 0.42, 0);
      this.torso.add(shoulderGrp);

      // Upper sleeve
      const upperSleeve = addMesh(
        shoulderGrp,
        new THREE.CylinderGeometry(0.056, 0.049, 0.26, 10),
        this.topMat,
        [0, -0.13, 0]
      );
      this.upperArmSkinMeshes.push(upperSleeve);

      // Elbow joint
      elbowGrp.position.set(0, -0.27, 0);
      shoulderGrp.add(elbowGrp);

      // Forearm (toggles between skin for t-shirts vs sleeve for jackets/shirts)
      const forearm = addMesh(
        elbowGrp,
        new THREE.CylinderGeometry(0.044, 0.034, 0.25, 10),
        this.skinMat,
        [0, -0.125, 0]
      );
      this.forearmSkinMeshes.push(forearm);

      const longSleeve = addMesh(
        elbowGrp,
        new THREE.CylinderGeometry(0.049, 0.04, 0.24, 10),
        this.topMat,
        [0, -0.12, 0]
      );
      this.sleeveLongMeshes.push(longSleeve);

      // Watch on Left Wrist
      if (side === -1) {
        this.watchGroup.position.set(0, -0.23, 0);
        elbowGrp.add(this.watchGroup);
      }

      // Realistic Hand with Palm + Thumb + 4 Articulated Fingers
      const hand = new THREE.Group();
      hand.position.set(0, -0.26, 0);
      elbowGrp.add(hand);

      // Palm
      addMesh(
        hand,
        new THREE.BoxGeometry(0.036, 0.075, 0.068),
        this.skinMat,
        [0, -0.036, 0.004]
      );
      // Thumb
      addMesh(
        hand,
        new THREE.CapsuleGeometry(0.0085, 0.032, 4, 6),
        this.skinMat,
        [side * -0.015, -0.03, 0.036],
        [0.45, 0, side * -0.35]
      );
      // 4 Fingers (index, middle, ring, pinky)
      const fingerLengths = [0.046, 0.052, 0.047, 0.038];
      const fingerZ = [0.022, 0.007, -0.008, -0.023];
      for (let f = 0; f < 4; f++) {
        addMesh(
          hand,
          new THREE.CapsuleGeometry(0.0068, fingerLengths[f], 4, 6),
          this.skinMat,
          [side * 0.004, -0.088 - fingerLengths[f] * 0.25, fingerZ[f]],
          [0, 0, side * 0.08]
        );
      }
    };

    buildArm(-1, this.leftShoulder, this.leftElbow);
    buildArm(1, this.rightShoulder, this.rightElbow);

    // Legs (Left & Right) with realistic shoes
    const buildLeg = (
      side: -1 | 1,
      hipGrp: THREE.Group,
      kneeGrp: THREE.Group
    ) => {
      hipGrp.position.set(side * 0.1, -0.02, 0);
      this.hips.add(hipGrp);

      // Thigh
      addMesh(
        hipGrp,
        new THREE.CylinderGeometry(0.078, 0.062, 0.44, 12),
        this.bottomMat,
        [0, -0.22, 0]
      );

      kneeGrp.position.set(0, -0.45, 0);
      hipGrp.add(kneeGrp);

      // Calf
      addMesh(
        kneeGrp,
        new THREE.CylinderGeometry(0.06, 0.046, 0.44, 12),
        this.bottomMat,
        [0, -0.22, 0]
      );

      // Shoe (upper + sole + heel)
      const foot = new THREE.Group();
      foot.position.set(0, -0.44, 0.03);
      kneeGrp.add(foot);

      addMesh(
        foot,
        new THREE.BoxGeometry(0.095, 0.055, 0.21),
        this.shoeMat,
        [0, -0.015, 0.03]
      );
      addMesh(
        foot,
        new THREE.BoxGeometry(0.1, 0.022, 0.22),
        this.soleMat,
        [0, -0.048, 0.03]
      );
    };

    buildLeg(-1, this.leftHip, this.leftKnee);
    buildLeg(1, this.rightHip, this.rightKnee);
  }

  public applyAppearance(appearance: PlayerAppearance): void {
    const preset =
      CHARACTER_PRESETS.find((p) => p.id === appearance.characterId) ||
      CHARACTER_PRESETS[0];

    this.root.scale.set(
      preset.buildScale.shoulder,
      preset.buildScale.height,
      preset.buildScale.chest
    );

    // Skin & Face Texture
    this.skinMat.color.set(appearance.skinTone);
    this.hairMat.color.set(appearance.hairColor);
    if (this.faceTexture) this.faceTexture.dispose();
    this.faceTexture = createFaceTexture(
      appearance.skinTone,
      appearance.hairColor,
      appearance.beardStyle
    );
    this.faceMat.map = this.faceTexture;
    this.faceMat.needsUpdate = true;

    // Clothing lookup
    const findItem = (id: string): ClothingItem | undefined =>
      CLOTHING_CATALOG.find((c) => c.id === id);

    const top = findItem(appearance.topId) || CLOTHING_CATALOG[0];
    const bottom =
      findItem(appearance.bottomId) ||
      CLOTHING_CATALOG.find((c) => c.category === 'bottom')!;
    const shoes =
      findItem(appearance.shoesId) ||
      CLOTHING_CATALOG.find((c) => c.category === 'shoes')!;
    const sunglasses = findItem(appearance.sunglassesId);
    const watch = findItem(appearance.watchId);
    const hat = findItem(appearance.hatId);

    this.topMat.color.set(top.primaryColor);
    this.topAccentMat.color.set(top.secondaryColor || top.primaryColor);
    this.bottomMat.color.set(bottom.primaryColor);
    this.shoeMat.color.set(shoes.primaryColor);
    this.soleMat.color.set(shoes.secondaryColor || '#1F2937');

    // Long vs short sleeves based on top style
    const isShortSleeve = top.topStyle === 'tshirt';
    this.sleeveLongMeshes.forEach((m) => {
      m.visible = !isShortSleeve;
    });
    this.forearmSkinMeshes.forEach((m) => {
      m.visible = isShortSleeve;
    });

    // Rebuild collar / jacket / traditional Indian tunic details
    this.clearGroup(this.collarGroup);
    if (top.topStyle === 'kurta_traditional' || top.topStyle === 'sherwani') {
      // Flowing lower kurta/sherwani hem extending over upper thighs
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.21, 0.34, 14),
        this.topMat
      );
      skirt.position.set(0, -0.5, 0);
      this.collarGroup.add(skirt);

      // Stand-up Mandarin Bandhgala Collar
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.084, 0.055, 12, 1, true),
        this.topAccentMat
      );
      collar.material.side = THREE.DoubleSide;
      this.collarGroup.add(collar);

      // Decorative front placket & gold buttons
      const placket = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.44, 0.024),
        this.topAccentMat
      );
      placket.position.set(0, -0.22, 0.166);
      this.collarGroup.add(placket);

      if (top.topStyle === 'sherwani') {
        const sash = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.56, 0.35),
          this.topAccentMat
        );
        sash.position.set(0.02, -0.21, 0);
        sash.rotation.z = -0.45;
        this.collarGroup.add(sash);
      }
    } else if (top.topStyle === 'jacket' || top.topStyle === 'track_jacket' || top.topStyle === 'kurta_jacket') {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.095, 0.06, 12, 1, true),
        this.topAccentMat
      );
      collar.material.side = THREE.DoubleSide;
      this.collarGroup.add(collar);
      // Zipper / Placket strip down front
      const zip = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.42, 0.02),
        this.topAccentMat
      );
      zip.position.set(0, -0.22, 0.165);
      this.collarGroup.add(zip);
    } else if (top.topStyle === 'shirt') {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.016, 6, 12),
        this.topMat
      );
      collar.rotation.x = Math.PI / 2;
      this.collarGroup.add(collar);
    }

    this.rebuildHair(appearance.hairstyle);
    this.rebuildHat(hat?.hatStyle || 'none', hat?.primaryColor, hat?.secondaryColor);
    this.rebuildSunglasses(
      sunglasses?.sunglassesStyle || 'none',
      sunglasses?.primaryColor,
      sunglasses?.secondaryColor
    );
    this.rebuildWatch(watch?.watchStyle || 'none', watch?.primaryColor, watch?.secondaryColor);
  }

  private clearGroup(grp: THREE.Group): void {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }
  }

  private rebuildHair(style: HairstyleId): void {
    this.clearGroup(this.hairGroup);

    // Base scalp cap
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.hairMat
    );
    cap.scale.set(0.89, 1.05, 0.98);
    cap.position.set(0, 0.125, -0.01);
    this.hairGroup.add(cap);

    if (style === 'pompadour') {
      const crest = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.048, 0.09, 6, 10),
        this.hairMat
      );
      crest.rotation.x = Math.PI / 2 - 0.25;
      crest.position.set(0, 0.225, 0.03);
      this.hairGroup.add(crest);
    } else if (style === 'sidepart') {
      const sweep = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.055, 0.16),
        this.hairMat
      );
      sweep.position.set(0.015, 0.215, 0.01);
      sweep.rotation.z = -0.14;
      this.hairGroup.add(sweep);
    } else if (style === 'fade') {
      const topPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.088, 0.045, 12),
        this.hairMat
      );
      topPad.position.set(0, 0.225, 0.005);
      this.hairGroup.add(topPad);
    }
  }

  private rebuildHat(
    style: string,
    primary = '#1E293B',
    secondary = '#F59E0B'
  ): void {
    this.clearGroup(this.hatGroup);
    if (style === 'none') return;

    const hatMat = makeFabricMaterial(primary, 0.78);
    const bandMat = makeFabricMaterial(secondary, 0.6);

    if (style === 'cap') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        hatMat
      );
      dome.scale.set(0.92, 0.98, 1.02);
      dome.position.set(0, 0.14, -0.005);
      this.hatGroup.add(dome);

      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.125, 0.012, 14, 1, false, -0.9, 1.8),
        bandMat
      );
      visor.position.set(0, 0.16, 0.06);
      visor.rotation.x = 0.15;
      this.hatGroup.add(visor);
    } else if (style === 'fedora') {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.012, 18),
        hatMat
      );
      brim.position.set(0, 0.175, 0);
      this.hatGroup.add(brim);

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.112, 0.095, 16),
        hatMat
      );
      crown.position.set(0, 0.225, 0);
      this.hatGroup.add(crown);

      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.114, 0.114, 0.022, 16),
        bandMat
      );
      band.position.set(0, 0.19, 0);
      this.hatGroup.add(band);
    } else if (style === 'flatcap') {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.122, 14, 10),
        hatMat
      );
      body.scale.set(0.95, 0.45, 1.15);
      body.position.set(0, 0.185, 0.015);
      this.hatGroup.add(body);
    } else if (style === 'pagdi') {
      // Royal Indian folded Safa / Pagdi turban
      const baseWrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.042, 10, 18),
        hatMat
      );
      baseWrap.rotation.x = Math.PI / 2;
      baseWrap.position.set(0, 0.18, 0);
      this.hatGroup.add(baseWrap);

      const upperWrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.036, 10, 18),
        hatMat
      );
      upperWrap.rotation.set(Math.PI / 2 + 0.15, 0.2, 0);
      upperWrap.position.set(0, 0.22, -0.005);
      this.hatGroup.add(upperWrap);

      const crownCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.106, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        hatMat
      );
      crownCap.position.set(0, 0.19, 0);
      this.hatGroup.add(crownCap);

      // Gold kalgi ornament in front
      const kalgi = new THREE.Mesh(
        new THREE.ConeGeometry(0.024, 0.08, 8),
        bandMat
      );
      kalgi.position.set(0.02, 0.24, 0.115);
      kalgi.rotation.x = 0.25;
      this.hatGroup.add(kalgi);
    }
  }

  private rebuildSunglasses(
    style: string,
    frameColor = '#D4AF37',
    lensColor = '#0F172A'
  ): void {
    this.clearGroup(this.sunglassesGroup);
    if (style === 'none') return;

    const frameMat = new THREE.MeshStandardMaterial({
      color: frameColor,
      roughness: 0.25,
      metalness: 0.85,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: lensColor,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    });

    const lensW = style === 'sport' ? 0.048 : 0.04;
    const lensH = style === 'aviator' ? 0.032 : 0.026;
    const leftLens = new THREE.Mesh(
      new THREE.BoxGeometry(lensW, lensH, 0.008),
      lensMat
    );
    leftLens.position.set(-0.032, 0.125, 0.108);
    this.sunglassesGroup.add(leftLens);

    const rightLens = new THREE.Mesh(
      new THREE.BoxGeometry(lensW, lensH, 0.008),
      lensMat
    );
    rightLens.position.set(0.032, 0.125, 0.108);
    this.sunglassesGroup.add(rightLens);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.135, 0.007, 0.009),
      frameMat
    );
    bridge.position.set(0, 0.136, 0.109);
    this.sunglassesGroup.add(bridge);
  }

  private rebuildWatch(
    style: string,
    bandColor = '#CBD5E1',
    dialColor = '#0F172A'
  ): void {
    this.clearGroup(this.watchGroup);
    if (style === 'none') return;

    const metal = style === 'gold' || style === 'steel';
    const bandMat = new THREE.MeshStandardMaterial({
      color: bandColor,
      roughness: metal ? 0.24 : 0.72,
      metalness: metal ? 0.88 : 0.08,
    });
    const dialMat = new THREE.MeshStandardMaterial({
      color: dialColor,
      roughness: 0.15,
      metalness: 0.35,
    });

    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.043, 0.026, 12),
      bandMat
    );
    this.watchGroup.add(strap);

    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12),
      dialMat
    );
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(-0.041, 0, 0);
    this.watchGroup.add(bezel);
  }

  public updateAnimation(dt: number, input: CharacterAnimationInput): void {
    const targetSpeed = THREE.MathUtils.clamp(input.speed / 7.5, 0, 1);
    this.speedBlend = THREE.MathUtils.damp(this.speedBlend, targetSpeed, 10, dt);
    this.sprintBlend = THREE.MathUtils.damp(
      this.sprintBlend,
      input.isSprinting && input.speed > 2 ? 1 : 0,
      9,
      dt
    );
    this.crouchBlend = THREE.MathUtils.damp(
      this.crouchBlend,
      input.isCrouching ? 1 : 0,
      12,
      dt
    );

    if (this.wasAirborne && !input.isAirborne) {
      this.landSquash = 0.16;
    }
    this.wasAirborne = input.isAirborne;
    this.landSquash = THREE.MathUtils.damp(this.landSquash, 0, 14, dt);

    if (input.isRidingMoto) {
      // Seated motorcycle riding pose
      this.hips.position.y = 0.78;
      this.hips.rotation.x = 0.18;
      this.torso.rotation.x = 0.22;
      this.torso.rotation.z = -input.steerAngle * 0.2;
      this.leftShoulder.rotation.set(-0.95, 0, 0.15);
      this.rightShoulder.rotation.set(-0.95, 0, -0.15);
      this.leftElbow.rotation.set(-0.45, 0, 0);
      this.rightElbow.rotation.set(-0.45, 0, 0);
      this.leftHip.rotation.set(-0.75, 0, 0.32);
      this.rightHip.rotation.set(-0.75, 0, -0.32);
      this.leftKnee.rotation.set(1.15, 0, 0);
      this.rightKnee.rotation.set(1.15, 0, 0);
      return;
    }

    const cycleFreq = 6.5 + this.sprintBlend * 5.0;
    if (input.speed > 0.25 && !input.isAirborne) {
      this.walkPhase += dt * cycleFreq * (0.5 + 0.5 * this.speedBlend);
    }

    const swingAmp =
      (0.45 + this.sprintBlend * 0.38) *
      this.speedBlend *
      (1 - this.crouchBlend * 0.3);
    const dirSign = input.forwardRatio < -0.2 ? -1 : 1;
    const s = Math.sin(this.walkPhase) * dirSign;
    const c = Math.cos(this.walkPhase);

    // Subtle idle breathing
    const idleTime = performance.now() * 0.002;
    const breath = Math.sin(idleTime) * 0.015;

    // Hip height & bounce + landing compression
    const walkBob = Math.abs(c) * 0.045 * this.speedBlend;
    const crouchDrop = this.crouchBlend * 0.28;
    this.hips.position.y = this.baseHipY - crouchDrop - this.landSquash + walkBob;
    this.hips.rotation.y = s * 0.08;
    this.hips.rotation.x = this.crouchBlend * 0.25 + this.landSquash * 0.8;

    // Turning lean & head anticipation
    const turnLead = THREE.MathUtils.clamp(input.turnRate ?? 0, -3, 3);

    // Torso lean & twist
    this.torso.rotation.x =
      0.04 + this.sprintBlend * 0.22 + this.crouchBlend * 0.22 + breath + this.landSquash * 1.1;
    this.torso.rotation.y = -s * 0.12 + turnLead * 0.05;
    this.torso.rotation.z = THREE.MathUtils.damp(
      this.torso.rotation.z,
      -input.strafeRatio * 0.1 - turnLead * 0.04,
      8,
      dt
    );

    if (input.isAirborne) {
      this.leftHip.rotation.x = -0.55;
      this.rightHip.rotation.x = 0.25;
      this.leftKnee.rotation.x = 0.85;
      this.rightKnee.rotation.x = 0.4;
      this.leftShoulder.rotation.set(-0.6, 0, 0.25);
      this.rightShoulder.rotation.set(-0.6, 0, -0.25);
      this.leftElbow.rotation.x = -0.7;
      this.rightElbow.rotation.x = -0.7;
      return;
    }

    // Leg Stride
    const crouchKnee = this.crouchBlend * 0.72 + this.landSquash * 1.8;
    const crouchHip = -this.crouchBlend * 0.58 - this.landSquash * 1.2;

    this.leftHip.rotation.set(crouchHip + s * swingAmp, 0, 0.02);
    this.rightHip.rotation.set(crouchHip - s * swingAmp, 0, -0.02);

    this.leftKnee.rotation.set(
      crouchKnee + Math.max(0, -s) * (0.65 + this.sprintBlend * 0.5) * this.speedBlend,
      0,
      0
    );
    this.rightKnee.rotation.set(
      crouchKnee + Math.max(0, s) * (0.65 + this.sprintBlend * 0.5) * this.speedBlend,
      0,
      0
    );

    // Opposite Arm Swing
    const armSwing = swingAmp * 0.85;
    this.leftShoulder.rotation.set(
      -s * armSwing - this.crouchBlend * 0.2,
      0,
      0.06
    );
    this.rightShoulder.rotation.set(
      s * armSwing - this.crouchBlend * 0.2,
      0,
      -0.06
    );

    const elbowBend =
      -0.18 - this.speedBlend * (0.38 + this.sprintBlend * 0.55);
    this.leftElbow.rotation.set(
      elbowBend - Math.max(0, s) * 0.3 * this.speedBlend,
      0,
      0
    );
    this.rightElbow.rotation.set(
      elbowBend - Math.max(0, -s) * 0.3 * this.speedBlend,
      0,
      0
    );

    // Head subtle counter-balance + look lead into turns
    this.headGroup.rotation.x = -this.torso.rotation.x * 0.55;
    this.headGroup.rotation.y = THREE.MathUtils.damp(
      this.headGroup.rotation.y,
      turnLead * 0.14,
      10,
      dt
    );
  }

  public dispose(): void {
    if (this.faceTexture) this.faceTexture.dispose();
    this.root.traverse((obj) => {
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
