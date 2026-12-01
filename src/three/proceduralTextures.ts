import * as THREE from 'three';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  // Data / bump maps remain in linear color space (NoColorSpace)
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface GeologicalTextures {
  strata: THREE.CanvasTexture;
  strataBump: THREE.CanvasTexture;
  magma: THREE.CanvasTexture;
  basaltAgeBands: THREE.CanvasTexture;
  ocean: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  land: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  snowRock: THREE.CanvasTexture;
  seismoPaper: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createGeologicalTextures(maxAnisotropy: number): GeologicalTextures {
  // 1. High-detail Stratified Sedimentary Rock Albedo + Matching Bump Map
  const strataCanvas = document.createElement('canvas');
  strataCanvas.width = 512;
  strataCanvas.height = 512;
  const sCtx = strataCanvas.getContext('2d')!;

  const strataBumpCanvas = document.createElement('canvas');
  strataBumpCanvas.width = 512;
  strataBumpCanvas.height = 512;
  const sbCtx = strataBumpCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);

  const bands = [
    { h: 0.11, c1: '#4D6E37', c2: '#3B5228', bump: '#A8A8A8' }, // humus / topsoil
    { h: 0.17, c1: '#C5975B', c2: '#9E703A', bump: '#B8B8B8' }, // golden sandstone
    { h: 0.16, c1: '#DDD1B8', c2: '#BFA988', bump: '#C6C6C6' }, // limestone blocks
    { h: 0.19, c1: '#9C4F35', c2: '#753420', bump: '#969696' }, // terracotta claystone
    { h: 0.18, c1: '#5E6570', c2: '#424752', bump: '#787878' }, // fractured shale
    { h: 0.19, c1: '#353840', c2: '#22242A', bump: '#646464' }, // dark granite bedrock
  ];
  let curY = 0;
  for (const band of bands) {
    const bh = band.h * 512;
    const grad = sCtx.createLinearGradient(0, curY, 0, curY + bh);
    grad.addColorStop(0, band.c1);
    grad.addColorStop(1, band.c2);
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, curY, 512, bh + 2);

    sbCtx.fillStyle = band.bump;
    sbCtx.fillRect(0, curY, 512, bh + 2);
    // Crisp shadow seam between rock strata
    sCtx.fillStyle = 'rgba(15, 10, 8, 0.42)';
    sCtx.fillRect(0, curY, 512, 3);
    sbCtx.fillStyle = '#202020';
    sbCtx.fillRect(0, curY, 512, 4);

    // Organic rock fissures, bedding planes & mineral pebbles
    for (let i = 0; i < 240; i++) {
      const gx = (i * 73) % 512;
      const gy = curY + 4 + ((i * 29) % Math.max(6, Math.floor(bh - 6)));
      const gw = 12 + (i % 38);
      const gh = 2 + (i % 4);
      sCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(10,8,6,0.16)';
      sCtx.fillRect(gx, gy, gw, gh);
      sbCtx.fillStyle = i % 2 === 0 ? 'rgba(240,240,240,0.35)' : 'rgba(30,30,30,0.45)';
      sbCtx.fillRect(gx, gy, gw, gh);
    }
    curY += bh;
  }
  const strata = configureColorTexture(strataCanvas, maxAnisotropy);
  const strataBump = configureDataTexture(strataBumpCanvas, maxAnisotropy);

  // 2. Incandescent Molten Magma / Mantle with dark cooling crust veins
  const magmaCanvas = document.createElement('canvas');
  magmaCanvas.width = 512;
  magmaCanvas.height = 512;
  const mCtx = magmaCanvas.getContext('2d')!;
  const mGrad = mCtx.createLinearGradient(0, 0, 0, 512);
  mGrad.addColorStop(0, '#9A1F0C');
  mGrad.addColorStop(0.35, '#EA580C');
  mGrad.addColorStop(0.75, '#F59E0B');
  mGrad.addColorStop(1, '#FEF08A');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    mCtx.beginPath();
    const x = (i * 83) % 512;
    const y = (i * 59) % 512;
    mCtx.arc(x, y, 12 + (i % 32), 0, Math.PI * 2);
    mCtx.fillStyle = i % 3 === 0 ? 'rgba(254, 249, 195, 0.34)' : 'rgba(124, 20, 12, 0.28)';
    mCtx.fill();
  }
  const magma = configureColorTexture(magmaCanvas, maxAnisotropy);

  // 3. Symmetric Oceanic Basalt Age Bands (for Mid-Ocean Ridge)
  const basaltCanvas = document.createElement('canvas');
  basaltCanvas.width = 512;
  basaltCanvas.height = 256;
  const bCtx = basaltCanvas.getContext('2d')!;
  const stripColors = ['#1E242E', '#333D4D', '#52433B', '#873A21', '#F97316', '#873A21', '#52433B', '#333D4D', '#1E242E'];
  const sw = 512 / stripColors.length;
  stripColors.forEach((col, i) => {
    bCtx.fillStyle = col;
    bCtx.fillRect(i * sw, 0, sw + 1, 256);
    for (let j = 0; j < 60; j++) {
      bCtx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.18)';
      bCtx.fillRect(i * sw + ((j * 17) % sw), (j * 23) % 256, 5, 16);
    }
  });
  const basaltAgeBands = configureColorTexture(basaltCanvas, maxAnisotropy);

  // 4. Photorealistic Ocean Water Albedo + Matching Wave Bump Map
  const oceanCanvas = document.createElement('canvas');
  oceanCanvas.width = 512;
  oceanCanvas.height = 512;
  const oCtx = oceanCanvas.getContext('2d')!;
  const oGrad = oCtx.createLinearGradient(0, 0, 512, 512);
  oGrad.addColorStop(0, '#083358');
  oGrad.addColorStop(0.5, '#0284C7');
  oGrad.addColorStop(1, '#0369A1');
  oCtx.fillStyle = oGrad;
  oCtx.fillRect(0, 0, 512, 512);

  const waterBumpCanvas = document.createElement('canvas');
  waterBumpCanvas.width = 512;
  waterBumpCanvas.height = 512;
  const wbCtx = waterBumpCanvas.getContext('2d')!;
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 512, 512);

  for (let row = 8; row < 512; row += 16) {
    oCtx.strokeStyle = row % 32 === 0 ? 'rgba(224, 242, 254, 0.30)' : 'rgba(56, 189, 248, 0.18)';
    oCtx.lineWidth = 2.2;
    wbCtx.strokeStyle = row % 32 === 0 ? '#D8D8D8' : '#505050';
    wbCtx.lineWidth = 4;
    oCtx.beginPath();
    wbCtx.beginPath();
    for (let x = 0; x <= 512; x += 12) {
      const y = row + Math.sin(x * 0.045 + row * 0.2) * 5;
      if (x === 0) {
        oCtx.moveTo(x, y);
        wbCtx.moveTo(x, y);
      } else {
        oCtx.lineTo(x, y);
        wbCtx.lineTo(x, y);
      }
    }
    oCtx.stroke();
    wbCtx.stroke();
  }
  const ocean = configureColorTexture(oceanCanvas, maxAnisotropy, 2, 2);
  const waterBump = configureDataTexture(waterBumpCanvas, maxAnisotropy, 2, 2);

  // 5. Realistic Continental Terrain + Rock Bump Map
  const landCanvas = document.createElement('canvas');
  landCanvas.width = 512;
  landCanvas.height = 512;
  const lCtx = landCanvas.getContext('2d')!;
  const lGrad = lCtx.createLinearGradient(0, 0, 512, 512);
  lGrad.addColorStop(0, '#3D6B36');
  lGrad.addColorStop(0.5, '#59823E');
  lGrad.addColorStop(1, '#8C7A4C');
  lCtx.fillStyle = lGrad;
  lCtx.fillRect(0, 0, 512, 512);

  const rockBumpCanvas = document.createElement('canvas');
  rockBumpCanvas.width = 512;
  rockBumpCanvas.height = 512;
  const rbCtx = rockBumpCanvas.getContext('2d')!;
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 480; i++) {
    const rx = (i * 67) % 512;
    const ry = (i * 97) % 512;
    const rr = 4 + (i % 15);
    lCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,34,15,0.10)';
    lCtx.beginPath();
    lCtx.arc(rx, ry, rr, 0, Math.PI * 2);
    lCtx.fill();

    rbCtx.fillStyle = i % 2 === 0 ? 'rgba(230,230,230,0.4)' : 'rgba(35,35,35,0.4)';
    rbCtx.beginPath();
    rbCtx.arc(rx, ry, rr, 0, Math.PI * 2);
    rbCtx.fill();
  }
  const land = configureColorTexture(landCanvas, maxAnisotropy);
  const rockBump = configureDataTexture(rockBumpCanvas, maxAnisotropy);

  // 6. Alpine Snow & Striated Granite Mountain Rock
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = 512;
  snowCanvas.height = 512;
  const snCtx = snowCanvas.getContext('2d')!;
  const snGrad = snCtx.createLinearGradient(0, 0, 0, 512);
  snGrad.addColorStop(0, '#FFFFFF');
  snGrad.addColorStop(0.28, '#E2E8F0');
  snGrad.addColorStop(0.52, '#64748B');
  snGrad.addColorStop(1, '#334155');
  snCtx.fillStyle = snGrad;
  snCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    snCtx.strokeStyle = i % 2 === 0 ? 'rgba(248, 250, 252, 0.25)' : 'rgba(15, 23, 42, 0.22)';
    snCtx.lineWidth = 2.5;
    snCtx.beginPath();
    const x = (i * 37) % 512;
    snCtx.moveTo(x, 90 + (i % 70));
    snCtx.lineTo(x + (i % 2 === 0 ? 28 : -28), 512);
    snCtx.stroke();
  }
  const snowRock = configureColorTexture(snowCanvas, maxAnisotropy);

  // 7. Seismograph Drum Paper Texture
  const seismoCanvas = document.createElement('canvas');
  seismoCanvas.width = 512;
  seismoCanvas.height = 256;
  const spCtx = seismoCanvas.getContext('2d')!;
  spCtx.fillStyle = '#FCF9F2';
  spCtx.fillRect(0, 0, 512, 256);
  spCtx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
  spCtx.lineWidth = 1;
  for (let x = 0; x < 512; x += 24) {
    spCtx.beginPath();
    spCtx.moveTo(x, 0);
    spCtx.lineTo(x, 256);
    spCtx.stroke();
  }
  for (let y = 0; y < 256; y += 24) {
    spCtx.beginPath();
    spCtx.moveTo(0, y);
    spCtx.lineTo(512, y);
    spCtx.stroke();
  }
  spCtx.strokeStyle = '#DC2626';
  spCtx.lineWidth = 3.2;
  spCtx.beginPath();
  for (let x = 0; x <= 512; x += 4) {
    const t = x / 512;
    const env = Math.sin(t * Math.PI);
    const amp = env * env * 66 * Math.sin(x * 0.45);
    const y = 128 + amp;
    if (x === 0) spCtx.moveTo(x, y);
    else spCtx.lineTo(x, y);
  }
  spCtx.stroke();
  const seismoPaper = configureColorTexture(seismoCanvas, maxAnisotropy);

  // 8. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shCtx = shadowCanvas.getContext('2d')!;
  const rad = shCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  rad.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
  rad.addColorStop(0.6, 'rgba(2, 6, 23, 0.26)');
  rad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  shCtx.fillStyle = rad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    strata,
    strataBump,
    magma,
    basaltAgeBands,
    ocean,
    waterBump,
    land,
    rockBump,
    snowRock,
    seismoPaper,
    contactShadow,
    dispose: () => {
      strata.dispose();
      strataBump.dispose();
      magma.dispose();
      basaltAgeBands.dispose();
      ocean.dispose();
      waterBump.dispose();
      land.dispose();
      rockBump.dispose();
      snowRock.dispose();
      seismoPaper.dispose();
      contactShadow.dispose();
    },
  };
}
