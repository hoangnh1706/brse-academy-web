// Positions use metres. The distance table keeps the bogies and camera on the
// same curved centre line even where the railway swings away from the bay.
function buildRailway(T, canvas) {
  T.ColorManagement.legacyMode = false;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.18, 520);
  const V = T.Vector3,
    C = T.Color,
    TAU = Math.PI * 2;
  let seed = 7544;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(R() * a.length)];
  const clamp = (n, l = 0, h = 1) => Math.min(h, Math.max(l, n));
  const blend = (a, b, x) => a + (b - a) * x;
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const ambient = new T.HemisphereLight(0xfff6ef, 0xc7c4d4, 1.24);
  const light = new T.DirectionalLight(0xffedcd, 1.87);
  light.position.set(32, 60, 25);
  scene.add(ambient, light);
  scene.fog = new T.FogExp2(0xffe7c5, 0.005);
  const trackZ = (x) => 10 * Math.sin(x / 33 + 0.8) + 3 * Math.sin(x / 21);
  const road = new T.CatmullRomCurve3(
    Array.from(
      { length: 206 },
      (_, i) => new V(i * 4 - 320, 0, trackZ(i * 4 - 320)),
    ),
  );
  // Keep station zero in place while adding track behind the departure bridge.
  road.arcLengthDivisions = 205 * 20;
  const origin = road.getLengths(road.arcLengthDivisions)[55 * 20] + 103;
  const length = road.getLength(),
    point = (s) => road.getPointAt(clamp((s + origin) / length));
  const stone = 0x385264,
    iron = 0x243746,
    wood = 0x78453c,
    red = 0xdf3927,
    white = 0xfff0cf;
  const trainCenter = { value: 0 };
  const geometries = {
    box: new T.BoxGeometry(),
    round: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    roof: new T.CylinderGeometry(0.29, 0.71, 1, 4, 1, false, Math.PI / 4),
    cone: new T.ConeGeometry(0.5, 1, 9),
    ball: new T.SphereGeometry(0.5, 16, 12),
    rock: new T.IcosahedronGeometry(0.5, 2),
  };
  const verts = geometries.rock.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    verts.setY(
      i,
      y *
        (0.92 +
          0.12 * Math.sin(x * 33 + z * 14) +
          0.07 * Math.cos(z * 52 - x * 63)),
    );
  }
  geometries.rock.computeVertexNormals();
  const matte = new T.MeshLambertMaterial({ flatShading: false }),
    glow = new T.MeshBasicMaterial();
  // Small additive halos sit in world space and are occluded by buildings.
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = haloCanvas.height = 64;
  const ctx = haloCanvas.getContext("2d"),
    fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,230,170,.93)");
  fade.addColorStop(0.25, "rgba(255,145,62,.32)");
  fade.addColorStop(1, "rgba(255,105,30,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const haloMaterial = new T.SpriteMaterial({
    map: new T.CanvasTexture(haloCanvas),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const halos = [];
  function halo(x, y, z, size, root = scene) {
    const sprite = new T.Sprite(haloMaterial);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    root.add(sprite);
    if (root === scene) halos.push(sprite);
  }
  const batches = new Map(),
    dummy = new T.Object3D(),
    areas = [];
  let parent = scene;
  function shape(
    kind,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    ry = 0,
    rx = 0,
    rz = 0,
    lit = false,
  ) {
    const area = parent === scene ? Math.floor(x / 36) : 0;
    const key = area + kind + lit;
    if (!batches.has(key)) batches.set(key, { area, kind, lit, items: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches.get(key).items.push([dummy.matrix.clone(), new C(color)]);
  }
  function flush() {
    for (const { area, kind, lit, items } of batches.values()) {
      const mesh = new T.InstancedMesh(
        geometries[kind],
        lit ? glow : foliage[kind] || matte,
        items.length,
      );
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.frustumCulled = false;
      parent.add(mesh);
      if (parent === scene) areas.push([mesh, area * 36 + 18]);
    }
    batches.clear();
  }
  const box = (...args) => shape("box", ...args);
  const lamp = (x, y, z, w, h, d, c = 0xffdb83) =>
    shape("box", x, y, z, w, h, d, c, 0, 0, 0, true);
  const disk = (x, y, z, w, h, c) => shape("round", x, y, z, w, h, w, c);
  const ball = (x, y, z, w, h, d, c) => shape("ball", x, y, z, w, h, d, c);
  function beam(a, b, w, h, c) {
    const dir = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    box(
      mid.x,
      mid.y,
      mid.z,
      dir.length() + 0.025,
      h,
      w,
      c,
      -Math.atan2(dir.z, dir.x),
      0,
      Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
    );
  }
  // Ballast, continuous steel girders, sleepers and rails follow the curve.
  function lateral(s, z, y) {
    const a = point(s),
      b = point(s + 0.1)
        .sub(a)
        .normalize();
    return a.add(new V(-b.z * z, y, b.x * z));
  }
  for (let s = -288; s < 491; s += 2) {
    const a = point(s),
      b = point(s + 2),
      yaw = -Math.atan2(b.z - a.z, b.x - a.x);
    beam(lateral(s, 0, -0.48), lateral(s + 2, 0, -0.48), 3.94, 0.52, 0x4a5457);
    for (const side of [-1, 1]) {
      const u = side * 0.83;
      beam(lateral(s, u, 0), lateral(s + 2, u, 0), 0.13, 0.17, 0xa5acac);
      beam(
        lateral(s, side * 1.81, -1.06),
        lateral(s + 2, side * 1.81, -1.06),
        0.28,
        1.08,
        0x26485a,
      );
      beam(
        lateral(s, side * 1.97, -0.65),
        lateral(s + 2, side * 1.97, -0.65),
        0.1,
        0.12,
        0xcf9862,
      );
      if (s % 6 === 0) {
        beam(
          lateral(s, side * 1.8, -1.5),
          lateral(s + 6, side * 1.8, -3.45),
          0.22,
          0.24,
          stone,
        );
        beam(
          lateral(s, side * 1.8, -3.45),
          lateral(s + 6, side * 1.8, -1.5),
          0.22,
          0.24,
          stone,
        );
        beam(
          lateral(s, side * 1.8, -3.45),
          lateral(s + 6, side * 1.8, -3.45),
          0.31,
          0.32,
          iron,
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      const v = point(s + j * 0.666);
      box(v.x, -0.14, v.z, 0.24, 0.17, 2.8, 0x685045, yaw);
    }
    if (s % 18 === 0) {
      box(a.x, -6.6, a.z, 1.9, 10, 2.9, 0x566979, yaw);
      box(a.x, -3.6, a.z, 3, 0.85, 4.55, stone, yaw);
      box(a.x, -7.7, a.z, 3.6, 1.3, 4.6, stone, yaw);
      const v = lateral(s, -2.1, 0);
      disk(v.x, 2.47, v.z, 0.16, 6.25, iron);
      box(v.x, 5.14, v.z + 0.94, 0.14, 0.14, 3.3, iron);
      beam(lateral(s, -2.1, 3.98), lateral(s, -0.35, 5.12), 0.09, 0.09, iron);
      beam(lateral(s, 0, 5.02), lateral(s + 18, 0, 5.02), 0.043, 0.045, iron);
      beam(lateral(s, -2, 5.56), lateral(s + 18, -2, 5.56), 0.04, 0.04, iron);
      lamp(v.x, 3.35, v.z, 0.2, 0.38, 0.2, 0xfcc05e);
    }
  }
  // A seamless field shared by the terrain, sea and atmosphere.
  const bytes = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < bytes.length; i++) bytes[i] = R() * 256;
  const noise = new T.DataTexture(bytes, 256, 256);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.generateMipmaps = true;
  noise.minFilter = T.LinearMipMapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  matte.onBeforeCompile = (shader) => {
    shader.uniforms.trainCenter = trainCenter;
    shader.uniforms.grain = { value: noise };
    shader.vertexShader =
      "varying vec3 worldPos;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nworldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      "uniform float trainCenter; uniform sampler2D grain; varying vec3 worldPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 uvw=worldPos.xy+worldPos.z*vec2(.45,.74);
 float dust=texture2D(grain,uvw*.083).r*.43+texture2D(grain,uvw*.012).g*.38+texture2D(grain,uvw*.002).b*.34;
 float track=10.*sin(worldPos.x/33.+.8)+3.*sin(worldPos.x/21.);
 float shadow=(1.-smoothstep(125.,128.,abs(worldPos.x-trainCenter+112.)))*(1.-smoothstep(1.15,2.24,abs(worldPos.z-track-.25)))*(1.-smoothstep(.18,.42,worldPos.y));
 diffuseColor.rgb*=(.39+dust*.76)*(1.-.78*shadow);
 diffuseColor.rgb*=.74+.26*smoothstep(-7.,3.,worldPos.y);
 `,
      );
  };
  const foliage = {};
  function foliageMap(kind) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    function branch(x, y, u, v, w, col) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(u, v);
      g.stroke();
    }
    if (kind === "fir") {
      branch(256, 512, 256, 28, 9, "#453c32");
      for (let i = 0; i < 154; i++) {
        const y = 430 - i * 2.64,
          dx =
            (i % 2 ? 1 : -1) *
            (0.28 + R() * 0.72) *
            Math.pow(y / 430, 0.77) *
            211;
        branch(256, y, 256 + dx, y + 29, 3, "#203b32");
        for (let j = 0; j < 55; j++) {
          const t = R(),
            x = 256 + t * dx,
            v = y + 32 * t + R() * 23;
          branch(
            x,
            v,
            x + R() * 32 - 16,
            v - 12 - R() * 32,
            2 + R() * 5,
            pick(["#123731", "#244b3c", "#395846", "#54715a", "#253c32"]),
          );
        }
      }
    } else {
      for (let i = 0; i < 165; i++) {
        const a = R() * TAU,
          r = Math.sqrt(R()),
          x = 256 + Math.cos(a) * r * 212,
          y = 256 + Math.sin(a) * r * 208;
        const tone = 28 + (1 - y / 512) * 36 + R() * 20;
        for (let j = 0; j < 115; j++) {
          const v = R() * TAU,
            d = R() * 43;
          g.fillStyle =
            kind === "flower"
              ? "hsl(" +
                (345 + R() * 21) +
                ",62%," +
                (tone * 0.75 + 23 + R() * 15) +
                "%)"
              : "hsl(" +
                (98 + R() * 52) +
                ",29%," +
                (tone * 0.5 + R() * 11) +
                "%)";
          g.fillRect(
            x + Math.sin(v) * d,
            y + Math.cos(v) * d,
            2 + R() * 9,
            2 + R() * 8,
          );
        }
      }
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    foliage[kind] = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.46,
    });
    foliage[kind].alphaToCoverage = true;
    geometries[kind] = new T.PlaneGeometry();
  }
  for (const kind of ["fir", "flower", "leaves"]) foliageMap(kind);
  function tree(x, y, z, size, sakura = false) {
    const base = new V(x, y + size * 0.31, z);
    disk(x, y + size * 0.18, z, 0.055 * size, 0.36 * size, 0x4d3c32);
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        r = size * (0.08 + 0.32 * R()),
        v = new V(
          x + Math.sin(a) * r,
          y + size * (0.94 + 0.19 * R()) - r * 0.93,
          z + Math.cos(a) * r,
        );
      const elbow = base.clone().lerp(v, 0.52);
      elbow.x += (R() - 0.5) * size * 0.18;
      beam(base, elbow, size * 0.029, size * 0.029, 0x4b3932);
      beam(elbow, v, size * 0.016, size * 0.016, 0x47342b);
      for (let k = 0; k < 3; k++)
        shape(
          sakura ? "flower" : "leaves",
          v.x,
          v.y,
          v.z,
          size * 0.64,
          size * 0.52,
          1,
          0xfff6ef,
          a + k * 1.05,
          (R() - 0.5) * 1.35,
        );
    }
  }
  function pine(x, y, z, h) {
    const a = R() * 3;
    for (let j = 0; j < 3; j++)
      shape(
        "fir",
        x,
        y + h * 0.55,
        z,
        h * (0.64 + R() * 0.26),
        h * 1.1,
        1,
        0xeaf4f8,
        a + j * 1.047,
      );
  }
  function hut(x, y, z, w, h, roof = pick([0x27465a, 0x48596b, 0x9d493b])) {
    const wall = pick([0xffe1b3, 0xe9bd96, 0xd38b63, 0xc7d0c7, 0xffefda]);
    box(x, y + h / 2, z, w, h, w * 0.77, wall);
    shape("roof", x, y + h + 0.63, z, w * 1.26, 1.37, w * 1.08, roof);
    box(x, y + h + 1.33, z, w * 0.64, 0.17, 0.28, roof);
    for (let j = 0; j < Math.max(1, Math.floor(h / 2.7)); j++) {
      box(x, y + 1.4 + j * 2.7, z + w * 0.39, w * 0.84, 1.28, 0.08, wood);
      for (let k = -1; k <= 1; k++)
        lamp(
          x + k * w * 0.26,
          y + 1.4 + j * 2.7,
          z + w * 0.39 + 0.05,
          w * 0.213,
          0.99,
          0.05,
          pick([0xffce7c, 0xffe8ad, 0x485872]),
        );
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = R() * 300 - 55,
      z = -17 - R() * 34;
    if (x > 54 && x < 151) continue;
    box(x, -7.22, z, 3.4, 0.58, 1.2, 0x973f29);
    disk(x, -5.26, z, 0.065, 4.2, wood);
    shape("cone", x - 0.56, -5.17, z, 1.6, 3.5, 0.12, white);
  }
  // A blossom-lined local station with timber canopy and waiting benches.
  for (let s = 54; s < 150; s += 3) {
    const { x, z } = point(s);
    box(x, -5, z - 16, 4, 8.6, 34, 0x739663);
    tree(x, -1, z - 10 - R() * 6, 6 + R() * 5, true);
    if (s % 6 === 0) hut(x, -1, z - 22, 5, 4 + R() * 3);
    if (s < 79 || s > 117) tree(x, -1, z - 6, 4 + R() * 4, true);
  }
  for (let s = 82; s < 118; s += 2) {
    const { x, z } = point(s);
    box(x, -0.1, z - 4.7, 2.25, 1.7, 5.3, 0x879294);
    box(x, 0.8, z - 2.55, 2.25, 0.08, 0.26, 0xffb93c);
    if (s % 4 === 0) {
      box(x, 2.82, z - 5, 0.19, 4, 0.23, wood);
      box(x, 4.9, z - 4.93, 4.3, 0.27, 5.84, 0x375267);
      box(x, 4.66, z - 2.15, 4.3, 0.22, 0.19, red);
      lamp(x, 4.62, z - 3.23, 2.5, 0.11, 0.16);
      box(x, 1.24, z - 4, 2, 0.19, 0.68, wood);
      box(x, 1.5, z - 4.32, 2, 0.73, 0.13, wood);
    }
  }
  // A vermilion torii rises from the water at the inlet.
  function torii(x, z, y, s) {
    for (const sign of [-1, 1]) {
      disk(x + sign * 3 * s, y + 4 * s, z, 0.78 * s, 8 * s, red);
      disk(x + sign * 3 * s, y + 0.7 * s, z, 1 * s, 1.6 * s, iron);
      disk(x + sign * 3 * s, y + 7.6 * s, z, 1.08 * s, 0.36 * s, iron);
    }
    box(x, y + 6 * s, z, 9 * s, 0.42 * s, 0.64 * s, red);
    box(x, y + 8 * s, z, 10 * s, 0.65 * s, 0.94 * s, red);
    box(x, y + 8.48 * s, z, 11.45 * s, 0.37 * s, 1.27 * s, iron);
    for (const sign of [-1, 1])
      box(
        x + sign * 5.75 * s,
        y + 8.65 * s,
        z,
        1.67 * s,
        0.36 * s,
        1.27 * s,
        iron,
        0,
        0,
        sign * 0.2,
      );
    box(x, y + 7 * s, z, 0.8 * s, 1.96 * s, 0.55 * s, iron);
    lamp(x, y + 7 * s, z + 0.29 * s, 0.49 * s, 1.14 * s, 0.04, 0xffb551);
  }
  const bay = point(200);
  torii(bay.x + 15, bay.z - 28, -7.9, 1.96);
  for (let i = 0; i < 25; i++)
    shape(
      "rock",
      bay.x - 9 + R() * 15,
      -7,
      bay.z - 32 + R() * 14,
      7,
      5 + R() * 6,
      8,
      stone,
    );
  for (let i = 0; i < 8; i++)
    disk(
      bay.x - 3,
      -1 + i * 2,
      bay.z - 26,
      4 - i * 0.21,
      2.05,
      i % 2 ? red : white,
    );
  disk(bay.x - 3, 14, bay.z - 26, 4, 0.55, iron);
  lamp(bay.x - 3, 15, bay.z - 26, 2, 2, 2);
  shape("cone", bay.x - 3, 16.75, bay.z - 26, 4, 1.7, 4, red);
  // Hillside town, with a five-storey pagoda above the lantern street.
  for (let s = 245; s < 358; s += 5) {
    const { x, z } = point(s);
    for (let j = 0; j < 4; j++) {
      const y = -2 + j * 2;
      box(x, y - 6, z - 11 - j * 9, 6, 12, 10, 0x4a6559);
      hut(x, y, z - 12 - j * 9, 4 + R() * 2, 3 + R() * 4);
      if (R() > 0.44) pine(x + 2, y, z - 15 - j * 9, 5 + R() * 7);
    }
    disk(x, 2.4, z - 3.8, 0.19, 6.6, wood);
    box(x, 5.3, z - 3.5, 0.16, 0.17, 1.2, wood);
    for (let i = 0; i < 3; i++) {
      const a = point(s + i * 1.67);
      shape(
        "ball",
        a.x,
        4.53 - 0.18 * (i % 2),
        a.z - 3.1,
        0.88,
        1.2,
        0.88,
        i % 2 ? 0xff7141 : 0xffd185,
        0,
        0,
        0,
        true,
      );
      const center = 4.53 - 0.18 * (i % 2);
      for (const dy of [-0.54, 0.54])
        disk(a.x, center + dy, a.z - 3.1, 0.39, 0.135, iron);
      for (let rib = -3; rib <= 3; rib++)
        disk(
          a.x,
          center + rib * 0.12,
          a.z - 3.1,
          0.89 * Math.sqrt(1 - (rib * 0.2) ** 2),
          0.013,
          wood,
        );
      halo(a.x, 4.53 - 0.18 * (i % 2), a.z - 2.59, 2.7);
    }
  }
  const town = point(300);
  for (let j = 0; j < 5; j++) {
    const x = town.x - 5,
      y = 4 + j * 3.15,
      z = town.z - 36,
      w = 11 - j * 1.23;
    box(x, y, z, w * 0.7, 3.6, w * 0.7, 0xaa3728);
    for (let k = -2; k <= 2; k++)
      lamp(x + k * w * 0.135, y, z + w * 0.36, w * 0.085, 1.8, 0.16);
    shape("roof", x, y + 2.21, z, w * 1.26, 1.7, w * 1.26, 0x263950);
    for (let k = -5; k <= 5; k++)
      box(x + k * w * 0.093, y + 1.22, z + w * 0.52, 0.105, 0.52, 0.55, wood);
    box(x, y + 0.89, z + w * 0.51, w * 1.09, 0.105, 0.13, red);
    box(x, y + 1.43, z, w * 1.27, 0.18, w * 1.27, 0xf35325);
  }
  disk(town.x - 5, 22, town.z - 36, 0.28, 7, 0xc69c51);
  // Observation tower in front of the distant skyline.
  const city = point(400);
  halo(city.x + 16, 27.5, city.z - 37.4, 5);
  halo(bay.x - 3, 15, bay.z - 24.9, 6);
  function corner(j, k) {
    const w = 6.4 * Math.exp(-j * 0.32) + 0.48;
    return new V(
      city.x + 16 + (k % 2 ? 1 : -1) * w,
      -7 + j * 2.8,
      city.z - 38 + (k < 2 ? 1 : -1) * w,
    );
  }
  for (let j = 0; j < 10; j++) {
    for (let k = 0; k < 4; k++) {
      const a = corner(j, k),
        b = corner(j + 1, k);
      beam(a, b, 0.5, 0.5, j % 3 === 1 ? white : red);
      lamp(a.x, a.y, a.z, 0.6, 0.75, 0.6, 0xff733e);
      beam(a, corner(j + 1, k ^ 1), 0.19, 0.19, 0xff6034);
      beam(a, corner(j + 1, k ^ 2), 0.19, 0.19, red);
      beam(a, corner(j, k ^ 1), 0.26, 0.26, iron);
    }
    if (j === 5 || j === 8)
      lamp(
        city.x + 16,
        -7 + j * 2.8,
        city.z - 38,
        14 - j,
        0.86,
        14 - j,
        0xffbd58,
      );
    if (j === 5 || j === 8) {
      const span = 14 - j;
      for (const dy of [-0.57, 0.57])
        box(
          city.x + 16,
          -7 + j * 2.8 + dy,
          city.z - 38,
          span + 0.35,
          0.24,
          span + 0.35,
          iron,
        );
      for (let k = -5; k <= 5; k++)
        box(
          city.x + 16 + (k * span) / 11,
          -7 + j * 2.8,
          city.z - 38 + span * 0.51,
          0.12,
          1,
          0.2,
          iron,
        );
    }
  }
  lamp(city.x + 16, 23.5, city.z - 38, 0.28, 8, 0.28, 0xff6338);
  lamp(city.x + 16, 27.5, city.z - 38, 0.72, 0.72, 0.72, 0xff3333);
  flush();
  // Sixteen coupled cars, with streamlined cabs only at the ends.
  const cars = [],
    glazing = [];
  function panel(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    function rect(x, y, a, b, col, r = 0) {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x, y, a, b, r);
      g.fill();
    }
    function gradient(y, h, ...colors) {
      const grad = g.createLinearGradient(0, y, 0, y + h);
      colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
      return grad;
    }
    paint(g, rect, gradient);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const mat = new T.MeshPhongMaterial({
      map,
      emissiveMap: map,
      color: 0xd9e1ec,
      specular: 0x1f2328,
      shininess: 46,
    });
    glazing.push(mat);
    return mat;
  }
  // UV coordinates run from the gangway to the tip and from roof to keel.
  // Both sides share one livery. The windshield wraps across the crown.
  function bulletPaint(cab, rear) {
    return panel(3072, 640, (g, rect, grad) => {
      const line = (d, color, size) => {
        g.lineWidth = size;
        g.strokeStyle = color;
        g.stroke(new Path2D(d));
      };
      const fill = (d, color) => {
        g.fillStyle = color;
        g.fill(new Path2D(d));
      };
      rect(
        0,
        0,
        3072,
        640,
        grad(
          0,
          640,
          "#dfe5ec",
          "#ffffff",
          "#f9fdff",
          "#e1e8f0",
          "#8a9bab",
          "#303943",
        ),
      );
      const glass = grad(175, 150, "#102637", "#54758a", "#172940", "#314456");
      const limit = cab ? 1780 : 3072;
      for (let j = 0; j < (cab ? 10 : 17); j++) {
        const x = 304 + j * 146;
        g.save();
        g.translate(0, -33);
        rect(x, 189, 108, 111, "#a2afbb", 18);
        rect(x + 3, 191, 102, 106, "#162532", 16);
        rect(x + 7, 196, 94, 96, glass, 13);
        rect(x + 9, 202, 90, 5, "#93bad188", 2);
        rect(x + 8, 218, 92, 3, "#fcecd36b");
        rect(x + 9, 262, 90, 28, "#19253694", 8);
        if (j % 4 === 2) rect(x + 7, 195, 94, 43, "#98a3a8d9", 10);
        else {
          rect(x + 61, 241, 19, 25, "#182536a6", 9);
          rect(x + 51, 258, 39, 29, "#1923379f", 8);
        }
        g.restore();
      }
      for (const x of cab ? [68, 1802] : [68, 2825]) {
        rect(x, 145, 171, 262, "#485365", 16);
        rect(
          x + 3,
          148,
          165,
          257,
          grad(140, 280, "#f8fbff", "#eff5fc", "#c9d4e3"),
          14,
        );
        rect(x + 44, 177, 83, 123, "#0c1d30", 19);
        rect(x + 49, 183, 73, 112, glass, 15);
        rect(x + 138, 309, 13, 23, "#889098", 5);
        rect(x + 8, 397, 155, 5, "#8492a0");
        rect(x + 182, 161, 34, 29, "#23354a", 4);
        g.fillStyle = "white";
        g.font = "bold 23px sans-serif";
        g.fillText(rear ? "3" : cab ? "1" : "2", x + 192, 184);
      }
      for (let x = 0; x < limit; x += 294) {
        rect(x, 410, 2, 104, "#54607170");
        rect(x + 8, 428, 260, 2, "#f8fafaad");
      }
      rect(0, 406, limit, 3, "#6f7b87");
      rect(0, 414, limit, 5, "#155489");
      rect(0, 96, limit, 2, "#b1bdc9");
      if (!cab) {
        rect(0, 293, 3072, 16, "#155b99");
        return;
      }
      fill("M0 293H1880 Q2280 293 2790 357 Q2250 309 1880 309H0Z", "#145792");
      line("M1970 406Q2450 418 3072 397", "#7c8794", 2);
      line("M2070 0Q2120 222 2040 410", "#8698a556", 2);
      line("M2900 0Q2850 180 2838 302T2890 590", "#5e77928c", 2);
      // Split side windows and swept front glass, with a fine metal reveal.
      fill(
        "M2100 161Q2100 101 2150 97L2376 195Q2407 227 2365 234L2157 226Q2097 222 2100 161",
        "#8897a4",
      );
      fill(
        "M2107 161Q2107 114 2148 106L2370 199Q2393 224 2360 227L2157 219Q2107 215 2107 161",
        glass,
      );
      fill(
        "M2090 0H2550Q2550 124 2490 191Q2468 212 2404 188L2156 84Q2110 66 2090 0",
        grad(0, 193, "#122335", "#213c57", "#0b1728"),
      );
      line("M2111 6Q2160 75 2408 164T2540 20", "#9cb6d043", 6);
      line("M2532 40L2420 132L2355 144M2370 127L2455 147", "#071522", 5);
      fill(
        "M2450 220Q2500 208 2580 246L2765 321Q2620 292 2530 274Z",
        "#15334e",
      );
      fill(
        "M2530 253Q2570 251 2602 264L2684 298L2560 273Z",
        rear ? "#ff533e" : "#fff9db",
      );
      fill("M2140 243L2250 268H2140Z", "#566270");
    });
  }
  // Smooth cross-sections in metres: x, crown, underside, half-width, roundness.
  // The cabin slopes into a lower, narrower nose, ending in a rounded cap.
  const stations = [
    [-7.78, 3.77, 0.64, 1.48, 0.51],
    [-7.68, 3.79, 0.62, 1.51, 0.5],
    [1.45, 3.79, 0.62, 1.51, 0.5],
    [2.15, 3.77, 0.62, 1.51, 0.51],
    [2.75, 3.7, 0.62, 1.51, 0.55],
    [3.35, 3.55, 0.62, 1.5, 0.62],
    [4, 3.22, 0.62, 1.48, 0.73],
    [4.8, 2.69, 0.62, 1.43, 0.8],
    [5.45, 2.35, 0.62, 1.34, 0.84],
    [6.36, 2.07, 0.63, 1.16, 0.88],
    [7.03, 1.91, 0.66, 0.99, 0.92],
    [7.48, 1.77, 0.72, 0.77, 0.97],
    [7.76, 1.59, 0.82, 0.51, 1],
    [7.9, 1.4, 0.99, 0.26, 1],
    [7.95, 1.2, 1.19, 0.005, 1],
  ];
  function shell(cab) {
    const positions = [],
      uv = [],
      indices = [];
    const rows = cab
      ? stations
      : [
          ...stations.slice(0, 2),
          [7.68, 3.79, 0.62, 1.51, 0.5],
          [7.78, 3.77, 0.64, 1.48, 0.51],
        ];
    const sides = 80,
      stride = sides + 1;
    // Hermite interpolation with slope limiting keeps straight panels flat.
    const slope = (j, k) => {
      const a = rows[j - 1],
        b = rows[j],
        c = rows[j + 1];
      if (!a || !c) return 0;
      const u = (b[k] - a[k]) / (b[0] - a[0]),
        v = (c[k] - b[k]) / (c[0] - b[0]);
      return u * v > 0 ? (2 * u * v) / (u + v) : 0;
    };
    const pow = (v, p) =>
      Math.sign(v) * Math.pow(Math.abs(v) < 1e-8 ? 0 : Math.abs(v), p);
    for (let j = 0; j < rows.length - 1; j++) {
      const a = rows[j],
        b = rows[j + 1],
        dx = b[0] - a[0];
      for (let step = j ? 1 : 0; step <= 6; step++) {
        const t = step / 6,
          x = a[0] + dx * t;
        const [, top, bottom, width, power] = a.map(
          (v, k) =>
            blend(v, b[k], smooth(t)) +
            dx * t * (1 - t) * ((1 - t) * slope(j, k) - t * slope(j + 1, k)),
        );
        const row = positions.length / 3;
        for (let k = 0; k <= sides; k++) {
          const theta = (2 * Math.PI * k) / sides - Math.PI;
          const y =
            (top + bottom + (top - bottom) * pow(Math.cos(theta), power)) / 2;
          const z = width * pow(Math.sin(theta), power);
          positions.push(x, y, z);
          uv.push(
            (x + 7.78) / (cab ? 15.73 : 15.56),
            0.5 + Math.asin(pow(Math.cos(theta), power)) / Math.PI,
          );
          const q = row + k;
          if (row && k)
            indices.push(
              q - stride - 1,
              q - stride,
              q,
              q - stride - 1,
              q,
              q - 1,
            );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  const carCount=16, cabShell=shell(true), coachShell=shell(false);
  // Share the coach mesh and livery, including the GPU texture, across the consist.
  const coachPaint=bulletPaint(false,false);
  for (let i=0;i<carCount;i++){
    parent=new T.Group();
    scene.add(parent);
    cars.push(parent);
    const rear=i===carCount-1, cab=i===0||rear;
    const collector=i===3||i===11;
    const stock=new T.Mesh(cab?cabShell:coachShell,cab?bulletPaint(true,rear):coachPaint);
    if (rear) stock.rotation.y = Math.PI;
    parent.add(stock);
    const end = rear ? -1 : 1;
    box(-end * 7.88, 2.12, 0, 0.45, 2.85, 2.66, 0x252d33);
    if (!cab) box(7.88, 2.12, 0, 0.45, 2.85, 2.66, 0x252d33);
    box(-end, 0.58, 0, 12.8, 0.22, 2.16, 0x303b49);
    for (const sign of [-1, 1]) {
      for (const x of [-5.45, cab ? 3.46 : 5.45]) {
        box(end * x, 0.51, sign * 1.03, 2.86, 0.39, 0.36, 0x27303a);
        for (const dx of [-0.91, 0.91]) {
          for (const [diam, z, color] of [
            [0.8, 0.86, 0x14191e],
            [0.47, 1.18, 0x4a5158],
            [0.23, 1.25, 0x232930],
          ])
            shape(
              "round",
              end * x + dx,
              0.486,
              sign * z,
              diam,
              0.12,
              diam,
              color,
              0,
              Math.PI / 2,
            );
        }
        for (let k = -2; k <= 2; k++)
          box(end * x, 0.48 + k * 0.06, 1.23 * sign, 0.54, 0.03, 0.1, 0x617081);
      }
      if (cab) {
        if (!rear) halo(5.55, 1.655, sign * 1.305, 0.78, parent);
      } else if(collector) {
        const z = sign * 0.37;
        beam(new V(-0.83, 3.8, z), new V(0.57, 4.39, z), 0.045, 0.05, iron);
        beam(new V(0.57, 4.39, z), new V(-0.32, 4.98, z), 0.042, 0.04, iron);
      }
    }
    if (collector) box(-0.32, 4.98, 0, 0.19, 0.055, 1.84, iron);
    flush();
  }
  function refreshStill() {
    document.getElementById("sky").dataset.still = "";
  }
  // A cylindrical horizon at infinity. Ground, train and track retain their own parallax.
  const horizonSampling = `
 uniform sampler2D landscape;
 uniform float route; uniform float framing;
 uniform float ready;
 vec3 horizon(vec3 ray) {
   float a=atan(ray.x,-ray.z);
   float u=.5+(a+.245+framing+cameraPosition.x*.00064)/1.66;
   float y=clamp(ray.y+.028,0.,.59);
   vec3 morning=texture2D(landscape,vec2(u,.656+y*.636)).rgb;
   vec3 sunset=texture2D(landscape,vec2(u-.25,.342+min(y*.61,.273))).rgb;
   vec3 city=texture2D(landscape,vec2(u+.09,.036+min(y*.63,.253))).rgb;
   return mix(mix(morning,sunset,smoothstep(.86,1.37,route)),city,smoothstep(2.59,3.06,route));
 }
`;
  const loader = new T.TextureLoader();
  const landscape = loader.load("horizon.webp", () => {
    uniforms.ready.value = 1;
    refreshStill();
  });
  landscape.wrapS = T.MirroredRepeatWrapping;
  landscape.minFilter = T.LinearFilter;
  landscape.generateMipmaps = false;

  const uniforms = {
    landscape: { value: landscape },
    route: { value: 0 },
    framing: { value: 0 },
    ready: { value: 0 },
    grain: { value: noise },
    time: { value: 0 },
    night: { value: 0 },
    sunDir: { value: new V() },
    tint: { value: new C() },
  };
  // Reflect the moving horizon on dark glass, keeping the enamel and trim opaque.
  for (const panel of glazing) {
    panel.onBeforeCompile = (shader) => {
      for (const key of ["landscape", "route", "ready", "framing"])
        shader.uniforms[key] = uniforms[key];
      shader.fragmentShader = horizonSampling + "\n" + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <output_fragment>",
        `
        vec3 viewRay = normalize(vViewPosition);
        vec3 reflected=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
        float glassMask=(1.-smoothstep(.09,.31,diffuseColor.r))*smoothstep(.003,.026,diffuseColor.g);
        float fresnel=1.-max(0.,dot(normal,viewRay));
        vec3 env=horizon(vec3(reflected.x,reflected.y*.47+.047,-abs(reflected.z)));
        outgoingLight=mix(outgoingLight,env*env,ready*glassMask*(.17+.37*fresnel*fresnel));
        #include <output_fragment>
      `,
      );
    };
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(420, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
   varying vec3 dir;uniform float night;uniform vec3 sunDir;uniform vec3 tint;uniform float time;
   ${horizonSampling}
   uniform sampler2D grain;
 float clouds(vec2 q){
 return .49*texture2D(grain,q).r+.26*texture2D(grain,q*2.3).g+.15*texture2D(grain,q*5.3).b+.07*texture2D(grain,q*11.).r+.03*texture2D(grain,q*24.).g;
 }
 void main(){
 vec3 v=normalize(dir);
 float h=clamp(v.y*1.72,0.,1.);
 vec3 day=mix(vec3(1.,.846,.674),vec3(.175,.475,.70),pow(h,.69));
 vec3 dusk=mix(vec3(1.,.57,.38),vec3(.29,.27,.5),sqrt(h));
 vec3 c=mix(day,dusk,smoothstep(.04,.68,night));
 c=mix(c,mix(vec3(.42,.33,.48),vec3(.009,.036,.12),sqrt(h)),smoothstep(.57,1.,night));
 float r=length(v-sunDir);
 float moon=smoothstep(.58,.83,night);
 vec3 light=mix(vec3(1.,.64,.3),vec3(.56,.65,.9),moon);
 c+=light*(.48*exp(-r*6.)+.33*exp(-r*20.))*(1.-moon*.69);
 c=mix(c,mix(vec3(1.,.974,.84),vec3(.97,.94,.85),moon),1.-smoothstep(.036,.038,r));
 vec2 q=v.xz/(.08+max(0.,v.y))*.009+vec2(time*.00008,0.);
 float density=clouds(q);
 float mask=smoothstep(.46,.71,density)*smoothstep(.012,.127,v.y);
 vec3 mist=mix(vec3(1.,.95,.85),vec3(.64,.68,.77),smoothstep(.5,.84,density));
 mist=mix(mist,vec3(.99,.56,.42),night*.62);
 mist=mix(mist,vec3(.17,.18,.31),moon);
 c=mix(c,mist,mask*(.86-.43*moon));
 c=mix(tint,c,smoothstep(.0,.095,v.y));
 c=mix(c,horizon(v),ready*(1.-smoothstep(.31,.44,v.y)));gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const ocean = new T.Mesh(
    new T.PlaneGeometry(1300, 1100),
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        "varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}",
      fragmentShader: `
   varying vec3 pos;uniform float time;uniform float night;uniform vec3 tint;
   ${horizonSampling}
 uniform sampler2D grain;uniform vec3 sunDir;
 void main(){
 vec3 d=pos-cameraPosition;float depth=length(d);
 vec2 uv=pos.xz*vec2(.005,.029);
 float a=texture2D(grain,uv+time*.0016).r;
 float b=texture2D(grain,uv*2.6-time*.0025).g;
 float w=.48*a+.32*b+.2*texture2D(grain,uv*6.+a*.005).b;
 float glint=abs(normalize(d).x-sunDir.x+(w-.5)*.44);
 vec3 c=mix(vec3(.09,.265,.32),vec3(.52,.71,.74),smoothstep(6.,115.,depth));
 c=mix(c,vec3(.045,.107,.177),night);
 c+=(w-.5)*vec3(.23,.27,.29)*(1.-night*.59);
 c+=mix(vec3(1.,.78,.49),vec3(.74,.74,.84),night)*exp(-glint*11.)*(.13+smoothstep(.51,.8,w));
 vec3 ray=normalize(d);ray.y=-ray.y*.56+(w-.5)*.15;
 vec3 reflection=horizon(ray);
 float shadow=exp(-abs(pos.z-10.*sin(pos.x/33.+.8)-3.*sin(pos.x/21.))*.38);
 c=mix(c,reflection*vec3(.75,.86,.98),ready*(.48+.44*smoothstep(22.,160.,depth)))*(1.-shadow*.45);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(180, -7.62, 0);
  scene.add(ocean);
  const starsGeom = new T.BufferGeometry(),
    starsPos = [];
  for (let i = 0; i < 1300; i++)
    starsPos.push(R() * 460 - 230, 8 + R() * 120, -30 - R() * 185);
  starsGeom.setAttribute("position", new T.Float32BufferAttribute(starsPos, 3));
  const stars = new T.Points(
    starsGeom,
    new T.PointsMaterial({
      color: 0xfff4d6,
      size: 0.32,
      fog: false,
      transparent: true,
    }),
  );
  scene.add(stars);
  const petals = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xffc5c3 }),
    230,
  );
  const seeds = Array.from({ length: 230 }, () => [
    60 + R() * 80,
    R() * 15,
    R() * 19 - 10,
    R() * 8,
  ]);
  petals.frustumCulled = false;
  scene.add(petals);
  const haze = new C(),
    day = new C(0xffeacf),
    evening = new C(0xffb89a),
    night = new C(0x344367);
  // Local tracking shots alternate with crane shots over the water.
  // Quintic easing makes speed and acceleration continuous at each end.
  const easeShot = (v) => {
    const x = clamp(v);
    return x * x * x * (10 + x * (-15 + 6 * x));
  };
  const shots = [
    // aim along train, camera lead, height above rail, lateral clearance, lens
    [12.4, 8.6, 2.55, 6.15, 54],
    [-6, -7.2, 2.95, 6.8, 50],
    [12.6, 8.3, 1.95, 5.2, 55],
    [-7, -6.4, 3.25, 6.15, 52],
  ];
  const cameraKeys = [
    [17, 7.1, 32],
    [27, 10, 17],
    [18, 6.6, 33],
    [-16, 8.7, 21],
    [-8, 11, 32],
    [19, 11, 20],
    [17, 6.2, 34],
    [-15, 11, 20],
    [-9, 6.5, 35],
  ];
  const offsets = new T.CatmullRomCurve3(
    cameraKeys.map((v) => new V(...v)),
    false,
    "catmullrom",
    0.5,
  );
  let scale = 1,
    frameCost = 16,
    previous = 0,
    samples = 0;
  let width = 0,
    height = 0;
  function draw(t, p, mx, my) {
    const w = innerWidth,
      h = innerHeight,
      aspect = w / h,
      portrait = aspect < 0.96;
    // Reduce fill cost on slow GPUs with hysteresis to avoid resolution flicker.
    const now = performance.now(),
      elapsed = now - previous;
    previous = now;
    if (elapsed > 0 && elapsed < 220) {
      frameCost += (elapsed - frameCost) * 0.09;
      if (++samples >= 48) {
        const next =
          frameCost > 29
            ? Math.max(0.7, scale - 0.15)
            : frameCost < 18
              ? Math.min(1, scale + 0.15)
              : scale;
        if (next !== scale) {
          scale = next;
          width = 0;
        }
        samples = 0;
      }
    }
    if (width !== w || height !== h) {
      width = w;
      height = h;
      renderer.setPixelRatio(
        scale * Math.min(1.35, devicePixelRatio, 1800 / w),
      );
      renderer.setSize(w, h, false);
    }
    const s = 100 * p;
    trainCenter.value = point(s).x;
    const leg = Math.min(3, Math.floor(p)),
      phase = p - leg;
    const [aim, lead, eye, side, lens] = shots[leg];
    const close =
      easeShot((phase - 0.07) / 0.405) * easeShot((0.93 - phase) / 0.405);
    const wide = Math.sin(phase * Math.PI * 2) ** 2 * (1 - close);
    const trainAim = aim + (phase - 0.5) * 11;
    const focus = point(
      s + (portrait ? 3.3 : 0) * (1 - close) + trainAim * close,
    );
    const offset = offsets.getPoint(p / 4).multiplyScalar(1.13);
    offset.y += wide * 9.5;
    offset.z += wide * 6.5;
    for (let i = 0; i < cars.length; i++) {
      const d = s + 16 * (0.5 - i),
        a = point(d - 5.4),
        b = point(d + 5.4);
      cars[i].position.lerpVectors(a, b, 0.5);
      cars[i].rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    }
    const intro = 1 - smooth(p * 1.6),
      n = smooth((p - 0.45) / 3.55);
    offset.x += mx * 1.85 + Math.sin(t * 0.13) * 0.56;
    offset.y += my * 1.25;
    if (portrait) {
      offset.x += 7 * Math.tanh(offset.x / 8);
      offset.z *= 1.43;
    }
    const car = cars[aim > 0 ? 0 : 1];
    const trackShot = new V(
      trainAim - Math.sign(aim) * 8 + lead,
      eye + my * 0.32,
      side + (portrait ? 3 : 0) + mx * 0.45,
    )
      .applyQuaternion(car.quaternion)
      .add(car.position);
    camera.position.copy(focus).add(offset).lerp(trackShot, close);
    // Between two stops the framing moves from the reading column to the rails.
    const travelling = Math.sin(p * Math.PI) ** 4;
    const zoom = blend(portrait ? 62 : 45, portrait ? 67 : lens, close);
    camera.fov = zoom;
    camera.setViewOffset(
      w,
      h,
      -w * (portrait ? 0.01 : 0.105 - 0.007 * intro) * (1 - travelling),
      -h *
        (portrait ? 0.27 - 0.064 * intro : 0.169 + 0.036 * intro) *
        (1 - 0.72 * travelling),
      w,
      h,
    );
    camera.lookAt(focus.x, 1.92 + 0.21 * close, focus.z);
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    for (const material of Object.values(foliage))
      material.color.setRGB(1 - 0.82 * n, 0.99 - 0.77 * n, 0.97 - 0.62 * n);
    stars.material.opacity = smooth((n - 0.56) * 2.5);
    const az =
      -Math.PI +
      0.46 * Math.cos(p * 1.4) +
      0.49 * smooth((p - 2) / 1.2) -
      0.68 * smooth((p - 3) / 1);
    uniforms.sunDir.value
      .set(
        Math.sin(az - 0.22),
        0.14 + 0.025 * Math.cos(p * 1.6),
        Math.cos(az - 0.22),
      )
      .normalize();
    uniforms.framing.value = portrait ? 0.155 * intro : 0;
    uniforms.route.value = p;
    uniforms.time.value = t;
    uniforms.night.value = n;
    haze
      .copy(day)
      .lerp(evening, smooth(n * 1.6))
      .lerp(night, smooth((n - 0.56) * 2.4));
    uniforms.tint.value.copy(haze).convertLinearToSRGB();
    scene.fog.color.copy(haze);
    scene.fog.density = 0.0036 + 0.0026 * smooth(p * 0.74);
    light.intensity = 1.1 - 0.83 * n;
    ambient.intensity = 0.91 - 0.36 * n;
    ambient.color.set(0xfffbff).lerp(new C(0x819fe6), n);
    light.color.set(0xffeac9).lerp(new C(0xff9363), n);
    for (const [mesh, center] of areas)
      mesh.visible =
        Math.abs(center - focus.x) <
        (mesh.geometry === geometries.fir ? 116 : 171);
    petals.visible = p > 0.38 && p < 1.62;
    if (petals.visible) {
      seeds.forEach(([x, y, z, k], i) => {
        dummy.position.set(
          x + Math.sin(t * 0.56 + k) * 3,
          14 - ((y + t * 1.26) % 15),
          trackZ(x) + z + Math.cos(t + k),
        );
        dummy.rotation.set(t + k, k, t * 0.5 + k);
        dummy.scale.set(0.092, 0.036, 0.055);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
    }
    for (const m of glazing) {
      m.emissive.setRGB(0.045 + 0.22 * n, 0.04 + 0.14 * n, 0.03 + 0.09 * n);
    }
    haloMaterial.opacity = 0.22 + 0.78 * n;
    for (const sprite of halos)
      sprite.visible = Math.abs(sprite.position.x - focus.x) < 90;
    renderer.render(scene, camera);
  }
  return { draw };
}
