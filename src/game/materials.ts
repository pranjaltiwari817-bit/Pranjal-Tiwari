import * as THREE from 'three';

export interface WorldMaterialLibrary {
  asphaltHighway: THREE.MeshStandardMaterial;
  asphaltCity: THREE.MeshStandardMaterial;
  villageDirt: THREE.MeshStandardMaterial;
  grassTerrain: THREE.MeshStandardMaterial;
  sandstoneTemple: THREE.MeshStandardMaterial;
  sandstoneCarved: THREE.MeshStandardMaterial;
  goldOrnament: THREE.MeshStandardMaterial;
  concreteBridge: THREE.MeshStandardMaterial;
  waterRiver: THREE.MeshPhysicalMaterial;
  waterUniforms: { uTime: { value: number } };
  buildingFacades: THREE.MeshStandardMaterial[];
  buildingEmissiveWindows: THREE.MeshStandardMaterial[];
  terracottaRoof: THREE.MeshStandardMaterial;
  shopAwningRed: THREE.MeshStandardMaterial;
  shopAwningSaffron: THREE.MeshStandardMaterial;
  shopAwningTeal: THREE.MeshStandardMaterial;
  railTrack: THREE.MeshStandardMaterial;
  farmCropGreen: THREE.MeshStandardMaterial;
  farmCropGold: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeBumpTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  // Keep linear colorSpace (NoColorSpace) for bump/roughness data maps
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createWorldMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): WorldMaterialLibrary {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Highway Asphalt (4-lane with yellow divider & white edge lines)
  const highwayTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#262930';
        ctx.fillRect(0, 0, w, h);
        // Aggregate grain
        for (let i = 0; i < 1800; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const v = 30 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
          ctx.fillRect(x, y, 2, 2);
        }
        // Outer white shoulder lines
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(10, 0, 5, h);
        ctx.fillRect(w - 15, 0, 5, h);
        // Double yellow center divider
        ctx.fillStyle = '#EAB308';
        ctx.fillRect(w / 2 - 5, 0, 3, h);
        ctx.fillRect(w / 2 + 2, 0, 3, h);
        // Dashed lane markers
        ctx.fillStyle = 'rgba(241,245,249,0.75)';
        for (let y = 12; y < h; y += 64) {
          ctx.fillRect(w * 0.27, y, 3, 32);
          ctx.fillRect(w * 0.73, y, 3, 32);
        }
      },
      1,
      1,
      aniso
    )
  );

  // City Asphalt (2-lane)
  const cityRoadTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#2B2F37';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1400; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const v = 34 + Math.floor(Math.random() * 20);
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
          ctx.fillRect(x, y, 2, 2);
        }
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(8, 0, 4, h);
        ctx.fillRect(w - 12, 0, 4, h);
        ctx.fillStyle = '#F59E0B';
        for (let y = 14; y < h; y += 56) {
          ctx.fillRect(w / 2 - 2, y, 4, 28);
        }
      },
      1,
      1,
      aniso
    )
  );

  // Rural Village Dirt / Brick Road
  const villageTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#7C6247';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.fillStyle = i % 2 === 0 ? '#6A513A' : '#8D7254';
          ctx.fillRect(x, y, 3, 3);
        }
      },
      1,
      1,
      aniso
    )
  );

  // Countryside Grass & Soil
  const grassTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#4B6B3B';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2400; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const r = Math.random();
          ctx.fillStyle =
            r < 0.33 ? '#3E5C31' : r < 0.66 ? '#5A7B45' : '#657343';
          ctx.fillRect(x, y, 3, 3);
        }
      },
      140,
      140,
      aniso
    )
  );

  // Pink/Cream Bansi Paharpur Sandstone for Ram Mandir & Heritage Arches
  const sandstoneTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#D9A782';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const rowH = h / rows;
        for (let r = 0; r < rows; r++) {
          const y = r * rowH;
          ctx.strokeStyle = 'rgba(130, 82, 52, 0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
          const cols = 4;
          const offset = (r % 2) * (w / cols / 2);
          for (let c = 0; c < cols; c++) {
            const x = (c * (w / cols) + offset) % w;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + rowH);
            ctx.stroke();
          }
        }
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle =
            i % 2 === 0
              ? 'rgba(255,240,225,0.12)'
              : 'rgba(120,70,40,0.1)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      },
      2,
      2,
      aniso
    )
  );

  // Ornate Carved Temple Relief Texture
  const carvedTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#CE9369';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#8F5836';
        ctx.lineWidth = 3;
        for (let y = 16; y < h; y += 32) {
          ctx.strokeRect(8, y - 10, w - 16, 20);
          for (let x = 24; x < w - 16; x += 32) {
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      },
      2,
      4,
      aniso
    )
  );

  // Building Facade Generator (various Indian urban & modern palettes)
  const facadeSpecs = [
    { wall: '#D6CFC2', frame: '#8E8577', win: '#2B3A4A', lit: '#FDE68A' }, // Cream residential
    { wall: '#B86B4B', frame: '#7C422B', win: '#1E293B', lit: '#FDBA74' }, // Brick / Nawabi
    { wall: '#CBD5E1', frame: '#64748B', win: '#1D4ED8', lit: '#BAE6FD' }, // Glass tower
    { wall: '#E5D3B3', frame: '#9A8363', win: '#334155', lit: '#FEF08A' }, // Market plaster
    { wall: '#94A3B8', frame: '#475569', win: '#0F172A', lit: '#FDE047' }, // Commercial grey
  ];

  const buildingFacades: THREE.MeshStandardMaterial[] = [];
  const buildingEmissiveWindows: THREE.MeshStandardMaterial[] = [];

  for (const spec of facadeSpecs) {
    const facadeTex = trackTex(
      makeCanvasTexture(
        256,
        256,
        (ctx, w, h) => {
          ctx.fillStyle = spec.wall;
          ctx.fillRect(0, 0, w, h);
          const cols = 4;
          const rows = 4;
          const padX = 12;
          const padY = 14;
          const cw = w / cols;
          const ch = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              ctx.fillStyle = spec.frame;
              ctx.fillRect(c * cw + padX - 2, r * ch + padY - 2, cw - padX * 2 + 4, ch - padY * 2 + 4);
              ctx.fillStyle = spec.win;
              ctx.fillRect(c * cw + padX, r * ch + padY, cw - padX * 2, ch - padY * 2);
              // Subtle sky reflection gradient
              ctx.fillStyle = 'rgba(255,255,255,0.12)';
              ctx.fillRect(c * cw + padX + 2, r * ch + padY + 2, (cw - padX * 2) * 0.4, ch - padY * 2 - 4);
            }
          }
        },
        1,
        1,
        aniso
      )
    );

    const emissiveTex = trackTex(
      makeCanvasTexture(
        256,
        256,
        (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const cols = 4;
          const rows = 4;
          const padX = 12;
          const padY = 14;
          const cw = w / cols;
          const ch = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              if ((r * 7 + c * 13) % 3 !== 0) {
                ctx.fillStyle = spec.lit;
                ctx.fillRect(c * cw + padX, r * ch + padY, cw - padX * 2, ch - padY * 2);
              }
            }
          }
        },
        1,
        1,
        aniso
      )
    );

    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: facadeTex,
        emissiveMap: emissiveTex,
        emissive: new THREE.Color('#FFCF70'),
        emissiveIntensity: 0.0,
        roughness: 0.72,
        metalness: 0.12,
      })
    );
    buildingFacades.push(mat);
    buildingEmissiveWindows.push(mat);
  }

  // Linear-space procedural bump maps for micro-surface light reflections
  const asphaltBump = trackTex(
    makeBumpTexture(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 2400; i++) {
          const v = 90 + Math.floor(Math.random() * 80);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
        }
      },
      2,
      2,
      aniso
    )
  );

  const stoneBump = trackTex(
    makeBumpTexture(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#909090';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#383838';
        ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) {
          const y = r * 32;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(s, y);
          ctx.stroke();
        }
        for (let i = 0; i < 900; i++) {
          const v = 110 + Math.floor(Math.random() * 50);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
        }
      },
      2,
      2,
      aniso
    )
  );

  const waterRippleBump = trackTex(
    makeBumpTexture(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 4) {
          for (let x = 0; x < s; x += 4) {
            const v = Math.floor(
              128 +
                Math.sin((x / s) * Math.PI * 6) *
                  Math.cos((y / s) * Math.PI * 6) *
                  55
            );
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x, y, 4, 4);
          }
        }
      },
      60,
      6,
      aniso
    )
  );

  // Animated River Water Shader via onBeforeCompile on MeshPhysicalMaterial
  const waterUniforms = { uTime: { value: 0 } };
  const waterRiver = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#165464'),
      roughness: 0.1,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45,
      bumpMap: waterRippleBump,
      bumpScale: 0.14,
      transparent: true,
      opacity: isSoftwareGl ? 0.88 : 0.92,
    })
  );
  waterRiver.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.z += sin(position.x * 0.08 + uTime * 1.8) * 0.18 + cos(position.y * 0.11 + uTime * 1.3) * 0.14;`
      );
  };

  return {
    asphaltHighway: trackMat(
      new THREE.MeshStandardMaterial({
        map: highwayTex,
        bumpMap: asphaltBump,
        bumpScale: 0.05,
        roughness: 0.82,
        metalness: 0.08,
        envMapIntensity: 0.9,
      })
    ),
    asphaltCity: trackMat(
      new THREE.MeshStandardMaterial({
        map: cityRoadTex,
        bumpMap: asphaltBump,
        bumpScale: 0.04,
        roughness: 0.85,
        metalness: 0.06,
        envMapIntensity: 0.85,
      })
    ),
    villageDirt: trackMat(
      new THREE.MeshStandardMaterial({
        map: villageTex,
        bumpMap: asphaltBump,
        bumpScale: 0.06,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    grassTerrain: trackMat(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    sandstoneTemple: trackMat(
      new THREE.MeshStandardMaterial({
        map: sandstoneTex,
        bumpMap: stoneBump,
        bumpScale: 0.09,
        roughness: 0.74,
        metalness: 0.05,
      })
    ),
    sandstoneCarved: trackMat(
      new THREE.MeshStandardMaterial({
        map: carvedTex,
        bumpMap: stoneBump,
        bumpScale: 0.11,
        roughness: 0.7,
        metalness: 0.08,
      })
    ),
    goldOrnament: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EAB308',
        roughness: 0.22,
        metalness: 0.92,
      })
    ),
    concreteBridge: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8D95A0',
        roughness: 0.86,
        metalness: 0.05,
      })
    ),
    waterRiver,
    waterUniforms,
    buildingFacades,
    buildingEmissiveWindows,
    terracottaRoof: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#9A4632',
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    shopAwningRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#B91C1C',
        roughness: 0.75,
        metalness: 0.05,
      })
    ),
    shopAwningSaffron: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D97706',
        roughness: 0.75,
        metalness: 0.05,
      })
    ),
    shopAwningTeal: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0F766E',
        roughness: 0.75,
        metalness: 0.05,
      })
    ),
    railTrack: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.45,
        metalness: 0.75,
      })
    ),
    farmCropGreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#4D7C0F',
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    farmCropGold: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CA8A04',
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
