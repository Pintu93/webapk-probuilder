import * as THREE from 'three';

class ProceduralTextureLibrary {
  private cache = new Map<string, THREE.CanvasTexture>();
  private maxAniso = 8;

  public setMaxAnisotropy(val: number) {
    this.maxAniso = Math.max(1, val);
    this.cache.forEach((tex) => {
      tex.anisotropy = this.maxAniso;
    });
  }

  private finalizeColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  private finalizeDataTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = this.maxAniso;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  private makeCanvas(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  public getTerrainTex(): THREE.CanvasTexture {
    const hit = this.cache.get('terrain');
    if (hit) return hit;
    const c = this.makeCanvas(512, 512);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c4c8b8';
    ctx.fillRect(0, 0, 512, 512);
    // Natural multi-scale soil, grass thatch, and mineral grit micro-contrast
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(84,72,54,0.09)' : 'rgba(62,78,48,0.08)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 24, 6 + Math.random() * 16, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 11000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 1 + Math.random() * 2.8;
      const h = 1 + Math.random() * 3.8;
      const pick = i % 4;
      ctx.fillStyle =
        pick === 0
          ? 'rgba(218,220,204,0.14)'
          : pick === 1
            ? 'rgba(72,88,56,0.28)'
            : pick === 2
              ? 'rgba(122,102,74,0.24)'
              : 'rgba(46,56,36,0.22)';
      ctx.fillRect(x, y, w, h);
    }
    const tex = this.finalizeColorTex(c, 58, 58);
    this.cache.set('terrain', tex);
    return tex;
  }

  public getTerrainBumpTex(): THREE.CanvasTexture {
    const hit = this.cache.get('terrainBump');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4800; i++) {
      const v = 86 + Math.floor(Math.random() * 92);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3.5, 2 + Math.random() * 3.5);
    }
    const tex = this.finalizeDataTex(c, 58, 58);
    this.cache.set('terrainBump', tex);
    return tex;
  }

  public getBarkTex(): THREE.CanvasTexture {
    const hit = this.cache.get('bark');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#4e3b2b';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 4) {
      const shade = 48 + Math.floor(Math.random() * 36);
      ctx.fillStyle = `rgba(${shade + 12}, ${shade}, ${shade - 10}, 0.55)`;
      ctx.fillRect(x, 0, 2 + Math.random() * 3, 256);
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(26,18,12,0.42)' : 'rgba(116,94,72,0.22)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 10 + Math.random() * 26);
    }
    const tex = this.finalizeColorTex(c, 2, 3);
    this.cache.set('bark', tex);
    return tex;
  }

  public getFoliageTex(): THREE.CanvasTexture {
    const hit = this.cache.get('foliage');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#d8dfd2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const pick = i % 3;
      ctx.fillStyle =
        pick === 0
          ? 'rgba(42,68,36,0.42)'
          : pick === 1
            ? 'rgba(72,102,54,0.34)'
            : 'rgba(182,198,154,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + Math.random() * 5, 1.5 + Math.random() * 3, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('foliage', tex);
    return tex;
  }

  public getHideTex(): THREE.CanvasTexture {
    const hit = this.cache.get('hide');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e5e2dc';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) {
      const v = 160 + Math.floor(Math.random() * 75);
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.35)`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 3 + Math.random() * 5);
    }
    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('hide', tex);
    return tex;
  }

  public getAsphaltTex(): THREE.CanvasTexture {
    const hit = this.cache.get('asphalt');
    if (hit) return hit;
    const c = this.makeCanvas(256, 512);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, 256, 512);
    // Fine asphalt aggregate speckles
    for (let i = 0; i < 6500; i++) {
      const v = 32 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.55)`;
      ctx.fillRect(Math.random() * 256, Math.random() * 512, 2, 2);
    }
    // Subtle tire wear tracks
    ctx.fillStyle = 'rgba(18,20,24,0.34)';
    ctx.fillRect(58, 0, 32, 512);
    ctx.fillRect(166, 0, 32, 512);
    // White shoulder lines
    ctx.fillStyle = 'rgba(218,222,228,0.72)';
    ctx.fillRect(14, 0, 7, 512);
    ctx.fillRect(235, 0, 7, 512);
    // Weathered yellow center highway lines
    ctx.fillStyle = '#c49622';
    ctx.fillRect(121, 0, 5, 512);
    ctx.fillRect(130, 0, 5, 512);
    const tex = this.finalizeColorTex(c, 1, 24);
    this.cache.set('asphalt', tex);
    return tex;
  }

  public getSkyTex(): THREE.CanvasTexture {
    const hit = this.cache.get('sky');
    if (hit) return hit;
    const c = this.makeCanvas(1024, 512);
    const ctx = c.getContext('2d')!;
    // Realistic atmospheric Rayleigh daylight-to-golden-horizon gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#184173');
    grad.addColorStop(0.28, '#3d74a8');
    grad.addColorStop(0.55, '#7aaad0');
    grad.addColorStop(0.76, '#c2cfd8');
    grad.addColorStop(0.88, '#ddd2c2');
    grad.addColorStop(1.0, '#c8beae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle realistic solar scattering halo
    const sunGlow = ctx.createRadialGradient(740, 336, 10, 740, 336, 230);
    sunGlow.addColorStop(0.0, 'rgba(255,250,235,0.92)');
    sunGlow.addColorStop(0.18, 'rgba(255,235,198,0.48)');
    sunGlow.addColorStop(0.52, 'rgba(240,210,175,0.16)');
    sunGlow.addColorStop(1.0, 'rgba(235,205,170,0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, 1024, 512);

    // Soft feathered layered stratocumulus clouds
    for (let i = 0; i < 64; i++) {
      const cx = (i * 89) % 1024;
      const cy = 152 + (i % 7) * 26 + Math.sin(i * 1.9) * 14;
      const rx = 46 + (i % 5) * 24;
      const ry = 10 + (i % 4) * 6;
      const cloudGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cloudGrad.addColorStop(0, 'rgba(248, 246, 242, 0.28)');
      cloudGrad.addColorStop(0.6, 'rgba(218, 224, 232, 0.14)');
      cloudGrad.addColorStop(1, 'rgba(200, 210, 222, 0)');
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = this.finalizeColorTex(c);
    this.cache.set('sky', tex);
    return tex;
  }

  public getWaterBumpTex(): THREE.CanvasTexture {
    const hit = this.cache.get('waterBump');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const rx = 8 + Math.random() * 24;
      const ry = 2 + Math.random() * 5;
      const v = i % 2 === 0 ? 185 : 75;
      ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = this.finalizeDataTex(c, 36, 36);
    this.cache.set('waterBump', tex);
    return tex;
  }

  public getBuildingWallTex(): THREE.CanvasTexture {
    const hit = this.cache.get('wall');
    if (hit) return hit;
    const c = this.makeCanvas(512, 512);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c4bdb0';
    ctx.fillRect(0, 0, 512, 512);
    // Architectural precast concrete slabs + subtle grime
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,84,72,0.12)' : 'rgba(250,246,238,0.12)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 9, 2 + Math.random() * 4);
    }
    ctx.strokeStyle = 'rgba(62,58,52,0.34)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    // Realistic weathered base plinth stain
    const grime = ctx.createLinearGradient(0, 380, 0, 512);
    grime.addColorStop(0, 'rgba(42,38,32,0)');
    grime.addColorStop(1, 'rgba(42,38,32,0.38)');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 380, 512, 132);

    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('wall', tex);
    return tex;
  }

  public getCorrugatedMetalTex(): THREE.CanvasTexture {
    const hit = this.cache.get('corrugated');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    for (let x = 0; x < 256; x += 8) {
      const grad = ctx.createLinearGradient(x, 0, x + 8, 0);
      grad.addColorStop(0, '#5a6573');
      grad.addColorStop(0.45, '#8c97a6');
      grad.addColorStop(1, '#444d58');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 8, 256);
    }
    // Subtle industrial rust streaks
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = 'rgba(138, 72, 34, 0.16)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 12, 14 + Math.random() * 44);
    }
    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('corrugated', tex);
    return tex;
  }

  public getTerracottaTex(): THREE.CanvasTexture {
    const hit = this.cache.get('terracotta');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#a84c27';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        const shade = (x + y) % 32 === 0 ? '#bd5c33' : '#96401f';
        ctx.fillStyle = shade;
        ctx.fillRect(x + 1, y + 1, 14, 13);
        ctx.fillStyle = 'rgba(42,16,8,0.34)';
        ctx.fillRect(x, y + 14, 16, 2);
      }
    }
    const tex = this.finalizeColorTex(c, 4, 4);
    this.cache.set('terracotta', tex);
    return tex;
  }

  public getWoodPlankTex(): THREE.CanvasTexture {
    const hit = this.cache.get('woodPlank');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    const tones = ['#6e482b', '#5d3c23', '#7c5334', '#52341e'];
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = tones[(y / 32) % tones.length];
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(20,12,6,0.5)';
      ctx.fillRect(0, y + 30, 256, 2);
      for (let g = 0; g < 14; g++) {
        ctx.fillStyle = 'rgba(35,20,10,0.16)';
        ctx.fillRect(0, y + Math.random() * 28, 256, 1.5);
      }
    }
    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('woodPlank', tex);
    return tex;
  }

  public getCarbonFiberTex(): THREE.CanvasTexture {
    const hit = this.cache.get('carbon');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        ctx.fillStyle = (x + y) % 16 === 0 ? '#272c35' : '#1b1f26';
        ctx.fillRect(x, y, 4, 4);
        ctx.fillStyle = (x + y) % 16 === 0 ? '#1b1f26' : '#2d333d';
        ctx.fillRect(x + 4, y + 4, 4, 4);
      }
    }
    const tex = this.finalizeColorTex(c, 6, 6);
    this.cache.set('carbon', tex);
    return tex;
  }

  public getTacticalFabricTex(): THREE.CanvasTexture {
    const hit = this.cache.get('tacticalFabric');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#d4d8dc';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(40,48,58,0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 128; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    const tex = this.finalizeColorTex(c, 3, 3);
    this.cache.set('tacticalFabric', tex);
    return tex;
  }

  public getCanyonGroundTex(): THREE.CanvasTexture {
    const hit = this.cache.get('canyonGround');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const v = 212 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    const tex = this.finalizeColorTex(c, 18, 22);
    this.cache.set('canyonGround', tex);
    return tex;
  }

  public getSandstoneTex(): THREE.CanvasTexture {
    const hit = this.cache.get('sandstone');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    const bands = ['#8d5a3b', '#a86e48', '#73462c', '#b98258', '#683f28', '#9c6644'];
    let y = 0;
    for (let i = 0; i < 20; i++) {
      const h = 10 + Math.floor(Math.random() * 14);
      ctx.fillStyle = bands[i % bands.length];
      ctx.fillRect(0, y, 256, h + 2);
      y += h;
    }
    for (let n = 0; n < 2000; n++) {
      ctx.fillStyle = n % 2 === 0 ? 'rgba(40,22,12,0.18)' : 'rgba(245,215,175,0.13)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 8, 2);
    }
    const tex = this.finalizeColorTex(c, 2, 2);
    this.cache.set('sandstone', tex);
    return tex;
  }

  public getWaterfallTex(): THREE.CanvasTexture {
    const hit = this.cache.get('waterfall');
    if (hit) return hit;
    const c = this.makeCanvas(128, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(56,189,248,0.52)';
      ctx.fillRect(Math.random() * 124, Math.random() * 256, 2 + Math.random() * 6, 18 + Math.random() * 44);
    }
    const tex = this.finalizeColorTex(c, 1, 1);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.cache.set('waterfall', tex);
    return tex;
  }

  public getContactShadowTex(): THREE.CanvasTexture {
    const hit = this.cache.get('contactShadow');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.26)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    this.cache.set('contactShadow', tex);
    return tex;
  }

  public getCyberFrostTorsoTex(): THREE.CanvasTexture {
    const hit = this.cache.get('frostTorso');
    if (hit) return hit;
    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    const sg = ctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, '#dca17e');
    sg.addColorStop(0.5, '#c88763');
    sg.addColorStop(1, '#b57452');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(95, 48, 28, 0.28)';
    ctx.fillRect(124, 52, 8, 175);
    ctx.beginPath();
    ctx.ellipse(82, 74, 38, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(174, 74, 38, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let ab = 0; ab < 3; ab++) {
      ctx.fillRect(92, 118 + ab * 34, 28, 22);
      ctx.fillRect(136, 118 + ab * 34, 28, 22);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(15, 25);
    ctx.bezierCurveTo(75, 45, 95, 95, 128, 125);
    ctx.moveTo(241, 25);
    ctx.bezierCurveTo(181, 45, 161, 95, 128, 125);
    ctx.moveTo(35, 155);
    ctx.bezierCurveTo(85, 145, 115, 195, 128, 225);
    ctx.moveTo(221, 155);
    ctx.bezierCurveTo(171, 145, 141, 195, 128, 225);
    ctx.stroke();

    const tex = this.finalizeColorTex(c);
    this.cache.set('frostTorso', tex);
    return tex;
  }

  public getFaceTex(charId: string, skinColor: string): THREE.CanvasTexture {
    const key = `face_${charId}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const c = this.makeCanvas(256, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle natural cheek & jawline contouring
    const sh = ctx.createRadialGradient(128, 112, 22, 128, 134, 132);
    sh.addColorStop(0, 'rgba(255,240,226,0.22)');
    sh.addColorStop(0.6, 'rgba(210,145,115,0.08)');
    sh.addColorStop(1, 'rgba(62,32,18,0.34)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, 256, 256);

    // Eye socket shadow for realism
    ctx.fillStyle = 'rgba(72,38,24,0.22)';
    ctx.beginPath();
    ctx.ellipse(90, 113, 21, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(166, 113, 21, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(90, 114, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.ellipse(166, 114, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = charId === 'cyber_frost' ? '#0284c7' : charId === 'crimson_ember' ? '#7f1d1d' : '#3a2518';
    ctx.beginPath();
    ctx.arc(90, 114, 6.8, 0, Math.PI * 2);
    ctx.arc(166, 114, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + catchlight
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(90, 114, 3.4, 0, Math.PI * 2);
    ctx.arc(166, 114, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(92.5, 111.5, 1.8, 0, Math.PI * 2);
    ctx.arc(168.5, 111.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyebrows
    ctx.strokeStyle = charId === 'cyber_frost' ? '#38bdf8' : '#1c1917';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(69, 98);
    ctx.lineTo(107, 101);
    ctx.moveTo(187, 98);
    ctx.lineTo(149, 101);
    ctx.stroke();

    // Nose bridge shading
    ctx.fillStyle = 'rgba(102,56,36,0.28)';
    ctx.beginPath();
    ctx.moveTo(128, 114);
    ctx.lineTo(121, 145);
    ctx.lineTo(135, 145);
    ctx.fill();

    // Lips
    ctx.fillStyle = charId === 'crimson_ember' ? '#be123c' : '#8f5243';
    ctx.beginPath();
    ctx.ellipse(128, 172, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (charId === 'royal_dj' || charId === 'vanguard_recon') {
      ctx.fillStyle = 'rgba(26, 20, 16, 0.72)';
      ctx.beginPath();
      ctx.arc(128, 174, 50, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.fill();
      ctx.fillRect(104, 158, 48, 7);
    }

    const tex = this.finalizeColorTex(c);
    this.cache.set(key, tex);
    return tex;
  }

  public getFabricBumpTex(): THREE.CanvasTexture {
    const hit = this.cache.get('fabricBump');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const checker = ((x >> 1) + (y >> 1)) & 1;
        const v = checker ? 156 : 102;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const tex = this.finalizeDataTex(c, 5, 5);
    this.cache.set('fabricBump', tex);
    return tex;
  }

  public getBarkBumpTex(): THREE.CanvasTexture {
    const hit = this.cache.get('barkBump');
    if (hit) return hit;
    const c = this.makeCanvas(128, 256);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 650; i++) {
      const v = i % 2 === 0 ? 48 : 196;
      ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
      ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 2, 12 + Math.random() * 28);
    }
    const tex = this.finalizeDataTex(c, 2, 3);
    this.cache.set('barkBump', tex);
    return tex;
  }

  public getFoliageBumpTex(): THREE.CanvasTexture {
    const hit = this.cache.get('foliageBump');
    if (hit) return hit;
    const c = this.makeCanvas(128, 128);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1200; i++) {
      const v = 70 + Math.floor(Math.random() * 125);
      ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 4, 1.5 + Math.random() * 3, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = this.finalizeDataTex(c, 2, 2);
    this.cache.set('foliageBump', tex);
    return tex;
  }

  public getLobbyStageFloorTex(): THREE.CanvasTexture {
    const hit = this.cache.get('lobbyStageFloor');
    if (hit) return hit;
    const c = this.makeCanvas(512, 512);
    const ctx = c.getContext('2d')!;
    // Sleek dark brushed concrete/titanium arena platform
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 280);
    grad.addColorStop(0, '#36324a');
    grad.addColorStop(0.5, '#252336');
    grad.addColorStop(1, '#191726');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Realistic brushed slate mineral grain & subtle scuff streaks
    for (let i = 0; i < 6200; i++) {
      const v = 35 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgba(${v + 6},${v},${v + 16},0.22)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 4, 1 + Math.random() * 2);
    }

    // Subtle architectural expansion seams
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    const tex = this.finalizeColorTex(c, 4, 4);
    this.cache.set('lobbyStageFloor', tex);
    return tex;
  }

  public getStadiumSkyTex(): THREE.CanvasTexture {
    const hit = this.cache.get('stadiumSky');
    if (hit) return hit;
    const c = this.makeCanvas(1024, 512);
    const ctx = c.getContext('2d')!;

    // Dusk esports stadium sky: deep violet-indigo zenith -> dusty lavender -> warm sunset peach-amber horizon
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#1e163b');
    grad.addColorStop(0.24, '#3a2c66');
    grad.addColorStop(0.44, '#6a4b7d');
    grad.addColorStop(0.60, '#b57b79');
    grad.addColorStop(0.72, '#e2a376');
    grad.addColorStop(0.84, '#d99364');
    grad.addColorStop(1.0, '#2a2238');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle swirling violet sky vortex clouds high above center
    for (let i = 0; i < 42; i++) {
      const ang = i * 0.45;
      const rad = 28 + i * 5.2;
      const cx = 512 + Math.cos(ang) * rad * 1.45;
      const cy = 96 + Math.sin(ang) * rad * 0.42;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 48 + (i % 4) * 18);
      g.addColorStop(0, 'rgba(167, 139, 250, 0.24)');
      g.addColorStop(0.55, 'rgba(99, 102, 241, 0.10)');
      g.addColorStop(1, 'rgba(30, 22, 59, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 16, ang * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Realistic sunset cloud strata near horizon
    for (let i = 0; i < 55; i++) {
      const cx = (i * 97) % 1024;
      const cy = 220 + (i % 6) * 20 + Math.sin(i * 1.3) * 10;
      const rx = 60 + (i % 5) * 32;
      const ry = 8 + (i % 3) * 5;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cg.addColorStop(0, 'rgba(255, 224, 194, 0.32)');
      cg.addColorStop(0.6, 'rgba(186, 128, 138, 0.15)');
      cg.addColorStop(1, 'rgba(120, 82, 118, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = this.finalizeColorTex(c);
    this.cache.set('stadiumSky', tex);
    return tex;
  }

  public getPortalVortexTex(): THREE.CanvasTexture {
    const hit = this.cache.get('portalVortex');
    if (hit) return hit;
    const c = this.makeCanvas(512, 512);
    const ctx = c.getContext('2d')!;

    // Deep luminous violet-cobalt swirling energy core
    const bg = ctx.createRadialGradient(256, 275, 18, 256, 275, 260);
    bg.addColorStop(0.0, '#f5f3ff');
    bg.addColorStop(0.18, '#a78bfa');
    bg.addColorStop(0.45, '#6366f1');
    bg.addColorStop(0.76, '#4c1d95');
    bg.addColorStop(1.0, '#2e1065');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Spiral energy ribbons & starlight sparks
    ctx.save();
    ctx.translate(256, 275);
    for (let arm = 0; arm < 8; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI * 2) / 8);
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(224, 231, 255, 0.42)' : 'rgba(192, 132, 252, 0.48)';
      ctx.lineWidth = 10 + (arm % 3) * 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t < 44; t++) {
        const r = t * 5.6;
        const a = t * 0.16;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Fine luminous dust motes inside portal
    for (let i = 0; i < 420; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const r = 0.8 + Math.random() * 2.2;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(165, 243, 252, 0.65)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = this.finalizeColorTex(c);
    this.cache.set('portalVortex', tex);
    return tex;
  }
}

export const textureLib = new ProceduralTextureLibrary();
