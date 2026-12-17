import { cinema } from "../shaders/cinema.js";
import { engrave } from "../rendering/engraving.js";
import * as T from "three";
import { GLTFLoader } from "../../vendor/GLTFLoader.js";
import { RoomEnvironment } from "../../vendor/RoomEnvironment.js";
import {
  landscape,
  botanical,
  spine,
  wood,
  wallpaper,
  preloadPrints,
} from "../rendering/prints.js";
export async function studio(canvas, progress) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const filter = cinema(renderer);
  renderer.info.autoReset = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.05, 60);
  scene.background = new T.Color(0xc9a38b);
  const pm = new T.PMREMGenerator(renderer),
    roomEnv = new RoomEnvironment();
  scene.environment = pm.fromScene(roomEnv, 0.06).texture;
  roomEnv.dispose();
  pm.dispose();
  const ambient = new T.HemisphereLight(0xb9aec5, 0x885640, 0.22);
  scene.add(ambient);
  const key = new T.DirectionalLight(0xffd0a1, 2.55);
  key.position.set(-5.4, 6.1, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -7,
    right: 7,
    top: 5,
    bottom: -5,
    far: 23,
    near: 0.1,
  });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0002;
  scene.add(key);
  const room = new T.Group();
  scene.add(room);
  const groups = {};
  const loader = new GLTFLoader();
  const names = ["atelier", "rose0", "rose1", "rose2"];
  const pressedKey = { value: new T.Vector2(-10, -10) };
  const keyDepth = { value: 0 };
  let releaseKeyAt = 0;
  function depressible(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.pressedKey = pressedKey;
      shader.uniforms.keyDepth = keyDepth;
      shader.vertexShader =
        "uniform vec2 pressedKey;uniform float keyDepth;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nif(position.y>.377 && position.y<.449 && all(lessThan(abs(position.xz-pressedKey),vec2(.153,.067))))transformed.y-=keyDepth;",
        );
    };
  }
  const loads = [0, 0, 0, 0],
    weights = [7159800, 62340, 65932, 65928];
  function loaded(i, n) {
    loads[i] = n;
    progress(
      Math.min(
        0.82,
        (0.82 * loads.reduce((a, b, i) => a + b * weights[i], 0)) /
          weights.reduce((a, b) => a + b),
      ),
    );
  }
  const files = await Promise.all(
    names.map(async (n, i) => {
      const a = await loader.loadAsync("./assets/models/" + n + ".glb", (e) => {
        if (e.total) loaded(i, e.loaded / e.total);
      });
      loaded(i, 1);
      return a.scene;
    }),
  );
  await preloadPrints((f) => progress(0.82 + f * 0.12));
  const dataLoader = new T.TextureLoader();
  const [woodNormal, rough] = await Promise.all(
    ["nuc-normal", "nuc-rugozitate"].map((name) =>
      dataLoader.loadAsync("./assets/textures/" + name + ".png"),
    ),
  );
  for (const t of [woodNormal, rough]) t.wrapS = t.wrapT = T.RepeatWrapping;
  progress(0.97);
  const art = [0, 1, 2].map((i) => landscape("carte" + i, i)),
    covers = [0, 1, 2].map((i) => landscape("film" + i, i, true)),
    herb = botanical();
  const oak = wood(),
    wall = wallpaper();
  for (const t of [oak, wall]) t.wrapS = t.wrapT = T.RepeatWrapping;
  const meshes = files[0].children.slice();
  for (const mesh of meshes) {
    const id = mesh.name.split("_")[0],
      g = (groups[id] ??= new T.Group());
    if (!g.parent) room.add(g);
    g.add(mesh);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.hit = [
      "Bed",
      "Chair",
      "Fittings",
      "ReadingRug",
      "Architecture",
    ].includes(id)
      ? "Room"
      : id;
    let m = mesh.material;
    if (!m) continue;
    m.envMapIntensity = 0.085;
    if (m.name === "lampsilk") {
      m.emissive.set(0xffa65e);
      m.emissiveIntensity = 0.48;
      m.side = T.DoubleSide;
    }
    if (["moon", "glass", "starlight"].includes(m.name)) {
      m.emissive.copy(m.color);
      m.emissiveIntensity = m.name === "glass" ? 0.36 : 1.75;
      m.roughness = m.name === "glass" ? 0.42 : 0.65;
    }
    if (
      (id === "Bed" || id === "Chair" || id === "Fittings") &&
      ["jade", "sage", "lilac", "wine", "ivory", "paper", "pink"].includes(
        m.name,
      )
    ) {
      m = mesh.material = m.clone();
      m.roughness = 0.97;
      m.side = T.DoubleSide;
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 vFiber;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n vFiber=position;",
          );
        shader.fragmentShader =
          "varying vec3 vFiber;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
        vec2 weave=vec2(vFiber.x+vFiber.y*.74,vFiber.z+vFiber.y*.65)*175.;
        vec2 attenuation=exp(-fwidth(weave));
        diffuseColor.rgb*=.97+.052*dot(sin(weave)*attenuation,vec2(1.));`,
          );
      };
    }
    if (
      [
        "leaf",
        "lightleaf",
        "pink",
        "ruby",
        "blush",
        "cream",
        "ivory",
        "coral",
      ].includes(m.name)
    )
      m.side = T.DoubleSide;
    if (m.name === "bulb") {
      m.emissive.set(0xffbd66);
      m.emissiveIntensity = 2.2;
    }
    if (["oak", "wall", "walnut", "smoked"].includes(m.name)) {
      const isFloor = ["walnut", "smoked"].includes(m.name);
      let isWood = m.name !== "wall";
      let pos = mesh.geometry.attributes.position,
        uv = [];
      for (let i = 0; i < pos.count; i++)
        uv.push(
          (isFloor ? pos.getZ(i) : pos.getX(i)) / (isWood ? 5 : 1.55),
          (isFloor ? pos.getX(i) : isWood ? pos.getZ(i) : pos.getY(i)) /
            (isWood ? 2.9 : 1.55),
        );
      mesh.geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      m.map = isWood ? oak : wall;
      if (!isFloor) m.color.set(0xffffff);
      if (isWood) {
        m.roughnessMap = rough;
        m.normalMap = woodNormal;
        m.normalScale.set(0.27, 0.27);
      }
      // Window light, broad soft-edged mullions and warm pools around each lamp.
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 vAtelier;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n vAtelier=(modelMatrix*vec4(position,1.)).xyz;",
          );
        shader.fragmentShader =
          "varying vec3 vAtelier;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
         #include <color_fragment>
         float stripe=vAtelier.x*.81+vAtelier.y*.53+vAtelier.z*.48;
         float mask=smoothstep(-.85,.85,sin(stripe*2.7+.3));
         float windowLight=mask*exp(-.13*pow(stripe+2.9,2.));
         diffuseColor.rgb*=mix(vec3(.76,.67,.68),vec3(1.20,1.08,.91),windowLight);
         float bulbsY=2.65+.55*(.5+.5*cos((vAtelier.x-.3)*1.44));
         float glow=exp(-6.*abs(vAtelier.y-bulbsY))*exp(-1.5*abs(vAtelier.z+2.45));
         diffuseColor.rgb+=glow*vec3(.11,.055,.014);
       `,
          );
      };
    }
  }
  function pivot(id, x, y, z) {
    let g = groups[id];
    g.position.set(x, y, z);
    g.children.forEach((m) => m.position.sub(g.position));
    return g;
  }
  pivot("Lid", 0, 0.47, -1.11);
  pivot("Tray", -0.36, 0.49, -0.8);
  groups.Tray.position.y -= 0.061;
  const ink = engrave(groups);
  for (const mesh of groups.Player.children)
    if (mesh === ink || ["metal", "cream"].includes(mesh.material?.name)) {
      mesh.material = mesh.material.clone();
      depressible(mesh.material);
    }
  const disc = groups.Disc;
  disc.position.set(0.45, 0.095, 1.47);
  function panel(g, x, y, z, w, h, texture, horizontal = false, lit = true) {
    const material = lit
      ? new T.MeshStandardMaterial({
          map: texture,
          roughness: 0.78,
          metalness: 0.015,
        })
      : new T.MeshBasicMaterial({ map: texture, toneMapped: false });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    if (horizontal) m.rotation.x = -Math.PI / 2;
    g.add(m);
    m.receiveShadow = lit;
    return m;
  }
  const screen = panel(
    groups.Lid,
    0,
    1.57 - 0.47,
    -0.927 + 1.11,
    2.37,
    1.16,
    covers[0],
    false,
    false,
  );
  const frame = panel(groups.Frame, 3.43, 1.04, -1.028, 1.2, 1.71, herb);
  panel(groups.Case, -0.88, 0.099, 1.47, 1.14, 0.91, art[0], true);
  for (let [i, x, y, w, h] of [
    [0, -2.8, 2.42, 0.52, 0.67],
    [1, -1.68, 2.6, 0.66, 0.54],
    [2, 2.12, 2.42, 0.55, 0.69],
    [3, 4.34, 2.66, 0.64, 0.55],
  ]) {
    const print = panel(
      room,
      x,
      y + 0.027,
      -1.99,
      w * 0.85,
      h * 0.73,
      art[i % 3],
    );
    print.userData.hit = "Print" + i;
  }
  for (let [i, x, h] of [
    [0, -4.23, 1.83],
    [1, -3.87, 1.72],
    [2, -3.49, 1.9],
    [3, -3.09, 1.78],
    [4, -2.7, 1.65],
  ])
    panel(groups["Book" + i], x, h / 2, -0.068, 0.28, h * 0.7, spine(i));
  // A lacquer label on the loose disc leaves a reflective outer band.
  const ring = new T.Mesh(
    new T.RingGeometry(0.09, 0.432, 72),
    new T.MeshStandardMaterial({
      map: art[1],
      metalness: 0.24,
      roughness: 0.31,
      side: T.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.027;
  disc.add(ring);
  for (let i = 0; i < 16; i++) {
    const band = new T.Mesh(
      new T.RingGeometry(0.44 + i * 0.0022, 0.441 + i * 0.0022, 64),
      new T.MeshStandardMaterial({
        color: new T.Color().setHSL(i / 16, 0.25, 0.68),
        metalness: 0.58,
        roughness: 0.32,
      }),
    );
    band.rotation.x = -Math.PI / 2;
    band.position.y = 0.026;
    disc.add(band);
  }
  // Texture-based contact falloff under props supplements the directional shadow.
  const soft = document.createElement("canvas");
  soft.width = soft.height = 96;
  let ctx = soft.getContext("2d"),
    grad = ctx.createRadialGradient(48, 48, 3, 48, 48, 48);
  grad.addColorStop(0, "rgba(49,31,28,.53)");
  grad.addColorStop(0.57, "rgba(49,31,28,.24)");
  grad.addColorStop(1, "rgba(49,31,28,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(soft),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const [x, z, w, d] of [
    [0, -0.27, 3.7, 2.5],
    [-3.47, -0.66, 2.7, 1.8],
    [3.43, -1.08, 1.9, 0.8],
    [2.14, -1.03, 0.86, 0.81],
    [3.53, 0.1, 1.34, 0.9],
    [-3.52, 0.62, 0.94, 0.85],
    [2.26, 1.04, 1.1, 0.9],
    [-0.2, 1.47, 3, 1.3],
    [-2.04, .50, .98, .86],
  ]) {
    const sh = new T.Mesh(new T.PlaneGeometry(w, d), shade);
    sh.position.set(x, 0.012, z);
    sh.rotation.x = -Math.PI / 2;
    room.add(sh);
  }
  for (const [x, z, w, d] of [
    [6.96, 7.28, 2.4, 2.7],
    [-4.15, 7.9, 4.35, 4.4],
    [-5.04, 5.14, 1.42, 1.42],
    [7.35, 4.9, 1.52, 1.52],
  ]) {
    const contact = new T.Mesh(new T.PlaneGeometry(w, d), shade);
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(x, -2.576, z);
    room.add(contact);
  }
  const flames = [];
  function practical(x, y, z, color, intensity, reach) {
    const light = new T.PointLight(color, intensity, reach, 2);
    light.position.set(x, y, z);
    room.add(light);
    return light;
  }
  for (let [x, z] of [
    [1.62, 0.31],
    [-1.88, -0.39],
    [4.55, 0.97],
  ]) {
    const light = practical(x, 0.42, z, 0xffa454, 5.6, 6);
    const flame = new T.Mesh(
      new T.SphereGeometry(1, 10, 9),
      new T.MeshBasicMaterial({ color: 0xffe3a1, toneMapped: false }),
    );
    flame.position.set(x, 0.285, z);
    room.add(flame);
    flames.push({ light, flame });
  }
  for (const [x, y, z, power] of [
    [-3.8, 2.95, -1.85, 7],
    [0.3, 2.9, -1.9, 8],
    [4.4, 2.95, -1.85, 6],
    [-5.48, 3.0, 7.85, 4],
    [-5.04, 0.05, 5.14, 24],
    [7.35, 0.49, 4.9, 30],
  ])
    practical(x, y, z, 0xffbe80, power, 10);
  practical(8.76, 2.1, 7.38, 0x829cdb, 9, 10);
  practical(8.84, 2.77, 10.22, 0xffbc81, 3.8, 4);
  // The garland over the desk casts the dominant shadow from its actual location.
  const spill = new T.SpotLight(0xffc28a, 32, 14, 1.25, 0.78, 2);
  spill.position.set(-2.8, 3.1, -1.87);
  spill.target.position.set(0.1, 0.04, 0.65);
  spill.castShadow = true;
  spill.shadow.normalBias = 0.018;
  spill.shadow.bias = -0.0002;
  room.add(spill, spill.target);
  // Opening bouquet, instanced once per petal material and botanical master.
  const intro = new T.Group();
  scene.add(intro);
  const blooms = [];
  for (let type = 0; type < 3; type++) {
    let count = 9,
      items = [];
    for (let j = 0; j < count; j++) {
      let i = j * 3 + type,
        a = i * 2.39996,
        r = Math.sqrt(i / 27) * 1.63;
      items.push({
        x: r * cos(a),
        y: r * Math.sin(a) * 0.86,
        z: 0.7 * Math.sqrt(Math.max(0, 1 - (r / 1.7) ** 2)),
        a,
        i,
        s: 0.315 + 0.044 * (1 + Math.sin(i * 8.15)),
      });
    }
    for (let part of files[type + 1].children) {
      part.material.side = T.DoubleSide;
      const inst = new T.InstancedMesh(part.geometry, part.material, count);
      inst.frustumCulled = false;
      intro.add(inst);
      blooms.push([inst, items]);
    }
  }
  function cos(a) {
    return Math.cos(a);
  }
  const dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3();
  function bloom(t) {
    for (const [inst, items] of blooms) {
      for (let j = 0; j < items.length; j++) {
        let p = items[j],
          k = T.MathUtils.smoothstep(t - p.i * 0.012, 0, 1.3);
        dummy.position.set(p.x, p.y, p.z);
        normal.set(p.x * 0.22, p.y * 0.2, 1).normalize();
        dummy.quaternion.setFromUnitVectors(up, normal);
        dummy.rotateY(p.a);
        dummy.scale.setScalar(p.s * (0.03 + 0.97 * k));
        dummy.updateMatrix();
        inst.setMatrixAt(j, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  }
  const dust = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 85; i++)
    pts.push(
      Math.sin(i * 37.31) * 6,
      0.4 + ((i * 17) % 47) / 13,
      Math.cos(i * 13.9) * 2,
    );
  dust.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffe2ac,
      size: 0.014,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  scene.add(motes);
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = haloCanvas.height = 64;
  const hc = haloCanvas.getContext("2d"),
    hg = hc.createRadialGradient(32, 32, 0, 32, 32, 32);
  hg.addColorStop(0, "rgba(255,235,174,.85)");
  hg.addColorStop(0.15, "rgba(255,194,110,.48)");
  hg.addColorStop(0.53, "rgba(255,155,72,.12)");
  hg.addColorStop(1, "rgba(255,135,75,0)");
  hc.fillStyle = hg;
  hc.fillRect(0, 0, 64, 64);
  const stars = [];
  for (let i = 0; i < 49; i++) {
    let x = -9.5 + i * 0.4;
    stars.push(
      x,
      2.55 + 0.55 * (0.5 + 0.5 * Math.cos((x - 0.3) * 1.44)),
      -2.066,
    );
  }
  for (let i = 0; i < 39; i++) {
    const z = -2.46 + i * 0.4;
    stars.push(-5.81, 3.11 + 0.32 * Math.cos((z + 2.6) * 1.32), z);
  }
  const glowGeo = new T.BufferGeometry();
  glowGeo.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  room.add(
    new T.Points(
      glowGeo,
      new T.PointsMaterial({
        map: new T.CanvasTexture(haloCanvas),
        size: 0.43,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  const target = new T.Vector3(),
    desired = new T.Vector3(),
    look = new T.Vector3();
  let focus = "Room",
    isIntro = false,
    mode = "Balanced",
    scale = 1,
    avg = 16.7,
    samples = 0;
  const views = {
    Room: [
      [0, 2.92, 8.15],
      [0, 1.09, -0.23],
    ],
    Paper: [
      [0, 2.47, 4.55],
      [0, 1.54, 0.87],
    ],
    Player: [
      [0.08, 2.35, 4.54],
      [0, 1.03, -0.45],
    ],
    Jar: [[-1.56, 1.52, 2.96],[-1.60,.71,.50]],
    Frame: [
      [3.26, 1.65, 2.58],
      [3.43, 1.04, -1.07],
    ],
    Flowers: [
      [2.24, 2.08, 2.03],
      [2.14, 1.06, -1.03],
    ],
    Letter: [
      [-2.35, 2.05, 3.03],
      [-2.46, 0.06, 1.35],
    ],
    Book: [
      [0, 2.64, 5.25],
      [0, 1.54, 0.87],
    ],
    Tea: [
      [3.35, 1.64, 3.05],
      [3, 0.32, 0.4],
    ],
  };
  let yaw = 0,
    pitch = 0,
    displayYaw = 0,
    displayPitch = 0,
    shadowTime = 0;
  function turn(dx, dy) {
    if (focus !== "Room" || isIntro) return;
    yaw = T.MathUtils.clamp(
      yaw - (dx / innerWidth) * 3.35,
      (-80 * Math.PI) / 180,
      (80 * Math.PI) / 180,
    );
    pitch = T.MathUtils.clamp(pitch + (dy / innerHeight) * 0.86, -0.27, 0.28);
  }
  function center() {
    yaw = 0;
    pitch = 0;
  }
  function frameView() {
    let v = views[focus] || views.Room;
    desired.fromArray(v[0]);
    look.fromArray(v[1]);
    let factor = Math.max(1, 1.88 / camera.aspect);
    desired.sub(look).multiplyScalar(factor).add(look);
  }
  function resize() {
    let w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        { Performance: 1, Balanced: 1.55, Ultra: 2 }[mode],
      ) * scale,
    );
    renderer.setSize(w, h, false);
    frameView();
  }
  const detailMeshes = meshes
    .filter((m) => ["Flowers", "Plant", "Tea"].includes(m.name.split("_")[0]))
    .map((mesh) => ({ mesh, high: mesh.geometry }));
  let lowDetails,
    detailRequest = null;
  function detail() {
    const low = mode === "Performance" || (scale < 0.76 && focus === "Room");
    if (low && !lowDetails && !detailRequest) {
      detailRequest = loader
        .loadAsync("./assets/models/details-low.glb")
        .then((file) => {
          lowDetails = new Map(
            file.scene.children.map((m) => [m.name, m.geometry]),
          );
          const materials = new Set(file.scene.children.map((m) => m.material));
          materials.forEach((m) => m.dispose());
          detail();
        })
        .catch(() => {
          detailRequest = null;
        });
      return;
    }
    for (const { mesh, high } of detailMeshes)
      mesh.geometry =
        low && lowDetails ? lowDetails.get(mesh.name) || high : high;
  }
  function quality(q) {
    mode = q;
    scale = 1;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    key.shadow.map?.dispose();
    key.shadow.map = null;
    spill.shadow.map?.dispose();
    spill.shadow.map = null;
    spill.shadow.mapSize.setScalar(
      q === "Ultra" ? 2048 : q === "Balanced" ? 1024 : 512,
    );
    detail();
    motes.visible = q !== "Performance";
    resize();
  }
  function view(k) {
    renderer.shadowMap.needsUpdate = true;
    focus = k;
    detail();
    frameView();
  }
  function opening(on) {
    renderer.shadowMap.needsUpdate = true;
    isIntro = on;
    key.intensity = on ? 2.55 : 0.095;
    key.castShadow = on;
    ambient.intensity = on ? 0.62 : 0.22;
    intro.visible = on;
    room.visible = !on;
    scene.background.set(on ? 0xe1c7bb : 0x281e2a);
    if (!on) {
      view("Room");
      camera.position.copy(desired).add(new T.Vector3(0, 0.15, 0.65));
      target.copy(look);
    }
  }
  function draw(dt, time, elapsed) {
    keyDepth.value = Math.max(
      0,
      Math.sin(
        Math.PI *
          T.MathUtils.clamp((releaseKeyAt - performance.now()) / 230, 0, 1),
      ) * 0.026,
    );
    if (isIntro) {
      intro.scale.setScalar(1 + Math.max(0, elapsed - 5) * 0.33);
      bloom(elapsed);
      intro.rotation.z = 0.055 * Math.sin(elapsed * 0.6);
      camera.position.set(
        0.1 * Math.sin(elapsed),
        0.02,
        6.7 - Math.min(elapsed, 4) * 0.16,
      );
      camera.lookAt(0, 0, 0);
    } else {
      let a = 1 - Math.exp(-dt * 5);
      displayYaw += (yaw - displayYaw) * (1 - Math.exp(-dt * 9));
      displayPitch += (pitch - displayPitch) * (1 - Math.exp(-dt * 9));
      const side = focus === "Room" ? Math.sin(Math.abs(displayYaw)) : 0;
      const fov = 36 + side * 24;
      if (Math.abs(camera.fov - fov) > 0.015) {
        camera.fov += (fov - camera.fov) * a;
        camera.updateProjectionMatrix();
      }
      if (focus === "Room") {
        const tilt =
          -0.216 - side * (displayYaw < 0 ? 0.39 : 0.18) + displayPitch;
        look
          .set(
            Math.sin(displayYaw) * Math.cos(tilt),
            Math.sin(tilt),
            -Math.cos(displayYaw) * Math.cos(tilt),
          )
          .multiplyScalar(8.55)
          .add(desired);
      }
      for (let i = 0; i < flames.length; i++) {
        const { light, flame } = flames[i],
          s =
            Math.sin(time * 5.7 + i * 2.7) * 0.53 +
            Math.sin(time * 9.1 + i) * 0.31 +
            Math.sin(time * 2.1 + i * 3) * 0.16;
        flame.scale.set(0.026, 0.078 + s * 0.012, 0.029);
        flame.rotation.z = s * 0.16;
        light.intensity = 5.6 * (1 + s * 0.075);
      }
      shadowTime += dt;
      if (scale > 0.76 && mode !== "Performance" && shadowTime > 0.19) {
        shadowTime = 0;
        spill.position.x = -2.8 + 0.023 * Math.sin(time * 3.7);
        renderer.shadowMap.needsUpdate = true;
      }
      camera.position.lerp(desired, a);
      target.lerp(look, a);
      camera.lookAt(target);
      motes.position.y = Math.sin(time * 0.23) * 0.055;
    }
    renderer.info.reset();
    filter.render(
      scene,
      camera,
      isIntro ? camera.position.z - 0.5 : camera.position.distanceTo(target),
      mode === "Ultra" && scale > 0.84,
    );
  }
  function measure(ms) {
    avg = avg * 0.96 + Math.min(ms, 1200) * 0.04;
    samples += ms;
    if (samples < 1800) return;
    samples = 0;
    let next =
      avg > 27
        ? Math.max(0.63, scale - 0.09)
        : avg < 18
          ? Math.min(1, scale + 0.04)
          : scale;
    if (next !== scale) {
      scale = next;
      detail();
      motes.visible = mode !== "Performance" && scale > 0.71;
      resize();
    }
  }
  function pick(e) {
    const p = new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      ray = new T.Raycaster();
    ray.setFromCamera(p, camera);
    for (let { object } of ray.intersectObjects(room.children, true)) {
      let o = object;
      while (o) {
        if (o.userData.hit) {
          if (o.userData.hit === "Player" && focus === "Player") {
            const point = ray.intersectObject(object)[0]?.point;
            if (
              point?.x > 0.52 &&
              point.y > 0.37 &&
              point.z > -0.56 &&
              point.z < 0.44
            ) {
              if (e.type === "pointerup") {
                const xs = point.z > 0.16 ? [0.69, 1.06] : [0.65, 0.89, 1.13],
                  zs = point.z > 0.16 ? [0.3] : [-0.43, -0.21, 0.01];
                const nearest = (values, v) =>
                  values.reduce((a, b) =>
                    Math.abs(a - v) < Math.abs(b - v) ? a : b,
                  );
                pressedKey.value.set(
                  nearest(xs, point.x),
                  nearest(zs, point.z),
                );
                releaseKeyAt = performance.now() + 230;
              }
              return point.z > 0.16
                ? point.x > 0.92
                  ? "KeyOpen"
                  : "KeyPlay"
                : point.x > 0.98
                  ? "KeyNext"
                  : point.x < 0.78
                    ? "KeyPrev"
                    : "KeyPlay";
            }
          }
          return o.userData.hit;
        }
        o = o.parent;
      }
      for (let [id, g] of Object.entries(groups))
        if (object.parent === g) return id;
    }
    return null;
  }
  quality("Balanced");
  opening(false);
  camera.position.copy(desired);
  target.copy(look);
  await renderer.compileAsync(scene, camera);
  progress(1);
  return {
    renderer,
    scene,
    groups,
    screen,
    frame,
    art,
    covers,
    herb,
    draw,
    opening,
    resize,
    quality,
    measure,
    pick,
    view,
    turn,
    center,
    get stats() {
      return {
        fps: Math.round(1000 / avg),
        scale,
        yawDegrees: Math.round((displayYaw * 180) / Math.PI),
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        ...renderer.info.memory,
      };
    },
  };
}
