import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextures {
  grass: THREE.CanvasTexture;
  clapboard: THREE.CanvasTexture;
  porchPlanks: THREE.CanvasTexture;
  tinRoof: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  limestone: THREE.CanvasTexture;
  blackStone: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  galvanized: THREE.CanvasTexture;
  barnStar: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  buffaloPlaid: THREE.CanvasTexture;
  tabbyFur: THREE.CanvasTexture;
  welcomeSign: THREE.CanvasTexture;
  crimsonTideFlag: THREE.CanvasTexture;
  houseNumber: THREE.CanvasTexture;
  sheerWindow: THREE.CanvasTexture;
  diamondVent: THREE.CanvasTexture;
  toonGradient: THREE.DataTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Brighter Storybook Kentucky Bluegrass lawn with cute clover & tiny autumn leaf flecks
  const [grassC, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#6ea559';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) {
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(148, 198, 112, 0.22)' : 'rgba(84, 134, 68, 0.14)';
    gCtx.fillRect(0, i * 128, 512, 128);
  }
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 4 + Math.random() * 7;
    const tone = Math.random();
    gCtx.strokeStyle =
      tone < 0.35
        ? 'rgba(88, 140, 72, 0.48)'
        : tone < 0.72
          ? 'rgba(134, 186, 98, 0.5)'
          : 'rgba(176, 212, 126, 0.42)';
    gCtx.lineWidth = 1.6;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + (Math.random() - 0.5) * 3, y - len);
    gCtx.stroke();
  }
  for (let i = 0; i < 120; i++) {
    const r = Math.random();
    gCtx.fillStyle =
      r < 0.32
        ? 'rgba(255, 240, 168, 0.78)'
        : r < 0.65
          ? 'rgba(218, 184, 132, 0.62)' // Subtle fallen Winchester leaf flecks
          : 'rgba(250, 250, 240, 0.6)';
    gCtx.beginPath();
    gCtx.ellipse(
      Math.random() * 512,
      Math.random() * 512,
      2.2 + Math.random() * 2.5,
      1.6 + Math.random() * 1.4,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    gCtx.fill();
  }
  const grass = finalizeTexture(grassC, maxAnisotropy, 11, 11);

  // 2. Warm Greige / Taupe Shingle-Clapboard Siding (exact photo match!)
  const [clapC, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#aba492';
  cCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const grad = cCtx.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0, '#bab3a1');
    grad.addColorStop(0.84, '#a29b88');
    grad.addColorStop(1, '#7a7465');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, y, 256, rh);
    // Subtle vertical panel seam lines like the house photo!
    for (let sx = 64; sx < 256; sx += 64) {
      cCtx.fillStyle = 'rgba(72, 68, 58, 0.25)';
      cCtx.fillRect(sx, y, 1.5, rh);
    }
  }
  const clapboard = finalizeTexture(clapC, maxAnisotropy, 2.5, 2.5);

  // 3. Cute Warm Natural Honey-Wood Porch Floor Planks
  const [porchC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#c49d68';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    const shade = 186 + (i % 3) * 10;
    pCtx.fillStyle = `rgb(${shade + 8}, ${shade - 26}, ${shade - 76})`;
    pCtx.fillRect(0, y, 256, 30);
    pCtx.fillStyle = 'rgba(92, 64, 34, 0.45)';
    pCtx.fillRect(0, y + 30, 256, 2);
  }
  const porchPlanks = finalizeTexture(porchC, maxAnisotropy, 2.5, 2);

  // 4. Dark Charcoal Asphalt Shingle Roof (exact photo match!)
  const [roofC, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#33363b';
  rCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 12; r++) {
    const rh2 = 256 / 12;
    const off = (r % 2) * 18;
    for (let x = -20; x < 276; x += 36) {
      const shade = 44 + ((r * 7 + x) % 18);
      rCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      rCtx.fillRect(x + off + 1, r * rh2 + 1, 34, rh2 - 2);
    }
  }
  const tinRoof = finalizeTexture(roofC, maxAnisotropy, 3.2, 2);

  // 5. Historic Brick (kept for garden/chimney accents)
  const [brickC, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#dfd1bc';
  bCtx.fillRect(0, 0, 256, 256);
  const brickTones = ['#c46950', '#b55c44', '#cf785d', '#a9513c', '#d68265'];
  for (let r = 0; r < 10; r++) {
    const bh = 256 / 10;
    const offset = r % 2 === 0 ? 0 : 25;
    for (let c = -1; c < 6; c++) {
      bCtx.fillStyle = brickTones[Math.floor(Math.random() * brickTones.length)];
      bCtx.fillRect(c * 50 + offset + 3, r * bh + 3, 44, bh - 6);
    }
  }
  const brick = finalizeTexture(brickC, maxAnisotropy, 1, 2.2);

  // 6. Kentucky Limestone (stepping stones & garden wall)
  const [limeC, lCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#999488';
  lCtx.fillRect(0, 0, 256, 256);
  const limeTones = ['#d2cdc0', '#c0bbb0', '#dfd9cc', '#b3afa2', '#cac5b8'];
  for (let r = 0; r < 6; r++) {
    let x = (r % 2) * -22;
    const y = r * (256 / 6);
    while (x < 256) {
      const w = 44 + Math.random() * 44;
      lCtx.fillStyle = limeTones[Math.floor(Math.random() * limeTones.length)];
      lCtx.fillRect(x + 3, y + 3, w - 6, 256 / 6 - 6);
      x += w;
    }
  }
  const limestone = finalizeTexture(limeC, maxAnisotropy, 4, 1);

  // 6b. Dark Charcoal/Black Painted Stacked Stone Foundation (exact photo match!)
  const [bsC, bsCtx] = makeCanvas(256, 256);
  bsCtx.fillStyle = '#181a1d';
  bsCtx.fillRect(0, 0, 256, 256);
  const bsTones = ['#2a2e33', '#23262b', '#33383e', '#202327', '#2f3439'];
  for (let r = 0; r < 8; r++) {
    let x = (r % 2) * -18;
    const y = r * 32;
    while (x < 256) {
      const w = 38 + Math.random() * 34;
      bsCtx.fillStyle = bsTones[Math.floor(Math.random() * bsTones.length)];
      bsCtx.fillRect(x + 2, y + 2, w - 4, 28);
      x += w;
    }
  }
  const blackStone = finalizeTexture(bsC, maxAnisotropy, 3, 1);

  // 7. Warm Honey-Cedar Wood Grain (railings, steps, tables)
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#d4aa72';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    wCtx.strokeStyle = i % 2 === 0 ? 'rgba(138, 92, 46, 0.25)' : 'rgba(246, 218, 174, 0.34)';
    wCtx.lineWidth = 2.5 + Math.random() * 2;
    wCtx.beginPath();
    const y0 = Math.random() * 256;
    wCtx.moveTo(0, y0);
    wCtx.bezierCurveTo(85, y0 + (Math.random() - 0.5) * 10, 170, y0 + (Math.random() - 0.5) * 10, 256, y0);
    wCtx.stroke();
  }
  const wood = finalizeTexture(woodC, maxAnisotropy, 1, 1);

  // 8. Corrugated Galvanized Tin
  const [galvC, gvCtx] = makeCanvas(256, 256);
  gvCtx.fillStyle = '#aebdc7';
  gvCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 20) {
    const grad = gvCtx.createLinearGradient(x, 0, x + 20, 0);
    grad.addColorStop(0, '#8d9da8');
    grad.addColorStop(0.5, '#d4e0e8');
    grad.addColorStop(1, '#8b9ba6');
    gvCtx.fillStyle = grad;
    gvCtx.fillRect(x, 0, 20, 256);
  }
  const galvanized = finalizeTexture(galvC, maxAnisotropy, 1, 1);

  // 9. Kentucky Quilt Barn Star
  const [starC, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#2d4b66';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#faf3e4';
  sCtx.lineWidth = 12;
  sCtx.strokeRect(10, 10, 236, 236);
  sCtx.save();
  sCtx.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    sCtx.rotate(Math.PI / 4);
    sCtx.fillStyle = i % 2 === 0 ? '#f09f3e' : '#d65555';
    sCtx.beginPath();
    sCtx.moveTo(0, 0);
    sCtx.lineTo(28, -36);
    sCtx.lineTo(0, -104);
    sCtx.closePath();
    sCtx.fill();
    sCtx.fillStyle = i % 2 === 0 ? '#faf3e4' : '#f2c879';
    sCtx.beginPath();
    sCtx.moveTo(0, 0);
    sCtx.lineTo(-28, -36);
    sCtx.lineTo(0, -104);
    sCtx.closePath();
    sCtx.fill();
  }
  sCtx.fillStyle = '#faf3e4';
  sCtx.beginPath();
  sCtx.arc(0, 0, 20, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.restore();
  const barnStar = finalizeTexture(starC, maxAnisotropy, 1, 1);

  // 10. Soft radial contact shadow
  const [shC, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 58);
  shGrad.addColorStop(0, 'rgba(34, 42, 28, 0.45)');
  shGrad.addColorStop(0.6, 'rgba(34, 42, 28, 0.18)');
  shGrad.addColorStop(1, 'rgba(34, 42, 28, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 11. Denver's Red & Black Buffalo Plaid Bandana
  const [plaidC, plCtx] = makeCanvas(128, 128);
  plCtx.fillStyle = '#c42e35';
  plCtx.fillRect(0, 0, 128, 128);
  plCtx.fillStyle = 'rgba(20, 16, 18, 0.55)';
  for (let i = 0; i < 4; i++) {
    plCtx.fillRect(i * 32, 0, 16, 128);
    plCtx.fillRect(0, i * 32, 128, 16);
  }
  const buffaloPlaid = finalizeTexture(plaidC, maxAnisotropy, 2, 1);

  // 12. Ivan's Warm Gray/Brown Mackerel Tabby Stripes
  const [tabC, tbCtx] = makeCanvas(256, 256);
  tbCtx.fillStyle = '#756b63';
  tbCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 26) {
    tbCtx.fillStyle = '#4e4640';
    tbCtx.beginPath();
    tbCtx.moveTo(x, 0);
    tbCtx.quadraticCurveTo(x + 8, 128, x - 2, 256);
    tbCtx.lineTo(x + 11, 256);
    tbCtx.quadraticCurveTo(x + 20, 128, x + 10, 0);
    tbCtx.closePath();
    tbCtx.fill();
  }
  for (let i = 0; i < 160; i++) {
    tbCtx.fillStyle = 'rgba(150, 138, 126, 0.14)';
    tbCtx.fillRect(Math.random() * 256, Math.random() * 256, 14, 2);
  }
  const tabbyFur = finalizeTexture(tabC, maxAnisotropy, 1.2, 1.2);

  // 13. Vertical Dark-Wood "WELCOME" Porch Sign (from house photo!)
  const [welC, wlCtx] = makeCanvas(96, 384);
  wlCtx.fillStyle = '#5c342e';
  wlCtx.fillRect(0, 0, 96, 384);
  wlCtx.strokeStyle = '#3f221e';
  wlCtx.lineWidth = 6;
  wlCtx.strokeRect(3, 3, 90, 378);
  wlCtx.fillStyle = '#faf3e8';
  wlCtx.font = 'bold 40px Georgia, serif';
  wlCtx.textAlign = 'center';
  wlCtx.textBaseline = 'middle';
  'WELCOME'.split('').forEach((ch, idx) => {
    wlCtx.fillText(ch, 48, 42 + idx * 49);
  });
  const welcomeSign = finalizeTexture(welC, maxAnisotropy, 1, 1);

  // 14. Alabama Crimson Tide Flag (rich crimson field, white trim, bold Script A!)
  const [flC, flCtx] = makeCanvas(256, 160);
  const flGrad = flCtx.createLinearGradient(0, 0, 256, 160);
  flGrad.addColorStop(0, '#9e1b32');
  flGrad.addColorStop(0.55, '#8f172c');
  flGrad.addColorStop(1, '#7a1224');
  flCtx.fillStyle = flGrad;
  flCtx.fillRect(0, 0, 256, 160);

  // Crisp double white border
  flCtx.strokeStyle = '#faf7f2';
  flCtx.lineWidth = 6;
  flCtx.strokeRect(10, 10, 236, 140);
  flCtx.strokeStyle = 'rgba(250, 247, 242, 0.55)';
  flCtx.lineWidth = 2;
  flCtx.strokeRect(19, 19, 218, 122);

  // Classic bold white Script "A" with sweeping curved top crest and arched crossbar
  flCtx.save();
  flCtx.translate(128, 70);
  flCtx.fillStyle = '#faf7f2';
  flCtx.strokeStyle = '#faf7f2';
  flCtx.lineCap = 'round';
  flCtx.lineJoin = 'round';

  // Left sweeping serif curl across the apex
  flCtx.beginPath();
  flCtx.moveTo(-40, -34);
  flCtx.quadraticCurveTo(-24, -46, 2, -40);
  flCtx.quadraticCurveTo(18, -36, 28, -28);
  flCtx.lineTo(14, -20);
  flCtx.quadraticCurveTo(4, -28, -12, -30);
  flCtx.quadraticCurveTo(-24, -32, -30, -24);
  flCtx.closePath();
  flCtx.fill();

  // Bold italic serif "A"
  flCtx.font = 'italic 900 96px Georgia, "Times New Roman", serif';
  flCtx.textAlign = 'center';
  flCtx.textBaseline = 'middle';
  flCtx.fillText('A', 2, 4);

  // Signature curved crossbar flourish
  flCtx.beginPath();
  flCtx.lineWidth = 8.5;
  flCtx.moveTo(-38, 16);
  flCtx.quadraticCurveTo(2, 4, 44, -8);
  flCtx.stroke();
  flCtx.restore();

  // Crisp "ROLL TIDE" subtitle along bottom edge
  flCtx.fillStyle = '#faf7f2';
  flCtx.font = 'bold 17px Georgia, serif';
  flCtx.textAlign = 'center';
  flCtx.textBaseline = 'middle';
  flCtx.fillText('ROLL TIDE', 128, 130);

  const crimsonTideFlag = finalizeTexture(flC, maxAnisotropy, 1, 1);

  // 15. Vertical House Number "24" (exact photo detail!)
  const [numC, nmCtx] = makeCanvas(96, 192);
  nmCtx.fillStyle = '#f8f5ed';
  nmCtx.fillRect(0, 0, 96, 192);
  nmCtx.fillStyle = '#1f2226';
  nmCtx.font = 'bold 78px Georgia, serif';
  nmCtx.textAlign = 'center';
  nmCtx.textBaseline = 'middle';
  nmCtx.fillText('2', 48, 56);
  nmCtx.fillText('4', 48, 134);
  const houseNumber = finalizeTexture(numC, maxAnisotropy, 1, 1);

  // 16. Cream Sheer Curtains Window (exact photo detail!)
  const [swC, swCtx] = makeCanvas(160, 220);
  swCtx.fillStyle = '#9aa6b2';
  swCtx.fillRect(0, 0, 160, 220);
  for (let x = 0; x < 160; x += 14) {
    const gr = swCtx.createLinearGradient(x, 0, x + 14, 0);
    gr.addColorStop(0, '#f7f3eb');
    gr.addColorStop(0.5, '#e2dce0');
    gr.addColorStop(1, '#f2ede4');
    swCtx.fillStyle = gr;
    swCtx.fillRect(x, 0, 14, 220);
  }
  // Soft pale pink stripe accent & warm evening inner glow tint
  swCtx.fillStyle = 'rgba(218, 168, 178, 0.35)';
  swCtx.fillRect(68, 0, 10, 220);
  swCtx.strokeStyle = '#f6f3ec';
  swCtx.lineWidth = 8;
  swCtx.strokeRect(0, 106, 160, 8);
  const sheerWindow = finalizeTexture(swC, maxAnisotropy, 1, 1);

  // 17. Decorative Diamond Gable Vent (exact photo detail!)
  const [dvC, dvCtx] = makeCanvas(128, 128);
  dvCtx.fillStyle = '#dcd7cb';
  dvCtx.fillRect(0, 0, 128, 128);
  dvCtx.strokeStyle = '#f7f4ec';
  dvCtx.lineWidth = 14;
  dvCtx.strokeRect(7, 7, 114, 114);
  dvCtx.fillStyle = '#6c685e';
  dvCtx.beginPath();
  dvCtx.arc(64, 64, 34, 0, Math.PI * 2);
  dvCtx.fill();
  dvCtx.strokeStyle = '#dcd7cb';
  dvCtx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    dvCtx.beginPath();
    dvCtx.moveTo(64 - Math.cos(a) * 38, 64 - Math.sin(a) * 38);
    dvCtx.lineTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    dvCtx.stroke();
  }
  const diamondVent = finalizeTexture(dvC, maxAnisotropy, 1, 1);

  // 18. Cute 3-step Cartoon Toon Gradient Map
  const toonBytes = new Uint8Array([165, 212, 255]);
  const toonGradient = new THREE.DataTexture(toonBytes, 3, 1, THREE.RedFormat);
  toonGradient.minFilter = THREE.NearestFilter;
  toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.needsUpdate = true;

  return {
    grass,
    clapboard,
    porchPlanks,
    tinRoof,
    brick,
    limestone,
    blackStone,
    wood,
    galvanized,
    barnStar,
    contactShadow,
    buffaloPlaid,
    tabbyFur,
    welcomeSign,
    crimsonTideFlag,
    houseNumber,
    sheerWindow,
    diamondVent,
    toonGradient,
    dispose: () => {
      grass.dispose();
      clapboard.dispose();
      porchPlanks.dispose();
      tinRoof.dispose();
      brick.dispose();
      limestone.dispose();
      blackStone.dispose();
      wood.dispose();
      galvanized.dispose();
      barnStar.dispose();
      contactShadow.dispose();
      buffaloPlaid.dispose();
      tabbyFur.dispose();
      welcomeSign.dispose();
      crimsonTideFlag.dispose();
      houseNumber.dispose();
      sheerWindow.dispose();
      diamondVent.dispose();
      toonGradient.dispose();
    },
  };
}
