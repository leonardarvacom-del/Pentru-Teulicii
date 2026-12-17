import * as T from "three";
import { keepsakeStock } from "../rendering/engraving.js";
import { wrapPage } from "./page-layout.js";
export function paper(app, config, library, photos, onLand) {
  const root = new T.Group();
  app.scene.add(root);
  root.visible = false;
  let volume = 0,
    phase = 0,
    turn = null,
    mode = "",
    page = 0,
    pages = [];
  const cream = new T.MeshStandardMaterial({
      color: 0xe9d5af,
      roughness: 0.85,
    }),
    binding = new T.MeshStandardMaterial({ color: 0x744956, roughness: 0.8 });
  const left = new T.Group(),
    right = new T.Group();
  root.add(left, right);
  const flap = new T.Group();
  app.groups.Letter.add(flap);
  flap.position.set(-2.46, 0.101, 1.02);
  const triangle = new T.BufferGeometry();
  triangle.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.6, 0, 0, 0.62, 0, 0.14, 0.01, 0.004, 0.47],
      3,
    ),
  );
  triangle.computeVertexNormals();
  const flapMat = new T.MeshStandardMaterial({
    color: 0xe9cba4,
    side: T.DoubleSide,
    roughness: 0.82,
  });
  flap.add(new T.Mesh(triangle, flapMat));
  const seal = app.groups.Letter.children.find((o) =>
    o.name.startsWith("Letter_wine"),
  );
  if (seal) {
    flap.add(seal);
    seal.position.sub(flap.position);
  }
  let letterDelay = 0,
    letterView = false;
  const leaves = [];
  for (let [side, g] of [
    [-1, left],
    [1, right],
  ]) {
    for (let [w, h, d, z, mat] of [
      [1.05, 1.42, 0.055, 0, binding],
      [1.015, 1.38, 0.06, 0.05, cream],
    ]) {
      const layer = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      layer.position.set((side * w) / 2, 0, z);
      g.add(layer);
    }
    const geom = new T.PlaneGeometry(1.0, 1.36, 20, 1),
      pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, 0.065 * Math.exp(-((pos.getX(i) + side * 0.5) ** 2) / 0.018));
    geom.computeVertexNormals();
    let mat = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      toneMapped: false,
    });
    const sheet = new T.Mesh(geom, mat);
    sheet.position.set(side * 0.505, 0, 0.088);
    g.add(sheet);
    leaves.push(mat);
  }
  function surface(side, spread = page) {
    let canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 864;
    let c = canvas.getContext("2d");
    c.fillStyle = "#efe0c6";
    c.fillRect(0, 0, 640, 864);
    c.strokeStyle = "#bba380";
    c.strokeRect(29, 31, 582, 802);
    c.textAlign = "center";
    c.fillStyle = "#7d6757";
    c.font = "19px Georgia";
    c.fillText(
      mode === "Letter" ? "C O R E S P O N D E N Ț Ă" : "F L O R I L E G I U M",
      320,
      100,
    );
    if (side === 0) {
      const illustration = photos.pictures.length
        ? photos.pictures[(volume * 2 + spread) % photos.pictures.length].map
            .image
        : app.herb.image;
      const scale = Math.min(
        486 / illustration.width,
        410 / illustration.height,
      );
      const w = illustration.width * scale,
        h = illustration.height * scale;
      const x = 320 - w / 2,
        y = 377 - h / 2;
      // A warm cotton mat and a narrow champagne-metal moulding around the full print.
      c.save();
      const metal = c.createLinearGradient(x, y, x + w, y + h);
      metal.addColorStop(0, "#cab48b");
      metal.addColorStop(0.35, "#897754");
      metal.addColorStop(0.64, "#d5c29b");
      metal.addColorStop(1, "#857253");
      c.shadowColor = "#44332152";
      c.shadowBlur = 7;
      c.shadowOffsetY = 3;
      c.fillStyle = metal;
      c.fillRect(x - 14, y - 14, w + 28, h + 28);
      c.shadowColor = "transparent";
      c.fillStyle = "#f9f1df";
      c.fillRect(x - 11, y - 11, w + 22, h + 22);
      c.strokeStyle = "#b5a180";
      c.lineWidth = 1.5;
      c.strokeRect(x - 1, y - 1, w + 2, h + 2);
      c.drawImage(illustration, x, y, w, h);
      c.restore();
      c.font = "italic 53px Georgia";
      c.fillStyle = "#57483c";
      c.fillText(config.nume, 320, 663);
      c.font = "23px Georgia";
      c.fillText(library.titles[volume], 320, 723, 525);
    } else {
      const layout = wrapPage(pages[spread]) || { size: 22, lines: [] };
      c.fillStyle = "#51453e";
      c.font = "italic " + layout.size + "px Georgia";
      c.textAlign = "left";
      layout.lines.forEach((text, i) =>
        c.fillText(text, 73, 176 + i * layout.size * 1.28),
      );
      c.textAlign = "center";
      c.font = "18px Georgia";
      c.fillText("—  " + (spread + 1) + "  —", 320, 790);
    }
    let t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  // Both faces follow the same bent sheet. Its verso has mirrored UVs so it
  // reads normally when the outer edge lands on the opposite stack.
  const columns = 36,
    rows = 8;
  const frontGeo = new T.PlaneGeometry(1, 1.36, columns, rows);
  const backGeo = frontGeo.clone();
  const positions = frontGeo.attributes.position;
  positions.setUsage(T.DynamicDrawUsage);
  backGeo.setAttribute("position", positions);
  const shades = new T.BufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  shades.setUsage(T.DynamicDrawUsage);
  frontGeo.setAttribute("color", shades);
  backGeo.setAttribute("color", shades);
  const uv = backGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const flipping = new T.Group();
  const faceMaterials = [T.FrontSide, T.BackSide].map((side, i) => {
    const mat = new T.MeshBasicMaterial({
      side,
      vertexColors: true,
      toneMapped: false,
    });
    const mesh = new T.Mesh(i ? backGeo : frontGeo, mat);
    mesh.frustumCulled = false;
    flipping.add(mesh);
    return mat;
  });
  root.add(flipping);
  flipping.visible = false;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function bend(t) {
    // Integrate unit tangents from the sewn edge to keep the paper's width
    // constant as the free corner leads the rest of the sheet.
    const lift = Math.sin(Math.PI * t) * (reducedMotion.matches ? 0.25 : 1);
    const base = 0.065 + t * (Math.PI - 0.045 - 0.065);
    for (let row = 0; row <= rows; row++) {
      const v = 1 - row / rows;
      let x = 0.005 * Math.cos(base),
        z = 0.094;
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        const angle = base + lift * ((u - 0.45) * 1.12 + (v - 0.5) * u * 0.39);
        if (col) {
          x += Math.cos(angle) / columns;
          z += Math.sin(angle) / columns;
        }
        const curl = lift * u * u;
        const n = row * (columns + 1) + col;
        positions.setXYZ(
          n,
          x,
          (v - 0.5) * 1.36 + curl * (0.012 + 0.026 * v),
          z + 0.065 * Math.exp((-u * u) / 0.018) + 0.009 * curl,
        );
        const shade =
          1 - lift * (0.07 + 0.2 * Math.sin(angle) ** 2 + 0.09 * (1 - u));
        shades.setXYZ(n, shade, shade, shade);
      }
    }
    positions.needsUpdate = shades.needsUpdate = true;
  }
  function liftPage() {
    const old = leaves.map((m) => m.map);
    const next = [surface(0, turn.to), surface(1, turn.to)];
    const forward = turn.direction > 0;
    turn.old = old;
    turn.next = next;
    leaves[forward ? 1 : 0].map = next[forward ? 1 : 0];
    faceMaterials[0].map = forward ? old[1] : next[1];
    faceMaterials[1].map = forward ? next[0] : old[0];
    for (const mat of faceMaterials) mat.needsUpdate = true;
    flipping.visible = true;
  }
  function land() {
    if (!turn) return;
    if (turn.next) {
      leaves.forEach((m, i) => {
        m.map = turn.next[i];
      });
      faceMaterials.forEach((m) => {
        m.map = null;
      });
      turn.old.forEach((texture) => texture.dispose());
      page = turn.to;
    }
    flipping.visible = false;
    turn = null;
  }
  const letterGeom = new T.PlaneGeometry(2.42, 1.42, 18, 8),
    coords = letterGeom.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    let x = coords.getX(i),
      y = coords.getY(i);
    coords.setZ(i, 0.065 - 0.045 * Math.abs(x) + 0.024 * Math.sin(y * 8));
  }
  letterGeom.computeVertexNormals();
  const letter = new T.Mesh(
    letterGeom,
    new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
  );
  root.add(letter);
  function letterFace() {
    let c = document.createElement("canvas");
    c.width = 1024;
    c.height = 600;
    const p = c.getContext("2d");
    const wash = p.createLinearGradient(0, 0, 0, 600);
    wash.addColorStop(0, "#eddbbd");
    wash.addColorStop(0.48, "#f8ead2");
    wash.addColorStop(0.5, "#e4d1b3");
    wash.addColorStop(0.515, "#f3e4cb");
    wash.addColorStop(1, "#eedabc");
    p.fillStyle = wash;
    p.fillRect(0, 0, 1024, 600);
    p.strokeStyle = "#bba483";
    p.strokeRect(21, 21, 982, 558);
    p.fillStyle = "#775540";
    p.font = "21px Georgia";
    p.fillText("C O R E S P O N D E N Ț Ă", 64, 79);
    p.textAlign = "right";
    p.font = "italic 29px Georgia";
    p.fillText("Florilegium", 956, 79);
    p.textAlign = "left";
    p.fillStyle = "#4d3b35";
    p.font = "italic 39px Georgia";
    let y = 152;
    for (const para of pages[page].split("\n")) {
      let line = "";
      for (const word of para.split(" ")) {
        if (p.measureText(line + " " + word).width > 885 && line) {
          p.fillText(line, 64, y);
          line = "";
          y += 51;
        }
        line += (line ? " " : "") + word;
      }
      p.fillText(line, 64, y);
      y += para ? 51 : 20;
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  function paint() {
    left.visible = right.visible = mode !== "Letter";
    letter.visible = mode === "Letter";
    if (letter.visible) {
      letter.material.map?.dispose();
      letter.material.map = letterFace();
      letter.material.needsUpdate = true;
      return;
    }
    leaves.forEach((m, i) => {
      m.map?.dispose();
      m.map = surface(i);
      m.needsUpdate = true;
    });
  }
  function open(k, i = 0) {
    land();
    mode = k;
    if (k === "Book") {
      volume = library.books[i] ? i : 0;
      pages = library.books[volume];
    } else {
      pages = [];
      let chunk = "";
      for (const word of (config.scrisoare || config.dedicatie).split(
        /(?<=\s)/,
      )) {
        if (chunk.length + word.length > 220 && chunk) {
          pages.push(chunk.trim());
          chunk = "";
        }
        chunk += word;
      }
      pages.push(chunk.trim());
    }
    page = 0;
    phase = 0;
    letterDelay = k === "Letter" ? 0.98 : 0;
    letterView = k === "Letter";
    root.visible = !letterView;
    paint();
  }
  function tick(dt) {
    if (letterDelay > 0) {
      letterDelay = Math.max(0, letterDelay - dt);
      flap.rotation.x = -1.98 * (1 - letterDelay / 0.98);
      if (!letterDelay) {
        root.visible = true;
        app.view("Paper");
      }
      return;
    }
    if (!root.visible) return;
    phase = Math.min(1, phase + dt * 1.35);
    const eased = 1 - (1 - phase) ** 3;
    root.position.set(0, 1.43 + 0.16 * eased, 0.88);
    root.rotation.x = -0.24;
    root.scale.setScalar((0.35 + 0.65 * eased) * 1.17);
    left.rotation.y = (1 - eased) * 2.65 + 0.045;
    right.rotation.y = -0.065;
    if (turn && phase === 1) {
      if (!turn.next) liftPage();
      turn.elapsed += Math.min(dt, 0.06);
      const t = Math.min(1, turn.elapsed / 0.88);
      const easedTurn = t * t * (3 - 2 * t);
      bend(turn.direction > 0 ? easedTurn : 1 - easedTurn);
      if (t === 1) {
        land();
        onLand();
      }
    }
  }
  return {
    open,
    tick,
    close() {
      land();
      root.visible = false;
      letterView = false;
      letterDelay = 0;
      flap.rotation.x = 0;
    },
    flip(d) {
      if (turn || pages.length < 2) return;
      const to = (page + d + pages.length) % pages.length;
      if (mode === "Letter") {
        page = to;
        paint();
        return;
      }
      turn = { direction: Math.sign(d), to, elapsed: 0 };
    },
    get turning() {
      return !!turn;
    },
    get title() {
      return library.titles[volume];
    },
    get page() {
      return page;
    },
    get text() {
      return pages[page];
    },
    write(text) {
      library.save(volume, page, text);
      paint();
    },
    get count() {
      return pages.length;
    },
  };
}



/** One shared folded mesh fills the jar. Only the note being drawn is deformed. */
export function keepsakeJar(app, reasons, onChange) {
  const { Jar: body, JarLid: lid } = app.groups;
  const anchor = new T.Vector3(-2.04, 0.008, 0.5);
  body.position.copy(anchor);
  const closedHeight = 0.751;
  const glassMesh = body.children.find((m) => m.material.name === "glass");
  glassMesh.material = new T.MeshPhysicalMaterial({
    color: 0xb8dbd1,
    metalness: 0.16,
    roughness: 0.13,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.85,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: T.FrontSide,
  });
  glassMesh.castShadow = false;
  for (const mesh of lid.children) {
    mesh.material = mesh.material.clone();
    mesh.material.envMapIntensity = 0.65;
    if (mesh.material.name === "wine") {
      mesh.material.side = T.DoubleSide;
      mesh.material.roughness = 0.66;
    }
  }
  // Wrap the engraved badge around the front of the fluted shoulder.
  const labelGeo = new T.CylinderGeometry(
    0.351,
    0.351,
    0.165,
    28,
    1,
    true,
    -0.88,
    1.76,
  );
  const label = new T.Mesh(
    labelGeo,
    new T.MeshStandardMaterial({
      map: keepsakeStock(true),
      roughness: 0.72,
      envMapIntensity: 0.3,
    }),
  );
  label.position.y = 0.375;
  body.add(label);
  const stock = keepsakeStock();
  const palette = [0xffe6d3, 0xfcd5cf, 0xffefd7, 0xf3dbde];
  const material = new T.MeshStandardMaterial({
    map: stock,
    side: T.DoubleSide,
    roughness: 0.93,
    envMapIntensity: 0.26,
  });
  const geom = new T.PlaneGeometry(1, 1, 6, 3);
  function fold(g, k) {
    const pos = g.attributes.position;
    // The concertina opens around two creases. Panel lengths stay constant.
    let y = 0,
      z = 0;
    for (let row = 0; row < 4; row++) {
      if (row) {
        const angle = (row === 2 ? 2.88 : row === 3 ? -0.38 : 0.14) * (1 - k);
        y -= 0.103 * Math.cos(angle);
        z += 0.103 * Math.sin(angle);
      }
      for (let col = 0; col < 7; col++) {
        const u = col / 6;
        pos.setXYZ(
          row * 7 + col,
          (u - 0.5) * 0.167,
          y + 0.052,
          z + 0.006 * Math.sin(Math.PI * u) + 0.003 * u * row,
        );
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  }
  fold(geom, 0);
  const stack = new T.InstancedMesh(geom, material, 20);
  stack.castShadow = stack.receiveShadow = true;
  body.add(stack);
  const rest = [];
  for (let i = 0; i < 20; i++) {
    const row = Math.floor(i / 4),
      angle = (i * Math.PI) / 2 + row * 0.63;
    const pose = new T.Object3D();
    pose.position.set(
      0.163 * Math.cos(angle),
      0.139 + row * 0.094,
      0.163 * Math.sin(angle),
    );
    pose.rotation.set(
      0.36 * Math.sin(i * 3),
      -angle + 0.43,
      0.29 * Math.cos(i * 2),
    );
    pose.updateMatrix();
    stack.setMatrixAt(i, pose.matrix);
    stack.setColorAt(i, new T.Color(palette[i % palette.length]));
    rest.push(pose);
  }
  stack.computeBoundingSphere();
  const loose = new T.Mesh(geom.clone(), material.clone());
  loose.frustumCulled = false;
  loose.visible = false;
  body.add(loose);
  const card = document.querySelector("#reasonNote");
  const count = document.querySelector("#reasonNumber"),
    text = document.querySelector("#reasonText");
  const ease = (v) => T.MathUtils.smoothstep(v, 0, 1);
  let seen = 0,
    time = 0,
    busy = false,
    lidOpen = false,
    delay = 0;
  function placeLid(t) {
    const side = ease((t - 0.18) / 0.82);
    lid.position.copy(anchor);
    lid.position.x -= 0.63 * side;
    lid.position.y +=
      closedHeight * (1 - side) + 0.038 * side + 0.31 * Math.sin(t * Math.PI);
    lid.position.z += 0.13 * side;
    lid.rotation.set(
      -0.19 * Math.sin(Math.PI * t),
      -0.58 * t,
      0.18 * Math.sin(Math.PI * t),
    );
  }
  function showCard() {
    count.textContent = "Motivul " + seen + " din 20";
    text.textContent = reasons[seen - 1];
    card.hidden = false;
  }
  function draw() {
    if (busy || seen === 20) return;
    card.hidden = true;
    time = 0;
    busy = true;
    delay = lidOpen ? 0.06 : 0.86;
    const index = 19 - seen;
    loose.material.color.setHex(palette[index % palette.length]);
    loose.position.copy(rest[index].position);
    loose.quaternion.copy(rest[index].quaternion);
    loose.scale.setScalar(1);
    loose.visible = true;
    fold(loose.geometry, 0);
    stack.count = index;
  }
  function close() {
    busy = false;
    lidOpen = false;
    card.hidden = true;
    loose.visible = false;
    stack.count = 20 - seen;
    placeLid(0);
    app.renderer.shadowMap.needsUpdate = true;
  }
  function tick(dt) {
    if (!busy) return;
    time += Math.min(0.075, dt);
    if (!lidOpen) placeLid(Math.min(1, time / 0.82));
    app.renderer.shadowMap.needsUpdate = true;
    const t = Math.max(0, time - delay);
    if (!t) return;
    const lift = ease(t / 0.62),
      drift = ease((t - 0.49) / 0.66),
      reveal = ease((t - 0.6) / 0.5);
    const origin = rest[19 - seen];
    loose.position.set(
      origin.position.x * (1 - lift) + 0.39 * drift,
      T.MathUtils.lerp(origin.position.y, 1.07, lift) +
        0.08 * Math.sin(drift * Math.PI),
      origin.position.z * (1 - lift) + 0.23 * drift,
    );
    loose.rotation.set(
      origin.rotation.x * (1 - lift) - 0.12 * drift,
      origin.rotation.y * (1 - lift) + 0.19 * drift,
      origin.rotation.z * (1 - lift) - 0.08 * drift,
    );
    loose.scale.setScalar(1 + 0.82 * drift);
    fold(loose.geometry, reveal);
    if (t >= 1.15) {
      seen++;
      busy = false;
      lidOpen = true;
      loose.visible = false;
      showCard();
      onChange();
    }
  }
  close();
  return {
    draw,
    close,
    tick,
    open() {
      if (seen === 20) showCard();
      else draw();
    },
    restart() {
      close();
      seen = 0;
      stack.count = 20;
    },
    get busy() {
      return busy;
    },
    get complete() {
      return seen === 20;
    },
  };
}
