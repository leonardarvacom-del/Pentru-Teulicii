import * as T from "three";
export const prints = new Map();
export async function preloadPrints(onProgress) {
  const ids = [
    "carte0",
    "carte1",
    "carte2",
    "film0",
    "film1",
    "film2",
    "herbier",
    "nuc",
    "tapet",
    "dos0",
    "dos1",
    "dos2",
    "dos3",
    "dos4",
  ];
  let count = 0;
  await Promise.all(
    ids.map(async (id) => {
      let tex = await new T.TextureLoader().loadAsync(
        "./assets/textures/" + id + ".webp",
      );
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      prints.set(id, tex);
      onProgress(++count / ids.length);
    }),
  );
}
function random(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
}
function path(c, pts, fill) {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function label(c, txt, x, y, size, color, face = "Georgia", align = "center") {
  c.fillStyle = color;
  c.font = size + "px " + face;
  c.textAlign = align;
  c.fillText(txt, x, y);
}
function texture(id, w, h, paint) {
  if (prints.has(id)) return prints.get(id);
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d");
  paint(c, w, h);
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  prints.set(id, t);
  return t;
}
export function landscape(id, variant = 0, screen = false) {
  const themes = [
    [
      "#213c49",
      "#a38984",
      "#efc49a",
      "#ad8981",
      "#857c80",
      "#506669",
      "#304f54",
      "#233e42",
    ],
    [
      "#596976",
      "#c09789",
      "#eab787",
      "#be886e",
      "#a87162",
      "#7c6566",
      "#515560",
      "#343e48",
    ],
    [
      "#394756",
      "#827885",
      "#d6ae9b",
      "#ac8990",
      "#797a88",
      "#596c77",
      "#3f5961",
      "#263f44",
    ],
  ];
  return texture(id, 1024, 512, (c, w, h) => {
    const p = themes[variant % 3],
      rand = random(84 + variant * 9);
    const grad = c.createLinearGradient(0, 0, 0, 430);
    grad.addColorStop(0, p[0]);
    grad.addColorStop(0.71, p[1]);
    grad.addColorStop(1, p[2]);
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 165; i++) {
      let x = rand() * w,
        y = rand() * 230;
      c.fillStyle = "rgba(255,230,182," + (0.18 + rand() * 0.65) + ")";
      c.fillRect(x, y, 1 + rand() * 2, 1.4);
    }
    c.fillStyle = "#ffe2a6";
    c.beginPath();
    c.arc(760, 116, 41, 0, 2 * Math.PI);
    c.fill();
    for (let i = 0; i < 34; i++) {
      let x = rand() * w,
        y = 160 + rand() * 126;
      c.fillStyle = "rgba(250,204,165,.16)";
      c.beginPath();
      c.ellipse(x, y, 18 + rand() * 79, 1 + rand() * 3, 0, 0, 7);
      c.fill();
    }
    for (let j = 0; j < 4; j++) {
      let row = [];
      for (let x = -8; x < w + 10; x += 5) {
        const y =
          188 +
          j * 46 +
          Math.sin(x * 0.007 + j * 2.7 + variant) * 48 +
          Math.sin(x * 0.013 - j) * 24 +
          Math.sin(x * 0.046 + j) * 4 +
          (rand() - 0.5) * 5;
        row.push([x, y]);
      }
      path(c, [...row, [w, h], [0, h]], p[3 + j]);
      c.strokeStyle = "rgba(251,218,184,.23)";
      c.lineWidth = 1;
      for (let i = 0; i < row.length; i += 2) {
        const [x, y] = row[i];
        c.beginPath();
        c.moveTo(x, y + 1);
        c.lineTo(x - 3 - rand() * 12, y + 4 + rand() * 18);
        c.stroke();
      }
    }
    const lake = c.createLinearGradient(0, 350, 0, 512);
    lake.addColorStop(0, p[1]);
    lake.addColorStop(1, p[6]);
    c.fillStyle = lake;
    c.fillRect(0, 370, w, 142);
    for (let i = 0; i < 900; i++) {
      c.fillStyle =
        rand() > 0.5 ? "rgba(246,209,162,.35)" : "rgba(34,66,74,.24)";
      c.fillRect(rand() * w, 371 + rand() * 141, 2 + rand() * 29, 1);
    }
    for (let side of [-1, 1])
      for (let i = 0; i < 42; i++) {
        let x = side < 0 ? rand() * 230 : 820 + rand() * 204;
        let y = 388 + (side < 0 ? 230 - x : x - 820) * 0.25 + rand() * 30;
        let sz = 10 + rand() * 58;
        for (let k = 0; k < 4; k++)
          path(
            c,
            [
              [x, y - sz + sz * 0.16 * k],
              [x - sz * (0.09 + 0.025 * k), y - sz * (0.58 - 0.18 * k)],
              [x + sz * (0.09 + 0.025 * k), y - sz * (0.58 - 0.18 * k)],
            ],
            p[7],
          );
      }
    if (screen) {
      let shade = c.createLinearGradient(0, 0, 620, 0);
      shade.addColorStop(0, "rgba(14,32,36,.75)");
      shade.addColorStop(1, "rgba(14,32,36,0)");
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h);
      label(
        c,
        "C I N E M A T E C A     ✦     0 " + (variant + 1),
        65,
        130,
        21,
        "#efddba",
        "Georgia",
        "left",
      );
      c.font = "italic 100px Georgia";
      c.fillStyle = "#fff0d6";
      c.textAlign = "left";
      c.fillText(["Nocturnă", "Amurg", "Reverie"][variant % 3], 57, 263);
      c.fillStyle = "#e2c99e";
      c.fillRect(65, 298, 114, 2);
      label(
        c,
        "E D I Ț I E     D E     C O L E C Ț I E",
        65,
        349,
        17,
        "#f1dfbd",
        "Georgia",
        "left",
      );
    }
    grain(c, w, h, rand, 24000);
  });
}
function grain(c, w, h, rand, n) {
  for (let i = 0; i < n; i++) {
    c.fillStyle =
      rand() > 0.48 ? "rgba(245,219,179,.072)" : "rgba(40,24,17,.066)";
    c.fillRect(rand() * w, rand() * h, 1.7, 1.3);
  }
}
function sprig(c, x, y, len, angle, color) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = len * 0.014;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-len * 0.08, -len * 0.55, len * 0.08, -len);
  c.stroke();
  for (let i = 1; i <= 5; i++) {
    let yy = (-len * i) / 6;
    for (let s of [-1, 1]) {
      c.save();
      c.translate(0, yy);
      c.rotate(s * 0.9);
      c.beginPath();
      c.ellipse(0, -len * 0.095, len * 0.043, len * 0.11, 0, 0, 7);
      c.fill();
      c.restore();
    }
  }
  c.restore();
}
export function botanical() {
  return texture("herbier", 480, 640, (c, w, h) => {
    c.fillStyle = "#f1dabb";
    c.fillRect(0, 0, w, h);
    for (let inset of [18, 25]) {
      c.strokeStyle = "#ad8865";
      c.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    }
    label(c, "P L A N Ș A    •    I V", w / 2, 80, 17, "#6a6051");
    label(c, "Rosa gallica", w / 2, 138, 52, "#534941");
    for (let [x, y, L, a] of [
      [225, 491, 230, -0.43],
      [228, 492, 299, 0.11],
      [236, 489, 193, 0.63],
    ]) {
      sprig(c, x, y, L, a, "#778467");
      let xx = x + Math.sin(a) * L,
        yy = y - Math.cos(a) * L;
      for (let i = 0; i < 30; i++) {
        let an = i * 2.4,
          r = 29 * Math.sqrt(1 - i / 30);
        c.fillStyle = ["#a34f59", "#c16c73", "#da9290"][i % 3];
        c.beginPath();
        c.ellipse(
          xx + r * Math.cos(an),
          yy + r * Math.sin(an),
          14 - i * 0.22,
          10 - i * 0.14,
          an,
          0,
          7,
        );
        c.fill();
      }
    }
    label(c, "H E R B A R I U M", w / 2, 556, 21, "#594e41");
    label(c, "Étude de fleurs  ·  Rosaceae", w / 2, 592, 17, "#786954");
    grain(c, w, h, random(55), 21000);
  });
}
export function wood() {
  return texture("nuc", 1024, 512, (c, w, h) => {
    let r = random(71);
    c.fillStyle = "#b68768";
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 1800; j++) {
      let y = r() * h,
        f = 0.007 + r() * 0.02,
        phase = r() * 5;
      c.strokeStyle =
        r() > 0.4 ? "rgba(80,42,26,.095)" : "rgba(252,213,166,.14)";
      c.lineWidth = 0.25 + r() * 1.1;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) {
        let yy =
          y +
          Math.sin(x * 0.008 + phase) * 1.8 +
          Math.sin(x * f + phase) * 1.5 +
          5 * Math.sin(y * 0.038) * Math.exp(-((x - 650) ** 2) / 22000);
        x ? c.lineTo(x, yy) : c.moveTo(x, yy);
      }
      c.stroke();
    }
    grain(c, w, h, r, 19000);
  });
}
export function wallpaper() {
  return texture("tapet", 256, 256, (c, w, h) => {
    c.fillStyle = "#dfc5ac";
    c.fillRect(0, 0, w, h);
    for (let x of [0, 128, 256]) {
      c.fillStyle = "rgba(176,143,118,.2)";
      c.fillRect(x, 0, 1, h);
    }
    for (let [x, y] of [
      [64, 57],
      [194, 187],
    ]) {
      sprig(c, x, y, 25, -0.2, "#9b9d7e");
      c.fillStyle = "#b88779";
      c.beginPath();
      c.arc(x - 4, y - 24, 3, 0, 7);
      c.fill();
    }
    grain(c, w, h, random(51), 7000);
  });
}
export function spine(i) {
  return texture("dos" + i, 256, 1024, (c, w, h) => {
    c.fillStyle = ["#773f49", "#84788e", "#718980", "#ad6a54", "#cfb88f"][i];
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ead4aa";
    c.textAlign = "center";
    c.font = "46px Georgia";
    c.fillText(["I", "II", "III", "IV", "V"][i], 128, 142);
    c.translate(128, 530);
    c.rotate(-Math.PI / 2);
    label(
      c,
      ["Herbier", "Poèmes", "Florilegium", "Les fleurs", "Souvenirs"][i],
      0,
      18,
      85,
      "#f4dfb9",
    );
  });
}
