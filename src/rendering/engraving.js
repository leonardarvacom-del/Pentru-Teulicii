import * as T from "three";
/** A single ink atlas feeds all the silk-screened markings on the player. */
export function engrave(groups) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const p = c.getContext("2d");
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const verts = [],
    uv = [],
    idx = [];
  let cell = 0;
  function mark(text, x, y, z, w, d) {
    const col = cell % 4,
      row = Math.floor(cell / 4);
    cell++;
    p.textAlign = "center";
    p.textBaseline = "middle";
    p.fillStyle = "#484046";
    p.font = "bold 48px Arial";
    p.fillText(text, col * 256 + 128, row * 128 + 64, 240);
    const k = verts.length / 3;
    verts.push(
      x - w / 2,
      y,
      z - d / 2,
      x + w / 2,
      y,
      z - d / 2,
      x + w / 2,
      y,
      z + d / 2,
      x - w / 2,
      y,
      z + d / 2,
    );
    uv.push(
      col / 4,
      1 - row / 4,
      (col + 1) / 4,
      1 - row / 4,
      (col + 1) / 4,
      1 - (row + 1) / 4,
      col / 4,
      1 - (row + 1) / 4,
    );
    idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  for (let [i, s] of [
    "◀",
    "Ⅱ",
    "▶",
    "−",
    "●",
    "＋",
    "Ⅰ◀",
    "■",
    "▶Ⅰ",
  ].entries())
    mark(
      s,
      [0.65, 0.89, 1.13][i % 3],
      0.432,
      [-0.43, -0.21, 0.01][Math.floor(i / 3)],
      0.138,
      0.102,
    );
  mark("PLAY", 0.69, 0.44, 0.3, 0.23, 0.09);
  mark("OPEN", 1.06, 0.44, 0.3, 0.23, 0.09);
  mark("PORTABLE  •  DVD VIDEO", 0.84, 0.388, 0.49, 0.79, 0.084);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const ink = new T.Mesh(g, mat);
  ink.userData.hit = "Player";
  groups.Player.add(ink);
  tex.needsUpdate = true;
  return ink;
}

/** Ink and letterpress stock used by the label and the folded keepsake notes. */
export function keepsakeStock(label = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = label ? 256 : 384;
  const p = c.getContext("2d");
  p.fillStyle = label ? "#28453c" : "#fcf2df";
  p.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 3200; i++) {
    p.fillStyle = i % 2 ? "#fff6e913" : "#432a2b10";
    p.fillRect((i * 193) % 511, (i * 733) % c.height, 1 + (i % 3), 1);
  }
  p.strokeStyle = label ? "#d3b485" : "#cab399";
  p.lineWidth = label ? 4 : 2;
  p.strokeRect(12, 12, c.width - 24, c.height - 24);
  if (label) {
    p.fillStyle = "#f4ddba";
    p.textAlign = "center";
    p.font = "italic 85px Georgia";
    p.fillText("20 motive", 256, 147);
    p.font = "23px Georgia";
    p.fillText("P E N T R U   T I N E", 256, 205);
  } else {
    p.strokeStyle = "#b5997b66";
    for (let y = 106; y < 345; y += 46) {
      p.beginPath();
      p.moveTo(44, y);
      p.lineTo(464, y);
      p.stroke();
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function editionCard(title) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 500;
  const p = c.getContext("2d"),
    glow = p.createRadialGradient(512, 250, 10, 512, 250, 570);
  glow.addColorStop(0, "#202222");
  glow.addColorStop(1, "#090d0d");
  p.fillStyle = glow;
  p.fillRect(0, 0, 1024, 500);
  p.strokeStyle = "#7c6a4e";
  p.lineWidth = 1.5;
  p.strokeRect(24, 22, 976, 456);
  p.textAlign = "center";
  p.fillStyle = "#c6a97d";
  p.font = "23px Georgia";
  p.fillText("E D I Ț I E   S P E C I A L Ă", 512, 182);
  p.font = "italic 88px Georgia";
  p.fillStyle = "#f1dfbf";
  p.fillText(title, 512, 295, 905);
  p.fillStyle = "#ad946e";
  p.fillRect(422, 349, 77, 1.5);
  p.fillRect(525, 349, 77, 1.5);
  p.save();
  p.translate(512, 350);
  p.rotate(Math.PI / 4);
  p.fillRect(-3, -3, 6, 6);
  p.restore();
  p.font = "27px Georgia";
  p.fillStyle = "#c1b09b";
  p.fillText("Atinge discul pentru a începe", 512, 412);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
