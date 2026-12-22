import * as THREE from 'three';
import type { ProceduralTextures } from './textures';
import { STATIONS, type WildlifeSpecies } from './types';

function shadowify(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

function toonMat(
  textures: ProceduralTextures,
  color: number,
  extra: Partial<THREE.MeshToonMaterialParameters> = {},
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: textures.toonGradient,
    ...extra,
  });
}

export function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  radiusX: number,
  radiusZ = radiusX,
  y = 0.025,
) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = y;
  plane.renderOrder = 1;
  parent.add(plane);
  return plane;
}

export interface HouseUpgradeRefs {
  stringLights: THREE.Group;
  barnStar: THREE.Group;
  geraniums: THREE.Group;
  lanterns: THREE.Group;
  windChimes: THREE.Group;
  porchLightBulb: THREE.Mesh;
  porchPointLight: THREE.PointLight;
  windowMats: THREE.MeshStandardMaterial[];
  flagMesh: THREE.Mesh;
}

export function buildWinchesterHouse(textures: ProceduralTextures): {
  group: THREE.Group;
  upgrades: HouseUpgradeRefs;
} {
  const group = new THREE.Group();
  group.position.set(-0.3, 0, -6.4);

  const sidingMat = toonMat(textures, 0xffffff, { map: textures.clapboard });
  const trimMat = toonMat(textures, 0xf7f4ed);
  const roofMat = toonMat(textures, 0xffffff, { map: textures.tinRoof });
  const blackStoneMat = toonMat(textures, 0xffffff, { map: textures.blackStone });
  const honeyWoodMat = toonMat(textures, 0xffffff, { map: textures.wood });
  const porchFloorMat = toonMat(textures, 0xffffff, { map: textures.porchPlanks });
  const blackDoorMat = toonMat(textures, 0x26292e);
  const concreteMat = toonMat(textures, 0xbab7ae);
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sheerWindow,
    emissive: 0xffc873,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });
  const windowMats = [windowGlowMat];

  // ========================================================
  // RIGHT WING: Prominent Front-Facing Gable (exact photo match!)
  // ========================================================
  // Black painted stacked stone foundation
  const rFound = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 6.2), blackStoneMat);
  rFound.position.set(2.85, 0.575, 0.2);
  group.add(rFound);

  // Main greige clapboard volume
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.6, 6.0), sidingMat);
  rBody.position.set(2.85, 2.95, 0.2);
  group.add(rBody);

  // Crisp white corner trim boards
  for (const sx of [-0.15, 5.85]) {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.7, 0.22), trimMat);
    cb.position.set(sx, 2.95, 3.18);
    group.add(cb);
  }

  // Steep front-facing triangular gable facing +Z!
  const gShape = new THREE.Shape();
  gShape.moveTo(-3.05, 0);
  gShape.lineTo(3.05, 0);
  gShape.lineTo(0, 3.25);
  gShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gShape, { depth: 6.0, bevelEnabled: false });
  gableGeo.translate(2.85, 4.72, -2.8);
  group.add(new THREE.Mesh(gableGeo, sidingMat));

  // Crisp white gable rake trim boards along front edge
  for (const side of [-1, 1]) {
    const roofPlane = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.24, 6.65), roofMat);
    roofPlane.position.set(2.85 + side * 1.66, 6.32, 0.2);
    roofPlane.rotation.z = -side * 0.82;
    group.add(roofPlane);

    const rake = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.26, 0.16), trimMat);
    rake.position.set(2.85 + side * 1.64, 6.26, 3.45);
    rake.rotation.z = -side * 0.82;
    group.add(rake);
  }

  // Signature decorative DIAMOND gable vent high in the front triangle!
  const diamondFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.12),
    toonMat(textures, 0xffffff, { map: textures.diamondVent }),
  );
  diamondFrame.position.set(2.85, 6.35, 3.22);
  diamondFrame.rotation.z = Math.PI / 4;
  group.add(diamondFrame);

  // Tall centered double-hung window with sheer cream curtains
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.24, 0.16), trimMat);
  winFrame.position.set(2.85, 2.95, 3.22);
  group.add(winFrame);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.94, 0.18), windowGlowMat);
  winGlass.position.set(2.85, 2.95, 3.24);
  group.add(winGlass);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 0.28), trimMat);
  winSill.position.set(2.85, 1.82, 3.29);
  group.add(winSill);

  // Charming wooden fan trellis leaning against the black stone base under the window!
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.28, 0.055), honeyWoodMat);
    slat.position.set(2.85 + i * 0.16, 0.62, 3.42);
    slat.rotation.z = -i * 0.16;
    slat.rotation.x = -0.14;
    group.add(slat);
  }

  // White rain gutter downspout on the far right corner
  const downspout = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.7, 8), trimMat);
  downspout.position.set(5.96, 2.35, 3.22);
  group.add(downspout);

  // ========================================================
  // LEFT WING: Recessed Cozy Porch & Black Door (exact photo match!)
  // ========================================================
  // Main left house wall behind porch
  const lFound = new THREE.Mesh(new THREE.BoxGeometry(5.9, 1.15, 6.2), blackStoneMat);
  lFound.position.set(-3.1, 0.575, 0.2);
  group.add(lFound);

  const lBody = new THREE.Mesh(new THREE.BoxGeometry(5.9, 3.6, 4.2), sidingMat);
  lBody.position.set(-3.1, 2.95, -0.8);
  group.add(lBody);

  // Left hipped/sloped main roof behind porch
  const lMainRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.8, 4), roofMat);
  lMainRoof.rotation.y = Math.PI / 4;
  lMainRoof.position.set(-2.9, 6.0, -0.6);
  group.add(lMainRoof);

  // Covered front porch deck (natural honey-wood boards)
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 2.35), porchFloorMat);
  porchDeck.position.set(-3.1, 1.24, 2.15);
  group.add(porchDeck);

  // Porch low-pitched dark shingle roof + crisp white fascia beam
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.24, 2.9), roofMat);
  porchRoof.position.set(-3.1, 4.25, 2.1);
  porchRoof.rotation.x = 0.2;
  group.add(porchRoof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.34, 0.22), trimMat);
  fascia.position.set(-3.1, 3.92, 3.35);
  group.add(fascia);

  // 3 crisp white square porch columns across the front edge
  const colXs = [-5.85, -3.55, -0.95];
  for (const cx of colXs) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.68, 0.32), trimMat);
    col.position.set(cx, 2.58, 3.22);
    group.add(col);
  }

  // Vertical House Number "24" on the column beside the steps!
  const numPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.56, 0.05),
    toonMat(textures, 0xffffff, { map: textures.houseNumber }),
  );
  numPlaque.position.set(-0.95, 2.58, 3.39);
  group.add(numPlaque);

  // Angled Alabama Crimson Tide Flag mounted on the right porch column (with gentle breeze animation!)
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 1.85, 8),
    toonMat(textures, 0xd9d4c9),
  );
  flagPole.position.set(-1.12, 3.15, 3.72);
  flagPole.rotation.x = 0.72;
  flagPole.rotation.z = 0.24;
  group.add(flagPole);

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.72, 6, 3),
    new THREE.MeshToonMaterial({
      map: textures.crimsonTideFlag,
      gradientMap: textures.toonGradient,
      side: THREE.DoubleSide,
    }),
  );
  flagMesh.position.set(-1.26, 3.28, 4.18);
  flagMesh.rotation.y = 0.42;
  flagMesh.rotation.x = 0.2;
  group.add(flagMesh);

  // Natural honey-wood porch railings (left two bays!)
  for (const [start, end] of [
    [-5.68, -3.72],
    [-3.38, -2.18],
  ]) {
    const len = end - start;
    const mid = (start + end) / 2;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.16), honeyWoodMat);
    topRail.position.set(mid, 2.15, 3.22);
    group.add(topRail);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.14), honeyWoodMat);
    botRail.position.set(mid, 1.48, 3.22);
    group.add(botRail);
    const count = Math.max(3, Math.floor(len / 0.26));
    for (let i = 0; i <= count; i++) {
      const bx = start + (i / count) * len;
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.65, 0.065), honeyWoodMat);
      bal.position.set(bx, 1.82, 3.22);
      group.add(bal);
    }
  }

  // Wide Natural Honey-Wood Front Steps + Slanted Handrails!
  const stepCount = 5;
  for (let i = 0; i < stepCount; i++) {
    const sy = 1.12 - i * 0.22;
    const sz = 3.55 + i * 0.34;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 0.38), honeyWoodMat);
    tread.position.set(-1.32, sy, sz);
    group.add(tread);
    const riser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 0.06), honeyWoodMat);
    riser.position.set(-1.32, sy - 0.1, sz - 0.16);
    group.add(riser);
  }
  for (const sx of [-2.28, -0.36]) {
    const postBot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 0.14), honeyWoodMat);
    postBot.position.set(sx, 0.49, 4.95);
    group.add(postBot);
    const postTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), honeyWoodMat);
    postTop.position.set(sx, 1.72, 3.32);
    group.add(postTop);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 2.15), honeyWoodMat);
    rail.position.set(sx, 1.56, 4.15);
    rail.rotation.x = 0.56;
    group.add(rail);
  }

  // Concrete Front Sidewalk leading straight out from the wooden porch steps
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 4.2), concreteMat);
  sidewalk.position.set(-1.32, 0.02, 7.15);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // Dark Charcoal/Black Front Door with upper window + wreath!
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.38, 0.18), trimMat);
  doorFrame.position.set(-1.32, 2.48, 1.32);
  group.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.14, 2.22, 0.2), blackDoorMat);
  door.position.set(-1.32, 2.44, 1.35);
  group.add(door);
  const doorOval = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), toonMat(textures, 0x3b424a));
  doorOval.position.set(-1.32, 2.94, 1.46);
  group.add(doorOval);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 14), toonMat(textures, 0x3a4a3d));
  wreath.position.set(-1.32, 2.94, 1.48);
  group.add(wreath);

  // Vertical dark-wood "WELCOME" sign leaning next to the front door!
  const welcomePlank = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 1.36, 0.07),
    toonMat(textures, 0xffffff, { map: textures.welcomeSign }),
  );
  welcomePlank.position.set(-2.14, 1.98, 1.48);
  welcomePlank.rotation.x = -0.1;
  group.add(welcomePlank);

  // Porch Left Window behind natural wood railing
  const lWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.95, 0.14), trimMat);
  lWinFrame.position.set(-4.15, 2.68, 1.32);
  group.add(lWinFrame);
  const lWinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.72, 0.16), windowGlowMat);
  lWinGlass.position.set(-4.15, 2.68, 1.34);
  group.add(lWinGlass);

  // Cozy Honey-Wood Rocking Chair on the left porch!
  const chair = new THREE.Group();
  chair.position.set(-4.95, 1.35, 2.1);
  chair.rotation.y = 0.55;
  chair.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.56), honeyWoodMat));
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.78, 0.08), honeyWoodMat);
  cBack.position.set(0, 0.42, -0.24);
  cBack.rotation.x = -0.15;
  chair.add(cBack);
  for (const lx of [-0.24, 0.24]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), honeyWoodMat);
    leg.position.set(lx, -0.2, 0.2);
    chair.add(leg);
    const legB = leg.clone();
    legB.position.z = -0.2;
    chair.add(legB);
  }
  group.add(chair);

  // Hanging antique porch lantern on the left bay
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.52, 6), blackDoorMat);
  cord.position.set(-4.55, 3.68, 2.35);
  group.add(cord);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb347,
    emissiveIntensity: 2.2,
  });
  const porchLightBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), bulbMat);
  porchLightBulb.position.set(-4.55, 3.36, 2.35);
  group.add(porchLightBulb);

  const porchPointLight = new THREE.PointLight(0xffc066, 6.0, 18, 1.6);
  porchPointLight.position.set(-3.2, 3.3, 3.4);
  group.add(porchPointLight);

  shadowify(group, true, true);

  // ========================================================
  // Unlockable Porch Upgrades (fitted onto this exact house!)
  // ========================================================
  const stringLights = new THREE.Group();
  const sBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xf7b046,
    emissiveIntensity: 2.0,
  });
  const wireMat = toonMat(textures, 0x2a241f);
  const sagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.8, 3.65, 3.38),
    new THREE.Vector3(-4.6, 3.32, 3.38),
    new THREE.Vector3(-3.55, 3.65, 3.38),
    new THREE.Vector3(-2.2, 3.32, 3.38),
    new THREE.Vector3(-0.95, 3.65, 3.38),
  ]);
  stringLights.add(new THREE.Mesh(new THREE.TubeGeometry(sagCurve, 24, 0.025, 6, false), wireMat));
  for (let i = 0; i <= 10; i++) {
    const pt = sagCurve.getPoint(i / 10);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), sBulbMat);
    b.position.set(pt.x, pt.y - 0.13, pt.z);
    stringLights.add(b);
  }
  stringLights.visible = false;
  group.add(stringLights);

  // Barn Star Quilt right below the diamond vent on the greige gable!
  const barnStar = new THREE.Group();
  const starPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 1.48, 0.12),
    toonMat(textures, 0xffffff, { map: textures.barnStar }),
  );
  starPanel.position.set(2.85, 5.05, 3.22);
  barnStar.add(starPanel);
  barnStar.visible = false;
  group.add(barnStar);

  // Potted Geraniums flanking the wide wooden porch steps!
  const geraniums = new THREE.Group();
  const potMat = toonMat(textures, 0xd4724a);
  const leafMat = toonMat(textures, 0x52914b);
  const flowerMat = toonMat(textures, 0xe84d5b);
  for (const [px, pz] of [
    [-2.75, 4.9],
    [0.12, 4.9],
    [1.35, 3.8],
    [4.45, 3.8],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.42, 12), potMat);
    pot.position.set(px, 0.21, pz);
    geraniums.add(pot);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), leafMat);
      lf.position.set(px + Math.cos(a) * 0.15, 0.5, pz + Math.sin(a) * 0.15);
      geraniums.add(lf);
    }
    for (let k = 0; k < 3; k++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), flowerMat);
      fl.position.set(px + (k - 1) * 0.14, 0.68 + (k % 2) * 0.06, pz + (k % 2 - 0.5) * 0.1);
      geraniums.add(fl);
    }
  }
  geraniums.visible = false;
  group.add(geraniums);

  // Sidewalk Path Lanterns
  const lanterns = new THREE.Group();
  const ironMat = toonMat(textures, 0x30343a);
  const lGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xf2a138,
    emissiveIntensity: 1.9,
  });
  for (const [lx, lz] of [
    [-2.55, 6.2],
    [-0.1, 6.2],
    [-2.55, 8.2],
    [-0.1, 8.2],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), ironMat);
    post.position.set(lx, 0.36, lz);
    lanterns.add(post);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), lGlowMat);
    housing.position.set(lx, 0.84, lz);
    lanterns.add(housing);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 4), ironMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(lx, 1.09, lz);
    lanterns.add(cap);
  }
  lanterns.visible = false;
  group.add(lanterns);

  // Brass Wind Chimes on the left porch beam
  const windChimes = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0bc54, metalness: 0.85, roughness: 0.24 });
  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), brassMat);
  topDisc.position.set(-2.55, 3.65, 3.05);
  windChimes.add(topDisc);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const len = 0.42 + i * 0.08;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), brassMat);
    tube.position.set(-2.55 + Math.cos(a) * 0.12, 3.65 - len / 2 - 0.04, 3.05 + Math.sin(a) * 0.12);
    windChimes.add(tube);
  }
  windChimes.visible = false;
  group.add(windChimes);

  return {
    group,
    upgrades: {
      stringLights,
      barnStar,
      geraniums,
      lanterns,
      windChimes,
      porchLightBulb,
      porchPointLight,
      windowMats,
      flagMesh,
    },
  };
}

export interface ActorRig {
  root: THREE.Group;
  body: THREE.Group;
  tail: THREE.Group;
  head: THREE.Group;
  legs: THREE.Mesh[];
}

// ------------------------------------------------------------
// Cute Cartoon Raccoon Player ("Biscuit")
// ------------------------------------------------------------
export function buildRaccoon(textures: ProceduralTextures): ActorRig {
  const root = new THREE.Group();
  addContactShadow(root, textures.contactShadow, 0.78, 0.68, 0.025);

  const furMat = toonMat(textures, 0x807c78);
  const darkFurMat = toonMat(textures, 0x2f2a27);
  const creamMat = toonMat(textures, 0xf7f0e4);
  const apronMat = toonMat(textures, 0xe88b4c);
  const noseMat = toonMat(textures, 0x1c1715);
  const blushMat = toonMat(textures, 0xee9494);

  const body = new THREE.Group();
  root.add(body);

  // Plump chibi torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.49, 18, 16), furMat);
  torso.scale.set(0.98, 1.02, 1.1);
  torso.position.set(0, 0.54, 0);
  body.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 14), creamMat);
  belly.scale.set(0.95, 1.0, 0.55);
  belly.position.set(0, 0.5, 0.36);
  body.add(belly);

  // Cute crafting apron + pocket
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.11), apronMat);
  apron.position.set(0, 0.44, 0.52);
  apron.rotation.x = -0.14;
  body.add(apron);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.04, 8, 18), apronMat);
  strap.rotation.x = Math.PI / 2;
  strap.position.set(0, 0.6, 0.05);
  body.add(strap);

  // Big cute head
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.16);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), furMat);
  cranium.scale.set(1.12, 0.94, 0.96);
  head.add(cranium);

  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), creamMat);
    cheek.scale.set(1.25, 0.72, 0.68);
    cheek.position.set(sx * 0.34, -0.09, 0.2);
    head.add(cheek);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), blushMat);
    blush.scale.set(1.2, 0.7, 0.4);
    blush.position.set(sx * 0.28, -0.06, 0.41);
    head.add(blush);
  }

  // Bandit mask + big sparkly cartoon eyes
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.24), darkFurMat);
  mask.position.set(0, 0.05, 0.34);
  head.add(mask);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), noseMat);
    eye.position.set(sx * 0.18, 0.06, 0.45);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), creamMat);
    glint.position.set(sx * 0.18 + 0.025, 0.09, 0.51);
    head.add(glint);
  }

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 12), creamMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.08, 0.44);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), noseMat);
  nose.position.set(0, -0.04, 0.59);
  head.add(nose);

  // Cute rounded ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), furMat);
    ear.scale.set(0.85, 1.15, 0.45);
    ear.position.set(sx * 0.3, 0.36, -0.04);
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), creamMat);
    inner.scale.set(0.8, 1.0, 0.35);
    inner.position.set(sx * 0.3, 0.34, 0.02);
    head.add(inner);
  }

  // Fluffy ringed tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.44, -0.46);
  body.add(tail);
  for (let i = 0; i < 5; i++) {
    const r = 0.21 - i * 0.015;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.92, r, 0.22, 12),
      i % 2 === 0 ? furMat : darkFurMat,
    );
    seg.rotation.x = Math.PI / 2 - 0.35;
    seg.position.set(0, i * 0.085, -0.1 - i * 0.16);
    tail.add(seg);
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), darkFurMat);
  tip.position.set(0, 0.42, -0.88);
  tail.add(tip);

  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of [
    [-0.25, 0.26],
    [0.25, 0.26],
    [-0.25, -0.24],
    [0.25, -0.24],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.28, 10), darkFurMat);
    leg.position.set(lx, 0.14, lz);
    body.add(leg);
    legs.push(leg);
  }

  shadowify(root, true, true);
  return { root, body, tail, head, legs };
}

// ------------------------------------------------------------
// Helper Rat Terrier ("Denver") — faithfully inspired by the user's photo!
// Crisp white body, dark brown/black shoulder & rump patches,
// chocolate-brown head mask with crisp WHITE central forehead blaze,
// big upright bat-like ears, and RED-AND-BLACK BUFFALO PLAID bandana!
// ------------------------------------------------------------
export function buildDenver(textures: ProceduralTextures): ActorRig {
  const root = new THREE.Group();
  addContactShadow(root, textures.contactShadow, 0.62, 0.54, 0.025);

  const whiteMat = toonMat(textures, 0xfaf7f2);
  const chocMat = toonMat(textures, 0x5c3c28); // Warm chocolate-brown head mask
  const darkPatchMat = toonMat(textures, 0x29211d); // Dark brown/black body spots
  const innerEarMat = toonMat(textures, 0xc7927a);
  const bandanaMat = toonMat(textures, 0xffffff, { map: textures.buffaloPlaid });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xde8d46, metalness: 0.72, roughness: 0.28 });
  const noseMat = toonMat(textures, 0x1a1513);

  const body = new THREE.Group();
  root.add(body);

  // Sleek white torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.48, 8, 14), whiteMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.5, 0);
  body.add(torso);

  // Dark shoulder/flank spot (left-back side like photo) & rump patch at tail base
  const flankSpot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), darkPatchMat);
  flankSpot.scale.set(0.65, 0.9, 1.15);
  flankSpot.position.set(-0.14, 0.52, 0.14);
  body.add(flankSpot);

  const rumpSpot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), darkPatchMat);
  rumpSpot.scale.set(0.95, 0.85, 0.85);
  rumpSpot.position.set(0.06, 0.56, -0.26);
  body.add(rumpSpot);

  // Adorable red-and-black buffalo plaid bandana wrapped around neck!
  const bandanaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.075, 10, 18), bandanaMat);
  bandanaCollar.rotation.x = Math.PI / 2 - 0.32;
  bandanaCollar.position.set(0, 0.65, 0.28);
  body.add(bandanaCollar);

  // Triangular front bib of the plaid bandana
  const bibShape = new THREE.Shape();
  bibShape.moveTo(-0.2, 0);
  bibShape.lineTo(0.2, 0);
  bibShape.lineTo(0, -0.28);
  bibShape.closePath();
  const bibGeo = new THREE.ExtrudeGeometry(bibShape, { depth: 0.05, bevelEnabled: false });
  const bib = new THREE.Mesh(bibGeo, bandanaMat);
  bib.position.set(0, 0.6, 0.44);
  bib.rotation.x = -0.28;
  body.add(bib);

  // Round copper/amber collar tag from the photo!
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 12), copperMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(-0.08, 0.5, 0.52);
  body.add(tag);

  // Head group (chocolate brown mask + crisp white forehead blaze!)
  const head = new THREE.Group();
  head.position.set(0, 0.9, 0.34);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 14), chocMat);
  skull.scale.set(1.0, 0.95, 1.02);
  head.add(skull);

  // Crisp WHITE stripe/blaze running up the forehead between both eyes
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.24), whiteMat);
  blaze.position.set(0, 0.14, 0.17);
  blaze.rotation.x = -0.28;
  head.add(blaze);

  // White muzzle cheeks & chin connecting cleanly with forehead blaze
  const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 12), whiteMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.05, 0.28);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), noseMat);
  nose.position.set(0, -0.02, 0.45);
  head.add(nose);

  // Cute big glossy brown eyes with bright catchlights
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), noseMat);
    eye.position.set(sx * 0.12, 0.06, 0.25);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), whiteMat);
    glint.position.set(sx * 0.12 + 0.018, 0.085, 0.3);
    head.add(glint);
  }

  // Big alert upright pointed rat terrier ears (chocolate outside, warm tan/pink inside!)
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.44, 10), chocMat);
    ear.position.set(sx * 0.2, 0.36, -0.02);
    ear.rotation.z = -sx * 0.24;
    ear.rotation.x = 0.15;
    head.add(ear);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.28, 8), innerEarMat);
    inner.position.set(sx * 0.19, 0.33, 0.045);
    inner.rotation.z = -sx * 0.24;
    inner.rotation.x = 0.2;
    head.add(inner);
  }

  // White slightly curled tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.56, -0.35);
  body.add(tail);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, -0.14),
    new THREE.Vector3(0, 0.3, -0.12),
    new THREE.Vector3(0, 0.36, -0.02),
  ]);
  const tailTube = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.052, 8, false), whiteMat);
  tail.add(tailTube);

  // Slender nimble white legs
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of [
    [-0.15, 0.24],
    [0.15, 0.24],
    [-0.15, -0.22],
    [0.15, -0.22],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.046, 0.4, 10), whiteMat);
    leg.position.set(lx, 0.2, lz);
    body.add(leg);
    legs.push(leg);
  }

  shadowify(root, true, true);
  return { root, body, tail, head, legs };
}

// ------------------------------------------------------------
// Ivan the Tabby Cat — faithfully inspired by the user's photo!
// Soft brown-gray mackerel tabby coat with dark stripes, white chin,
// golden-amber eyes, pointed ears, subtle dark collar, curling tail!
// ------------------------------------------------------------
export function buildIvan(textures: ProceduralTextures): ActorRig {
  const root = new THREE.Group();
  addContactShadow(root, textures.contactShadow, 0.56, 0.48, 0.025);

  const tabbyMat = toonMat(textures, 0xffffff, { map: textures.tabbyFur });
  const darkStripeMat = toonMat(textures, 0x3b3530);
  const creamMat = toonMat(textures, 0xebe3d5);
  const eyeAmberMat = toonMat(textures, 0xd4b054);
  const pupilMat = toonMat(textures, 0x161412);
  const noseMat = toonMat(textures, 0xa86b66);
  const innerEarMat = toonMat(textures, 0xcab5aa);
  const collarMat = toonMat(textures, 0x363b45);

  const body = new THREE.Group();
  root.add(body);

  // Cozy round cat body (loaf-inspired cuteness)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.42, 8, 14), tabbyMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.4, 0);
  body.add(torso);

  // Dark patterned collar peeking beneath chin
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.35;
  collar.position.set(0, 0.55, 0.25);
  body.add(collar);
  const charm = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 0.85, roughness: 0.2 }),
  );
  charm.position.set(0, 0.45, 0.41);
  body.add(charm);

  // Cute rounded tabby head
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.34);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 14), tabbyMat);
  skull.scale.set(1.1, 0.94, 0.96);
  head.add(skull);

  // Pale cream chin & whisker pads
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), creamMat);
  muzzle.scale.set(1.15, 0.72, 0.75);
  muzzle.position.set(0, -0.09, 0.22);
  head.add(muzzle);

  // Terracotta-pink cat nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.06, 3), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.04, 0.3);
  head.add(nose);

  // Golden-amber hazel eyes with cute sparkle highlights
  for (const sx of [-1, 1]) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), eyeAmberMat);
    iris.position.set(sx * 0.115, 0.04, 0.245);
    head.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pupilMat);
    pupil.scale.set(0.65, 1.0, 0.6);
    pupil.position.set(sx * 0.115, 0.04, 0.292);
    head.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), creamMat);
    glint.position.set(sx * 0.115 + 0.018, 0.066, 0.305);
    head.add(glint);

    // Classic forehead tabby M-marks
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 0.04), darkStripeMat);
    mark.position.set(sx * 0.055, 0.17, 0.23);
    mark.rotation.z = sx * 0.22;
    head.add(mark);
  }

  // Cute pointed cat ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 8), tabbyMat);
    ear.position.set(sx * 0.2, 0.26, -0.01);
    ear.rotation.z = -sx * 0.25;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 6), innerEarMat);
    inner.position.set(sx * 0.195, 0.24, 0.035);
    inner.rotation.z = -sx * 0.25;
    head.add(inner);
  }

  // Graceful curling tabby tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.34);
  body.add(tail);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.1, -0.22),
    new THREE.Vector3(0.22, 0.22, -0.28),
    new THREE.Vector3(0.26, 0.38, -0.18),
  ]);
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.058, 8, false), tabbyMat));

  // Soft paws
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of [
    [-0.14, 0.22],
    [0.14, 0.22],
    [-0.14, -0.2],
    [0.14, -0.2],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.26, 8), tabbyMat);
    leg.position.set(lx, 0.13, lz);
    body.add(leg);
    legs.push(leg);
  }

  shadowify(root, true, true);
  return { root, body, tail, head, legs };
}

// ------------------------------------------------------------
// Cute Cartoon Wildlife Customers (with order indicator star!)
// ------------------------------------------------------------
export function buildWildlifeCustomer(
  species: WildlifeSpecies,
  textures: ProceduralTextures,
): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, textures.contactShadow, 0.56, 0.5, 0.025);

  const eyeMat = toonMat(textures, 0x1a1513);
  const whiteMat = toonMat(textures, 0xffffff);

  const addEyes = (y: number, z: number, sep = 0.11, r = 0.048) => {
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), eyeMat);
      e.position.set(sx * sep, y, z);
      g.add(e);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.4, 6, 6), whiteMat);
      gl.position.set(sx * sep + 0.015, y + 0.018, z + r * 0.72);
      g.add(gl);
    }
  };

  if (species === 'cardinal') {
    const red = toonMat(textures, 0xdf3b3b);
    const black = toonMat(textures, 0x26211f);
    const beak = toonMat(textures, 0xf29f38);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), red);
    body.scale.set(0.95, 1.05, 1.12);
    body.position.set(0, 0.46, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), red);
    head.position.set(0, 0.86, 0.14);
    g.add(head);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), red);
    crest.position.set(0, 1.14, 0.08);
    crest.rotation.x = -0.35;
    g.add(crest);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), black);
    mask.position.set(0, 0.84, 0.36);
    g.add(mask);
    const bill = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), beak);
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, 0.82, 0.48);
    g.add(bill);
    addEyes(0.89, 0.38, 0.1, 0.044);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.48), red);
    tail.position.set(0, 0.34, -0.45);
    tail.rotation.x = 0.25;
    g.add(tail);
  } else if (species === 'turtle') {
    const shell = toonMat(textures, 0x5c733d);
    const gold = toonMat(textures, 0xe8b84a);
    const skin = toonMat(textures, 0x7a8052);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), shell);
    dome.scale.set(1.0, 0.82, 1.18);
    dome.position.set(0, 0.16, 0);
    g.add(dome);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 16), gold);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 0.36, 0);
    g.add(stripe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skin);
    head.position.set(0, 0.3, 0.54);
    g.add(head);
    addEyes(0.36, 0.69, 0.085, 0.042);
  } else if (species === 'fox') {
    const russet = toonMat(textures, 0xd96834);
    const white = toonMat(textures, 0xfaf3e8);
    const dark = toonMat(textures, 0x2f241f);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.48, 8, 14), russet);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.5, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), russet);
    head.position.set(0, 0.94, 0.32);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 10), white);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.88, 0.6);
    g.add(snout);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), russet);
      ear.position.set(sx * 0.19, 1.24, 0.28);
      g.add(ear);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.4, 8), dark);
      leg.position.set(sx * 0.16, 0.2, 0.2);
      g.add(leg);
      const legB = leg.clone();
      legB.position.z = -0.22;
      g.add(legB);
    }
    addEyes(0.98, 0.57, 0.13, 0.05);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.78, 12), russet);
    tail.rotation.x = -1.15;
    tail.position.set(0, 0.56, -0.56);
    g.add(tail);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), white);
    tailTip.position.set(0, 0.68, -0.86);
    g.add(tailTip);
  } else if (species === 'owl') {
    const umber = toonMat(textures, 0x9e7448);
    const cream = toonMat(textures, 0xf6ebd6);
    const beak = toonMat(textures, 0xf0aa3c);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.36, 8, 14), umber);
    body.position.set(0, 0.52, 0);
    g.add(body);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), cream);
    chest.position.set(0, 0.48, 0.16);
    g.add(chest);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.14, 14), cream);
    face.rotation.x = Math.PI / 2;
    face.position.set(0, 0.86, 0.22);
    g.add(face);
    addEyes(0.88, 0.31, 0.12, 0.062);
    const bill = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 6), beak);
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, 0.8, 0.35);
    g.add(bill);
  } else {
    const coat = toonMat(textures, 0xc2ab93);
    const white = toonMat(textures, 0xfaf3e8);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), coat);
    body.scale.set(0.95, 0.95, 1.15);
    body.position.set(0, 0.38, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 14), coat);
    head.position.set(0, 0.74, 0.22);
    g.add(head);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.4, 6, 10), coat);
      ear.position.set(sx * 0.12, 1.14, 0.16);
      ear.rotation.z = -sx * 0.15;
      g.add(ear);
    }
    addEyes(0.78, 0.45, 0.12, 0.05);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), white);
    puff.position.set(0, 0.3, -0.38);
    g.add(puff);
  }

  // Cute floating golden order star above visiting customer
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe07d,
      emissive: 0xf0a63a,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  star.position.set(0, 1.62, 0);
  star.name = 'orderBadge';
  g.add(star);

  shadowify(g, true, true);
  return g;
}

// ------------------------------------------------------------
// 7 Interactive Yard Stations (positioned cleanly from STATIONS!)
// ------------------------------------------------------------
export function buildStations(textures: ProceduralTextures): Map<string, {
  group: THREE.Group;
  ring: THREE.Mesh;
}> {
  const map = new Map<string, { group: THREE.Group; ring: THREE.Mesh }>();

  const woodMat = toonMat(textures, 0xffffff, { map: textures.wood });
  const darkWoodMat = toonMat(textures, 0x6b4a30);
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.galvanized,
    metalness: 0.65,
    roughness: 0.34,
  });

  const getPos = (id: string) => {
    const st = STATIONS.find((s) => s.id === id)!;
    return [st.x, st.z, st.color] as const;
  };

  const makeStation = (id: string, ringR = 1.55) => {
    const [x, z, colorHex] = getPos(id);
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.userData.stationId = id;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(ringR - 0.14, ringR, 36),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    map.set(id, { group, ring });
    return group;
  };

  // 1. Galvanized Trash Bins
  const trash = makeStation('trash', 1.6);
  addContactShadow(trash, textures.contactShadow, 1.25, 0.9);
  for (const [tx, tz, tilt] of [
    [-0.45, 0.0, 0],
    [0.45, -0.22, 0.09],
  ]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.4, 1.08, 16), metalMat);
    can.position.set(tx, 0.54, tz);
    can.rotation.z = tilt;
    trash.add(can);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 16), metalMat);
    lid.position.set(tx + (tilt ? 0.18 : 0), 1.12, tz);
    lid.rotation.z = tilt ? -0.36 : 0.04;
    trash.add(lid);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI), metalMat);
    handle.position.set(tx + (tilt ? 0.2 : 0), 1.2, tz);
    trash.add(handle);
  }
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0xf2bf4d, metalness: 0.85, roughness: 0.2 }),
  );
  cap.position.set(0.05, 0.03, 0.65);
  trash.add(cap);
  shadowify(trash);

  // 2. Raised Garden Bed
  const garden = makeStation('garden', 1.9);
  addContactShadow(garden, textures.contactShadow, 1.85, 1.2);
  const soilMat = toonMat(textures, 0x5c3e2a);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.5, 1.7), woodMat);
  frame.position.set(0, 0.25, 0);
  garden.add(frame);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 1.48), soilMat);
  soil.position.set(0, 0.5, 0);
  garden.add(soil);
  const bushMat = toonMat(textures, 0x579c4c);
  const tomatoMat = toonMat(textures, 0xe8483c);
  const berryMat = toonMat(textures, 0x5a2e72);
  const mintMat = toonMat(textures, 0x7fd17d);
  for (let i = 0; i < 3; i++) {
    const bx = -0.84 + i * 0.84;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), i === 2 ? mintMat : bushMat);
    bush.position.set(bx, 0.78, i % 2 === 0 ? -0.16 : 0.16);
    garden.add(bush);
    if (i === 0) {
      for (const [ox, oy, oz] of [[-0.2, 0.88, 0.24], [0.16, 1.0, 0.18]]) {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), tomatoMat);
        tom.position.set(bx + ox, oy, oz - 0.16);
        garden.add(tom);
      }
    } else if (i === 1) {
      for (const [ox, oy, oz] of [[-0.16, 0.94, 0.28], [0.16, 0.84, 0.28]]) {
        const br = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), berryMat);
        br.position.set(bx + ox, oy, oz + 0.16);
        garden.add(br);
      }
    }
  }
  shadowify(garden);

  // 3. Yard Clothesline
  const clothesline = makeStation('clothesline', 1.75);
  addContactShadow(clothesline, textures.contactShadow, 1.5, 0.65);
  for (const px of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.25, 10), darkWoodMat);
    post.position.set(px, 1.125, 0);
    clothesline.add(post);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.68), darkWoodMat);
    bar.position.set(px, 2.18, 0);
    clothesline.add(bar);
  }
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.95, 6), woodMat);
  rope.rotation.z = Math.PI / 2;
  rope.position.set(0, 2.1, 0);
  clothesline.add(rope);
  const clothColors = [0x5d8ec2, 0xfaf0de, 0xde7a97, 0x89ba72];
  for (let i = 0; i < 4; i++) {
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.76, 0.05),
      toonMat(textures, clothColors[i], { side: THREE.DoubleSide }),
    );
    cloth.position.set(-0.96 + i * 0.64, 1.68, 0);
    cloth.rotation.x = i % 2 === 0 ? 0.09 : -0.07;
    clothesline.add(cloth);
  }
  shadowify(clothesline);

  // 4. Backyard Art Easel (moved front-left & angled toward isometric camera!)
  const art = makeStation('art', 1.65);
  art.rotation.y = 0.58; // Face directly toward our isometric camera!
  addContactShadow(art, textures.contactShadow, 1.35, 1.0);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.05), woodMat);
  tableTop.position.set(0, 0.8, 0);
  art.add(tableTop);
  for (const [lx, lz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), darkWoodMat);
    leg.position.set(lx, 0.4, lz);
    art.add(leg);
  }
  // Big cheerful cartoon easel canvas facing viewer
  const easelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.42, 0.1), woodMat);
  easelFrame.position.set(-0.08, 1.56, -0.18);
  easelFrame.rotation.x = -0.24;
  art.add(easelFrame);
  const easelCanvas = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 1.24, 0.12),
    toonMat(textures, 0xfaf3e4),
  );
  easelCanvas.position.set(-0.08, 1.56, -0.16);
  easelCanvas.rotation.x = -0.24;
  art.add(easelCanvas);
  const artColors = [0xf29f38, 0x5c9ad4, 0x76c46a, 0xe85555, 0xf7d259];
  for (let i = 0; i < 5; i++) {
    const dot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12),
      toonMat(textures, artColors[i]),
    );
    dot.rotation.x = Math.PI / 2 - 0.24;
    dot.position.set(
      -0.34 + (i % 3) * 0.26,
      1.36 + Math.floor(i / 3) * 0.34,
      -0.06 + Math.floor(i / 3) * 0.08,
    );
    art.add(dot);
  }
  // Cute paint bucket beside table
  const paintPot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.34, 12), toonMat(textures, 0xe85a5a));
  paintPot.position.set(0.58, 1.02, 0.22);
  art.add(paintPot);
  shadowify(art);

  // 5. Outdoor Camp Stove
  const stove = makeStation('stove', 1.5);
  addContactShadow(stove, textures.contactShadow, 1.15, 0.9);
  const sTable = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.96), woodMat);
  sTable.position.set(0, 0.78, 0);
  stove.add(sTable);
  for (const [lx, lz] of [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.12), darkWoodMat);
    leg.position.set(lx, 0.39, lz);
    stove.add(leg);
  }
  const kettleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.46, 16),
    toonMat(textures, 0x473d38),
  );
  kettleBody.position.set(-0.18, 1.08, 0);
  stove.add(kettleBody);
  const jamFill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.08, 14),
    toonMat(textures, 0x9c3b7a),
  );
  jamFill.position.set(-0.18, 1.29, 0);
  stove.add(jamFill);
  const ember = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0xff9a38, emissive: 0xff6b1c, emissiveIntensity: 2.0 }),
  );
  ember.position.set(-0.18, 0.87, 0);
  stove.add(ember);
  shadowify(stove);

  // 6. Porch Sewing Table
  const sewing = makeStation('sewing', 1.5);
  addContactShadow(sewing, textures.contactShadow, 1.15, 0.85);
  const sewTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.94), woodMat);
  sewTop.position.set(0, 0.78, 0);
  sewing.add(sewTop);
  for (const [lx, lz] of [[-0.62, -0.35], [0.62, -0.35], [-0.62, 0.35], [0.62, 0.35]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.12), darkWoodMat);
    leg.position.set(lx, 0.39, lz);
    sewing.add(leg);
  }
  const smMat = toonMat(textures, 0x395b78);
  const smBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.36), smMat);
  smBase.position.set(-0.12, 0.9, 0);
  sewing.add(smBase);
  const smArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.18), smMat);
  smArm.position.set(0.05, 1.08, 0);
  sewing.add(smArm);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.24, 12),
      toonMat(textures, [0xde7a97, 0x7cb2e0, 0xf2b149][i]),
    );
    sp.position.set(0.45, 0.98, -0.22 + i * 0.22);
    sewing.add(sp);
  }
  shadowify(sewing);

  // 7. Porch Market Stall (prominent front-right, 100% unobstructed, scalloped awning!)
  const market = makeStation('market', 1.95);
  market.rotation.y = 0.2;
  addContactShadow(market, textures.contactShadow, 1.65, 1.15);
  const mCounter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.92, 1.16), woodMat);
  mCounter.position.set(0, 0.46, 0);
  market.add(mCounter);
  for (const px of [-1.14, 1.14]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.38, 0.13), darkWoodMat);
    post.position.set(px, 1.19, -0.46);
    market.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.15, 1.68), toonMat(textures, 0xd44b46));
  awning.position.set(0, 2.38, 0.1);
  awning.rotation.x = 0.22;
  market.add(awning);
  const stripeMat = toonMat(textures, 0xfaf3e4);
  for (const sx of [-0.82, 0, 0.82]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 1.7), stripeMat);
    st.position.set(sx, 2.39, 0.1);
    st.rotation.x = 0.22;
    market.add(st);
  }
  // Cute scalloped awning fringe balls
  for (let i = -4; i <= 4; i++) {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8),
      i % 2 === 0 ? toonMat(textures, 0xd44b46) : stripeMat,
    );
    ball.position.set(i * 0.31, 2.18, 0.88);
    market.add(ball);
  }
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0xf7c54f, metalness: 0.85, roughness: 0.2 }),
  );
  bell.position.set(0.92, 0.92, 0.26);
  market.add(bell);
  shadowify(market);

  return map;
}

// ------------------------------------------------------------
// Cute Cartoon Winchester Bluegrass Yard (clear sightlines!)
// ------------------------------------------------------------
export function buildWinchesterYard(textures: ProceduralTextures): {
  group: THREE.Group;
  fireflies: THREE.Points;
  butterflies: THREE.Group[];
} {
  const group = new THREE.Group();

  // Bright grassy bluegrass meadow (extra wide for spread-out yard & zoomed camera)
  const lawn = new THREE.Mesh(
    new THREE.CircleGeometry(64, 48),
    toonMat(textures, 0xffffff, { map: textures.grass }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  group.add(lawn);

  // Cute limestone stepping stones connecting ALL widely spaced stations cleanly!
  const stoneMat = toonMat(textures, 0xffffff, { map: textures.limestone });
  const stones: Array<[number, number, number]> = [
    // Center spine from concrete sidewalk (-1.62, 2.85) down to Garden Bed (-2.2, 11.4)
    [-1.65, 3.8, 0.96],
    [-1.85, 5.4, 0.94],
    [-2.0, 7.2, 0.95],
    [-2.1, 9.1, 0.95],
    // Trail left to Camp Stove (-4.2, 4.6), Art Easel (-9.6, 0.6), and Trash Bins (-11.4, 6.2)
    [-3.1, 4.2, 0.9],
    [-5.8, 3.1, 0.9],
    [-7.7, 1.9, 0.9],
    [-10.2, 2.8, 0.88],
    [-10.8, 4.5, 0.9],
    // Trail right to Sewing Table (3.2, 2.0) and Market Stall (11.2, 4.6)
    [0.8, 2.7, 0.9],
    [5.6, 2.7, 0.92],
    [7.8, 3.4, 0.92],
    [9.4, 4.0, 0.9],
    // Trail down-right to Clothesline (6.2, 10.6)
    [2.1, 9.8, 0.9],
    [4.1, 10.3, 0.92],
    // Customer arrival trail coming clearly into view from far right
    [13.4, 5.8, 0.95],
    [15.0, 6.5, 0.95],
    [16.5, 7.1, 0.92],
  ];
  for (const [sx, sz, sr] of stones) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(sr * 0.58, sr * 0.65, 0.09, 8), stoneMat);
    stone.position.set(sx, 0.03, sz);
    stone.rotation.y = (sx + sz) * 0.7;
    stone.receiveShadow = true;
    stone.castShadow = false;
    group.add(stone);
  }

  // Flanking Neighborhood Houses — spaced widely with open side yards so NO trees clip!
  // Main house spans roughly x: [-6.2, +5.6], z: [-9.2, -3.2]
  const neighborLeft = new THREE.Group();
  neighborLeft.position.set(-16.2, 0, -7.8); // x: [-19.4, -13.0], z: [-10.8, -4.8]
  const nlBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.5, 5.2), toonMat(textures, 0xeaeef0));
  nlBody.position.y = 2.25;
  neighborLeft.add(nlBody);
  const nlRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 4), toonMat(textures, 0x3b4048));
  nlRoof.rotation.y = Math.PI / 4;
  nlRoof.position.y = 5.9;
  neighborLeft.add(nlRoof);
  const nlWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.16), toonMat(textures, 0xa8bcc9));
  nlWin.position.set(1.2, 2.4, 2.62);
  neighborLeft.add(nlWin);
  shadowify(neighborLeft, true, true);
  group.add(neighborLeft);

  const neighborRight = new THREE.Group();
  neighborRight.position.set(15.8, 0, -8.4); // x: [12.5, 19.1], z: [-11.4, -5.4]
  const nrBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.2, 5.2), toonMat(textures, 0xc3d0d9));
  nrBody.position.y = 2.1;
  neighborRight.add(nrBody);
  const nrRoof = new THREE.Mesh(new THREE.ConeGeometry(4.7, 2.6, 4), toonMat(textures, 0x34383f));
  nrRoof.rotation.y = Math.PI / 4;
  nrRoof.position.y = 5.5;
  neighborRight.add(nrRoof);
  const nrWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.16), toonMat(textures, 0xdee8ef));
  nrWin.position.set(-1.2, 2.3, 2.62);
  neighborRight.add(nrWin);
  shadowify(neighborRight, true, true);
  group.add(neighborRight);

  // Cute stone birdbath in the open sunny yard between stove, garden, sewing & clothesline
  const bath = new THREE.Group();
  bath.position.set(1.1, 0, 6.9);
  addContactShadow(bath, textures.contactShadow, 0.6, 0.55);
  const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.78, 10), stoneMat);
  bPed.position.y = 0.39;
  bath.add(bPed);
  const bBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.28, 0.2, 14), stoneMat);
  bBowl.position.y = 0.85;
  bath.add(bBowl);
  const bWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.05, 14),
    toonMat(textures, 0x7ec5e8),
  );
  bWater.position.y = 0.94;
  bath.add(bWater);
  shadowify(bath);
  group.add(bath);

  // Cute wooden mailbox beside the bottom of the walkway
  const mbox = new THREE.Group();
  mbox.position.set(0.1, 0, 12.6);
  const mPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), toonMat(textures, 0xd4aa72));
  mPost.position.y = 0.525;
  mbox.add(mPost);
  const mBoxBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.52), toonMat(textures, 0x3b4d63));
  mBoxBody.position.set(0, 1.12, 0);
  mbox.add(mBoxBody);
  const mFlag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.12), toonMat(textures, 0xd93f3f));
  mFlag.position.set(0.18, 1.18, 0.1);
  mbox.add(mFlag);
  shadowify(mbox);
  group.add(mbox);

  // Cute market display crate & pumpkin next to the Market Stall plaza (11.2, 4.6)
  const crateMat = toonMat(textures, 0xffffff, { map: textures.wood });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.58, 0.65), crateMat);
  crate.position.set(13.2, 0.29, 3.2);
  crate.rotation.y = -0.22;
  crate.castShadow = true;
  group.add(crate);
  const pumpMat = toonMat(textures, 0xe87b35);
  const pump = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), pumpMat);
  pump.scale.set(1.1, 0.85, 1.1);
  pump.position.set(13.2, 0.78, 3.2);
  pump.castShadow = true;
  group.add(pump);

  // Smiling little red garden toadstools near perimeter beds
  for (const [tx, tz, sc] of [
    [-6.2, 9.8, 1.0],
    [-6.7, 10.3, 0.72],
    [8.9, 11.4, 0.85],
    [-12.8, 8.2, 0.8],
  ]) {
    const sh = new THREE.Group();
    sh.position.set(tx, 0, tz);
    sh.scale.setScalar(sc);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.28, 8), toonMat(textures, 0xfaf3e4));
    st.position.y = 0.14;
    sh.add(st);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), toonMat(textures, 0xd94848));
    cap.position.y = 0.26;
    sh.add(cap);
    shadowify(sh);
    group.add(sh);
  }

  // Cute puffy cartoon trees — positioned with generous clearance from ALL 3 houses & ALL 7 stations!
  const trunkMat = toonMat(textures, 0x7c5838);
  const buildTree = (x: number, z: number, scale: number, isRedbud: boolean) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);
    addContactShadow(t, textures.contactShadow, 1.9, 1.8);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.5, 10), trunkMat);
    trunk.position.y = 1.25;
    t.add(trunk);
    const leafPalette = isRedbud
      ? [0xf0a6bd, 0xe38ba8, 0xf7bfd0]
      : [0x61a855, 0x74bd64, 0x529448];
    const blobs: Array<[number, number, number, number]> = [
      [0, 3.3, 0, 1.55],
      [-0.95, 2.8, 0.3, 1.05],
      [0.92, 2.9, -0.25, 1.08],
      [0.15, 4.0, 0.2, 1.02],
    ];
    blobs.forEach(([bx, by, bz, br], idx) => {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(br, 12, 10),
        toonMat(textures, leafPalette[idx % leafPalette.length]),
      );
      b.position.set(bx, by, bz);
      t.add(b);
    });
    shadowify(t, true, true);
    group.add(t);
  };

  // Side-yard gaps: left [-13.0, -6.2], right [5.6, 12.5] (canopy radius ≈ 2.0 * scale)
  buildTree(-9.6, -6.6, 1.02, false);   // Centered cleanly between main house & left neighbor
  buildTree(9.1, -6.4, 1.0, true);      // Centered cleanly between main house & right neighbor
  buildTree(-16.4, 3.8, 1.08, true);    // Far-left edge (clear of neighborLeft & Trash/Art)
  buildTree(16.8, 1.0, 1.06, false);    // Far-right edge (clear of neighborRight & Market Stall)
  // Backdrop horizon trees well behind all houses (z <= -13.8)
  buildTree(-10.4, -14.0, 1.18, true);
  buildTree(-6.2, -14.8, 1.25, false);
  buildTree(-0.8, -16.0, 1.32, false);
  buildTree(5.4, -14.8, 1.22, false);
  buildTree(17.6, -15.2, 1.24, false);

  // Cute round wildflowers framing the wider outer yard perimeter (clear of stations & houses!)
  const flowerGeo = new THREE.SphereGeometry(0.14, 8, 6);
  const flowerMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: textures.toonGradient });
  const flowerCount = 68;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const fColors = [0xffde6a, 0xfff8ed, 0xf29db5, 0x9ac0f2];
  for (let i = 0; i < flowerCount; i++) {
    const a = (i / flowerCount) * Math.PI * 2 + Math.random() * 0.25;
    const rad = 14.5 + Math.random() * 4.2;
    dummy.position.set(Math.cos(a) * rad, 0.14, Math.sin(a) * rad * 0.72 + 4.8);
    const sc = 0.75 + Math.random() * 0.7;
    dummy.scale.set(sc, sc * 0.85, sc);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    c.setHex(fColors[i % fColors.length]);
    flowers.setColorAt(i, c);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.computeBoundingSphere();
  group.add(flowers);

  // Animated fluttering garden butterflies!
  const butterflies: THREE.Group[] = [];
  const bfColors = [0xffd166, 0xf7a8c2, 0x8ad6f5];
  for (let i = 0; i < 3; i++) {
    const bf = new THREE.Group();
    const wMat = toonMat(textures, bfColors[i], { side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.CircleGeometry(0.15, 8), wMat);
    wL.position.x = -0.11;
    wL.rotation.x = Math.PI / 2;
    wL.name = 'wingL';
    const wR = wL.clone();
    wR.position.x = 0.11;
    wR.name = 'wingR';
    bf.add(wL, wR);
    bf.position.set(-2 + i * 3, 1.5, 6.5);
    group.add(bf);
    butterflies.push(bf);
  }

  // Gentle fireflies across the larger yard
  const fireflyCount = 52;
  const ffPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 30;
    ffPos[i * 3 + 1] = 0.9 + Math.random() * 4.0;
    ffPos[i * 3 + 2] = -2 + Math.random() * 16;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xffe680,
    size: 0.25,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  fireflies.name = 'fireflies';
  group.add(fireflies);

  return { group, fireflies, butterflies };
}
