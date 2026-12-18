import { library, bookDialogs } from "./interactions/library.js";
import { photographs } from "./interactions/photographs.js";
import { studio } from "./engine/studio.js";
import { soundtrack } from "./audio/player.js";
import { projector } from "./interactions/discs.js";
import { paper, keepsakeJar } from "./interactions/paper.js";
const $ = (s) => document.querySelector(s),
  portrait = matchMedia("(orientation:portrait)");
let app,
  audio,
  dvd,
  book,
  config,
  section = "Intro",
  elapsed = 0,
  transition = 0,
  auto = 0,
  last = 0,
  handle = 0,
  ready = false,
  loading = false,
  wasMusic = false;
let noticeTimer,
  flowerTime = 0,
  shelf,
  editors,
  jar,
  gallery;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function buttons(items) {
  const el = $("#actions");
  el.replaceChildren();
  for (const [txt, fn, primary] of items) {
    const b = document.createElement("button");
    b.textContent = txt;
    if (txt === "‹" || txt === "›")
      b.setAttribute(
        "aria-label",
        txt === "‹" ? "Capitolul anterior" : "Capitolul următor",
      );
    b.onclick = fn;
    if (primary) b.className = "primary";
    el.append(b);
  }
}
function heading(ch, title, hint) {
  $("#chapter").textContent = ch;
  $("#title").textContent = title;
  $("#hint").textContent = hint;
}
function controls() {
  let back = ["↶  Înapoi", home];
  if (section === "Intro") {
    heading("PRELUDIU FLORAL", "Pentru " + config.nume, config.dedicatie);
    buttons([
      ["Sari peste", home],
      ["Deschide cadoul  →", reveal, true],
    ]);
    return;
  }
  if (section === "Room") {
    heading(
      "COLECȚIA PRIVATĂ",
      "Atelierul tău",
      "Glisează pentru a privi în jur. Atinge un obiect ca să-l explorezi.",
    );
    buttons([
      ["Recentrează", () => app.center()],
      ["Explorează  ✧", catalog],
    ]);
    return;
  }
  if (section === "Player") {
    let s = dvd.status;
    heading(
      "CINEMATECA  /  DVD",
      s.title,
      s.busy
        ? "Discul este în mișcare…"
        : s.closed
          ? "Capacul este închis."
          : s.inserted
            ? "Disc în player"
            : "Atinge discul de pe birou pentru a porni.",
    );
    let items = [back];
    if (!s.busy) {
      items.push([s.closed ? "Deschide" : "Închide", dvd.close]);
      if (!s.closed && s.count) {
        if (s.inserted)
          items.push(
            ["‹", () => dvd.next(-1)],
            [s.playing ? "Pauză" : "Redă", dvd.toggle, true],
            ["›", () => dvd.next(1)],
            ["Eject", dvd.eject],
          );
        else items.push(["Introdu discul", dvd.insert, true]);
      }
    }
    buttons(items);
    return;
  }
  if (section === "Book" || section === "Letter") {
    heading(
      section === "Book" ? "BIBLIOTECA" : "CORESPONDENȚĂ",
      section === "Book" ? book.title : "Scrisoarea",
      "Pagina " + (book.page + 1) + " din " + book.count,
    );
    const items = [back];
    if (book.count > 1)
      items.push(["‹", () => flip(-1)], ["Pagina următoare  ›", () => flip(1)]);
    if (section === "Book" && book.text)
      items.push(["Citește", () => dialog(book.title, "Pagina " + (book.page+1), book.text, []), true]);
    if (section === "Book" && !shelf.shared)
      items.push(["Scrie", editors.edit, true]);
    buttons(items);
    if (book.turning)
      for (const b of $("#actions").querySelectorAll(
        "button:not(:first-child)",
      ))
        b.disabled = true;
    return;
  }
  if (section === "Jar") {
    heading("BORCANUL CU BILEȚELE", "20 de motive", "");
    const items = [back];
    if (!jar.busy)
      items.push([
        jar.complete ? "Vezi din nou" : "Următorul bilet",
        drawReason,
        true,
      ]);
    buttons(items);
    return;
  }
  if (section === "Flowers") {
    heading("IERBAR", "Rosa gallica", "Un buchet pentru " + config.nume + ".");
    buttons([back, ["Înflorește  ✿", flowers, true]]);
    return;
  }
  if (section === "Frame") {
    heading("GALERIA", gallery.title, "");
    const actions = [
      back,
      [
        "Altă planșă  ›",
        () => {
          gallery.next(1);
          controls();
        },
      ],
    ];
    if (gallery.isVideo)
      actions.push([
        gallery.playing ? "Pauză" : "Redă",
        async () => {
          try {
            await gallery.toggleVideo();
          } catch {
            message("Filmul nu s-a putut reda.");
          }
          controls();
        },
      ]);
    buttons(actions);
    return;
  }
  heading("LA CEAI", "Un gând ascuns", config.mesajAscuns);
  buttons([back]);
}
function flip(d) {
  if (book.turning) return;
  audio.fx("paper");
  book.flip(d);
  controls();
}
function catalog() {
  dialog("COLECȚIA", "Explorează atelierul", "", [
    ["DVD", () => enter("Player")],
    ["Borcan", () => enter("Jar")],
    [
      "Cărți",
      () =>
        dialog(
          "BIBLIOTECA",
          "Alege o carte",
          "",
          shelf.titles.map((title, i) => [title, () => enter("Book", i)]),
        ),
    ],
    ["Scrisoare", () => enter("Letter")],
    ["Flori", () => enter("Flowers")],
    ["Ramă", () => enter("Frame")],
    ["Ceainic", () => enter("Tea")],
  ]);
}
function dialog(tag, title, body, items) {
  $("#readerTag").textContent = tag;
  $("#readerTitle").textContent = title;
  $("#bodyText").textContent = body;
  $("#readerNav").replaceChildren();
  for (let [name, fn] of items) {
    let b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      $("#reader").hidden = true;
      fn();
    };
    $("#readerNav").append(b);
  }
  $("#reader").hidden = false;
  $("#reader").scrollTop = 0;
}
function home() {
  jar?.close();
  gallery?.pause();
  transition = 0;
  book?.close();
  if (section === "Intro") app.opening(false);
  app.view("Room");
  section = "Room";
  $("#world").style.opacity = 1;
  controls();
}
function reveal() {
  if (!transition) {
    transition = 0.001;
    audio.fx("flowers");
  }
}
function drawReason() {
  if (jar.busy) return;
  if (jar.complete) jar.restart();
  audio.fx("paper");
  jar.draw();
  controls();
}
function enter(k, index = 0) {
  jar.close();
  gallery.pause();
  book.close();
  section = k;
  audio.fx(
    k === "Book" || k === "Letter" || k === "Jar"
      ? "paper"
      : k === "Flowers"
        ? "flowers"
        : "disc",
  );
  if (k === "Letter" || k === "Book") {
    app.view(k);
    book.open(k, index);
  } else app.view(k);
  if (k === "Jar") jar.open();
  if (k === "Flowers") flowerTime = 1.6;
  controls();
}
function flowers() {
  flowerTime = 1.7;
  audio.fx("flowers");
}
function message(m) {
  $("#notice").textContent = m;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 6500);
}
function useObject(hit) {
  if (!hit || hit === "Room") return;
  if (hit === "Jar" || hit === "JarLid") {
    if (section === "Jar") drawReason();
    else enter("Jar");
    return;
  }
  if (hit.startsWith("Key")) {
    if (!dvd.status.closed && !dvd.status.busy) {
      if (hit === "KeyOpen") dvd.close();
      else if (hit === "KeyPlay") dvd.toggle();
      else dvd.next(hit === "KeyNext" ? 1 : -1);
    }
    return;
  }
  if (
    hit === "Player" ||
    hit === "Lid" ||
    hit === "Tray" ||
    hit === "Case" ||
    hit === "Disc"
  ) {
    enter("Player");
    if (hit === "Disc" || hit === "Case") dvd.insert();
    return;
  }
  if (hit.startsWith("Book")) {
    enter("Book", Number(hit.slice(-1)) || 0);
    return;
  }
  if (hit.startsWith("Print")) {
    gallery.show(Number(hit.slice(-1)) % (gallery.pictures.length || 3));
    enter("Frame");
    return;
  }
  if (hit === "Plant" || hit === "Flowers") {
    enter("Flowers");
    return;
  }
  if (["Frame", "Letter", "Tea"].includes(hit)) enter(hit);
}
function bind() {
  // Keep HUD taps responsive immediately after a long touch drag on the scene.
  let pressedButton = null;
  document.addEventListener(
    "touchstart",
    (e) => {
      const b = e.target.closest?.("button"),
        t = e.changedTouches[0];
      pressedButton =
        b && e.touches.length === 1
          ? { b, id: t.identifier, x: t.clientX, y: t.clientY }
          : null;
    },
    { passive: true },
  );
  document.addEventListener("touchcancel", () => {
    pressedButton = null;
  });
  document.addEventListener(
    "touchend",
    (e) => {
      const press = pressedButton;
      pressedButton = null;
      if (!press) return;
      const t = Array.from(e.changedTouches).find(
        (t) => t.identifier === press.id,
      );
      if (
        t &&
        Math.hypot(t.clientX - press.x, t.clientY - press.y) < 8 &&
        press.b.contains(document.elementFromPoint(t.clientX, t.clientY))
      ) {
        e.preventDefault();
        press.b.click();
      }
    },
    { passive: false },
  );
  const canvas = $("#world");
  let pointer = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      dragged: false,
    };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
    pointer = null;
  };
  canvas.onpointerup = (e) => {
    if (pointer?.id !== e.pointerId) return;
    const dragged = pointer.dragged;
    pointer = null;
    if (dragged) return;
    if (transition) return;
    if (section === "Intro") {
      reveal();
      return;
    }
    if (section === "Book") {
      flip(1);
      return;
    }
    if (section === "Letter") return;
    useObject(app.pick(e));
  };
  canvas.onpointermove = (e) => {
    if (pointer?.id === e.pointerId) {
      if (
        !pointer.dragged &&
        Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 7
      )
        pointer.dragged = true;
      if (pointer.dragged && section === "Room") {
        app.turn(e.clientX - pointer.lastX, e.clientY - pointer.lastY);
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
      }
      return;
    }
    if (e.pointerType === "mouse" && section === "Room") {
      let h = app.pick(e);
      $("#world").style.cursor = h && h !== "Room" ? "pointer" : "default";
    }
  };
  $("#settings").onclick = () => {
    $("#reader").hidden = true;
    $("#drawer").hidden = !$("#drawer").hidden;
  };
  document
    .querySelectorAll(".close")
    .forEach((b) => (b.onclick = () => (b.parentElement.hidden = true)));
  $("#quality").value =
    localStorage.getItem("florilegium-quality") || "Balanced";
  if (!$("#quality").value) $("#quality").value = "Balanced";
  app.quality($("#quality").value);
  $("#quality").onchange = (e) => {
    app.quality(e.target.value);
    localStorage.setItem("florilegium-quality", e.target.value);
  };
  $("#fullscreen").onclick = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen();
      try {
        await screen.orientation?.lock("landscape");
      } catch {}
    } catch {
      $("#drawer").hidden = false;
      message(
        "Acest browser permite ecran complet prin instalarea aplicației.",
      );
    }
  };
  $("#mediaFiles").onchange = async (e) => {
    const files = Array.from(e.target.files);
    let count = 0;
    for (const file of files) {
      try {
        await gallery.add(file);
        count++;
      } catch {}
    }
    e.target.value = "";
    message(count + " din " + files.length + " fișiere încărcate în galerie.");
    controls();
  };
  document.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      if (!$("#drawer").hidden || !$("#reader").hidden) {
        $("#drawer").hidden = $("#reader").hidden = true;
      } else home();
    }
  });
}
function frame(now) {
  if (!ready || portrait.matches || document.hidden) {
    handle = 0;
    return;
  }
  const ms = last ? now - last : 16.7,
    dt = Math.min(1.5, ms / 1000);
  last = now;
  elapsed += dt;
  if (section === "Intro") {
    auto += dt;
    if (transition) {
      transition += dt;
      $("#world").style.opacity = 1 - Math.min(1, transition / 0.84);
      if (transition > 0.85) home();
    }
  }
  dvd.tick(dt);
  book.tick(dt);
  if (section === "Jar") jar.tick(dt);
  if (flowerTime > 0) {
    flowerTime = Math.max(0, flowerTime - dt);
    const f = Math.sin((flowerTime / 1.7) * Math.PI);
    app.groups.Flowers.scale.set(1 + 0.016 * f, 1 + 0.065 * f, 1 + 0.016 * f);
  }
  app.draw(
    dt,
    elapsed,
    Math.min(elapsed, 4.8) + (transition ? transition * 18 : 0),
  );
  if (section !== "Intro") app.measure(ms);
  handle = requestAnimationFrame(frame);
}
function visibility() {
  if (!ready) {
    if (!portrait.matches && !document.hidden) start();
    return;
  }
  if (portrait.matches || document.hidden) {
    cancelAnimationFrame(handle);
    handle = 0;
    last = 0;
    if (audio.playing) {
      wasMusic = true;
      audio.pause();
    }
    gallery.pause();
    audio.sleep();
  } else if (!handle) {
    app.resize();
    audio.wake();
    if (wasMusic) {
      audio.resume();
      wasMusic = false;
    }

    handle = requestAnimationFrame(frame);
  }
}
async function start() {
  if (loading || portrait.matches) return;
  loading = true;
  let albumUrls;
  try {
    const gift = await unlock();
    config = gift.config;
    albumUrls = gift.urls;
    const {DefaultLoadingManager} = await import("three");
    DefaultLoadingManager.setURLModifier(url => gift.urls.get(url) || url);
    const portableConfig = JSON.parse(JSON.stringify(config));
    const resolve = (s) => gift.urls.get(s);
    document.title = "Florilegium · Pentru " + config.nume;
    document.querySelector("#shareTitle").textContent = "Cărțile pentru " + config.nume;
    for (let entry of [...config.media, ...config.melodii])
      if (entry.src) entry.src = resolve(entry.src);
    app = await studio($("#world"), (p) => {
      $("progress").value = p;
      $("output").textContent = Math.round(100 * p) + "%";
    });
    audio = soundtrack(config);
    shelf = library(config);
    if (config.bookPhotoCount) {
      shelf.books = config.carti.map(b => b.pagini);
      shelf.shared = true;
      $("#shareBooks").hidden = true;
    }
    gallery = await photographs(app, config);
    const pictures = config.bookPhotoCount
      ? config.media.slice(0, config.bookPhotoCount).map(item =>
          gallery.pictures.find(photo => photo.src === item.src) || {map:app.herb})
      : gallery.pictures;
    book = paper(app, config, shelf, {pictures}, controls);
    // Earlier exported gifts can still use the atelier's original note collection.
    const reasons =
      config.motive;
    jar = keepsakeJar(app, reasons, controls);
    editors = bookDialogs(book, shelf, portableConfig);
    $("#shareBooks").onclick = editors.share;
    const selected = (config.dvd ?? ["foto/3.webp", "foto/4.webp"]).map(
      resolve,
    );
    const slides = selected
      .map((src) => gallery.pictures.find((p) => p.src === src))
      .filter((p) => p && (config.bookPhotoCount || p.map.image.height > p.map.image.width));
    dvd = projector(
      app,
      slides,
      () => {
        if (section === "Player") controls();
      },
      audio.fx,
      config.introDVD,
    );
    bind();
    app.opening(true);
    controls();
    app.draw(0.016, 0, reduced ? 2 : 0);
    $("#load").hidden = true;
    ready = true;
    window.atelierStats = () => app.stats;
    if (reduced) elapsed = 2;
    visibility();
    if ("serviceWorker" in navigator && isSecureContext)
      navigator.serviceWorker.register("./sw.js").catch(() => {});
  } catch (e) {
    if (config?.media?.[0]?.src?.startsWith("blob:") && !ready) {
      const { album } = await import("./album.js?v=f877957f");
      album(config, albumUrls);
      if ("serviceWorker" in navigator && isSecureContext)
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      return;
    }
    if (e.name === "OperationError" || e.name === "LinkError") {
      document.querySelector("#load p").textContent = "Deschide linkul complet primit în mesaj pentru a vedea cadoul.";
      $("output").hidden = $("progress").hidden = true;
      return;
    }
    console.error(e);
    $("#load p").textContent =
      "Atelierul nu s-a putut deschide. Verifică WebGL și reîncarcă pagina.";
    $("output").textContent = e.message;
  }
}
portrait.addEventListener("change", visibility);
document.addEventListener("visibilitychange", visibility);
addEventListener("resize", () => {
  if (ready) app.resize();
});
start();
window.addEventListener("hashchange", () => location.reload());

async function unlock() {
  const code = new URLSearchParams(location.hash.slice(1)).get("k") || "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(code))
    throw new DOMException("Link incomplet", "LinkError");
  const raw = Uint8Array.from(atob(code.replace(/-/g,"+").replace(/_/g,"/")+"="), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const edition = location.pathname.endsWith("/amintiri.html");
  const response = await fetch(edition ? "./amintiri.bin" : "./cadou.bin");
  if (!response.ok) throw Error("Nu s-a încărcat cadoul.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const buffer = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(0,12)},key,bytes.subarray(12));
  const offset = 4 + new DataView(buffer).getUint32(0);
  const [config, files] = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,offset-4)));
  const urls = new Map();
  for (const [name, [a,b,type]] of Object.entries(files)) {
    const blob = new Blob([new Uint8Array(buffer,offset+a,b-a)], {type});
    urls.set(name, URL.createObjectURL(blob));
  }
  return {config,urls};
}

