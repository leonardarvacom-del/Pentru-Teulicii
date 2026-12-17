import * as T from "three";
import { editionCard } from "../rendering/engraving.js";
export function projector(app, slides, onChange, fx, introTitle) {
  const titleCard = editionCard(introTitle);
  let light = 1,
    idx = 0,
    inserted = false,
    playing = false,
    travel = null,
    elapsed = 0,
    age = 0,
    lid = 0,
    lidTarget = 0,
    playAfter = false;
  const { Disc: disc, Lid: hinge, Tray: tray } = app.groups,
    home = new T.Vector3(0.45, 0.095, 1.47),
    seat = new T.Vector3(-0.36, 0.414, -0.18);
  function show() {
    const item = inserted ? slides[idx] : { map: titleCard };
    app.screen.visible = true;
    if (item) {
      const { width, height } = item.map.image;
      const ratio = width / height / (2.37 / 1.16);
      app.screen.scale.set(Math.min(1, ratio), Math.min(1, 1 / ratio), 1);
      app.screen.material.map = item.map;
      app.screen.material.needsUpdate = true;
    }
    onChange();
  }
  show();
  function move(to) {
    if (travel || !slides.length) return;
    fx("disc");
    playAfter = to;
    playing = false;
    lidTarget = 0;
    travel = to ? "in" : "out";
    elapsed = 0;
    onChange();
  }
  function toggle() {
    if (travel || lidTarget) return;
    if (!inserted) {
      move(true);
      return;
    }
    playing = !playing;
    age = 0;
    fx("disc");
    onChange();
  }
  function next(d) {
    if (!inserted || travel || lidTarget || !slides.length) return;
    idx = (idx + d + slides.length) % slides.length;
    age = 0;
    show();
    fx("disc");
  }
  function eject() {
    if (inserted && !travel) move(false);
  }
  function close() {
    if (travel) return;
    lidTarget = lidTarget ? 0 : 1;
    playing = false;
    fx("disc");
    onChange();
  }
  function tick(dt) {
    const level = travel ? 0.03 : 1;
    light += (level - light) * (1 - Math.exp(-dt * 5));
    app.screen.material.color.setScalar(light);
    if (travel || Math.abs(lidTarget - lid) > 0.002)
      app.renderer.shadowMap.needsUpdate = true;
    lid += (lidTarget - lid) * (1 - Math.exp(-dt * 5));
    hinge.rotation.x = lid * 1.5;
    if (travel) {
      elapsed += dt;
      const t = Math.min(1, elapsed / 2.5),
        p = travel === "in" ? t : 1 - t,
        u = T.MathUtils.smoothstep(p, 0.18, 0.78);
      disc.position.lerpVectors(home, seat, u);
      disc.position.y += Math.sin(u * Math.PI) * 0.82;
      disc.rotation.y += dt * 2;
      tray.rotation.x =
        -1.38 *
        (T.MathUtils.smoothstep(p, 0, 0.24) -
          T.MathUtils.smoothstep(p, 0.78, 1));
      if (t === 1) {
        inserted = travel === "in";
        travel = null;
        playing = inserted && playAfter;
        age = 0;
        if (!inserted) {
          idx = 0;
          disc.rotation.y = 0;
        }
        show();
      }
    } else if (playing) {
      disc.rotation.y += dt * 6;
      age += dt;
      if (age > 6) {
        age = 0;
        next(1);
      }
    }
  }
  return {
    toggle,
    next,
    eject,
    close,
    tick,
    insert: () => {
      if (!inserted) move(true);
    },
    get status() {
      return {
        idx,
        inserted,
        playing,
        busy: !!travel,
        closed: !!lidTarget,
        title: inserted ? slides[idx]?.title : introTitle,
        count: slides.length,
      };
    },
  };
}
