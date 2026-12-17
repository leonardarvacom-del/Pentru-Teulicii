export function soundtrack(config) {
  const tracks = [...config.melodii, { titlu: "Cutie muzicală" }];
  let index = 0,
    ctx,
    bus,
    musicGain,
    external,
    source,
    interval,
    volume = 0.45,
    playing = false,
    step = 0,
    serial = 0;
  const name = document.querySelector("#track"),
    toggle = document.querySelector("#music");
  let ambience,
    ambienceEnabled = true;
  function air() {
    const seconds = 4,
      b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate),
      d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = 0.985 * last + 0.015 * (Math.random() * 2 - 1);
      d[i] = last * Math.min(1, i / 1400, (d.length - 1 - i) / 1400);
    }
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = b;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 740;
    ambience = ctx.createGain();
    ambience.gain.value = ambienceEnabled ? 0.11 : 0;
    source.connect(filter);
    filter.connect(ambience);
    ambience.connect(bus);
    source.start();
  }
  document.querySelector("#ambience").onchange = (e) => {
    ambienceEnabled = e.target.checked;
    init();
    ambience.gain.setTargetAtTime(
      ambienceEnabled ? 0.11 : 0,
      ctx.currentTime,
      0.12,
    );
  };
  function init() {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.gain.value = volume;
      bus.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.connect(bus);
      air();
    }
    ctx.resume().catch(() => {});
  }
  function tone(f, length, strength, type = "sine", delay = 0, target = bus) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay;
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, strength), t + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g);
    g.connect(target);
    o.start(t);
    o.stop(t + length + 0.02);
    o.onended = () => {
      g.disconnect();
      o.disconnect();
    };
  }
  function note() {
    let notes = [
      62, 69, 74, 73, 69, 66, 64, 69, 71, 69, 66, 62, 59, 66, 69, 66,
    ];
    let f = 440 * 2 ** ((notes[step++ % notes.length] - 69) / 12);
    tone(f, 1.8, 0.14, "sine", 0, musicGain);
    tone(f * 2, 0.68, 0.035, "sine", 0, musicGain);
    if (step % 4 === 1) tone(f / 2, 2.4, 0.11, "sine", 0, musicGain);
  }
  function ui() {
    name.textContent = tracks[index].titlu;
    toggle.textContent = playing ? "Ⅱ" : "▷";
    toggle.setAttribute("aria-label", playing ? "Pauză muzică" : "Redă muzica");
  }
  function fade(v) {
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(v, ctx.currentTime, 0.065);
  }
  async function play() {
    init();
    const token = ++serial;
    playing = true;
    fade(1);
    clearInterval(interval);
    if (tracks[index].src) {
      if (!external) {
        external = new Audio();
        external.loop = true;
        source = ctx.createMediaElementSource(external);
        source.connect(musicGain);
      }
      let url = new URL(tracks[index].src, location.href).href;
      if (external.src !== url) external.src = url;
      try {
        await external.play();
      } catch {
        if (token === serial) {
          playing = false;
          document.querySelector("#notice").textContent =
            "Melodia nu poate fi redată.";
        }
      }
    } else {
      external?.pause();
      note();
      interval = setInterval(note, 560);
    }
    ui();
  }
  function pause() {
    let token = ++serial;
    playing = false;
    clearInterval(interval);
    if (ctx) fade(0);
    setTimeout(() => {
      if (token === serial) external?.pause();
    }, 240);
    ui();
  }
  function next(d) {
    pause();
    external?.pause();
    index = (index + d + tracks.length) % tracks.length;
    play();
  }
  toggle.onclick = () => (playing ? pause() : play());
  document.querySelector("#nextTrack").onclick = () => next(1);
  const prev = document.createElement("button");
  prev.textContent = "‹";
  prev.setAttribute("aria-label", "Melodia anterioară");
  toggle.before(prev);
  prev.onclick = () => next(-1);
  document.querySelector("#volume").oninput = (e) => {
    volume = +e.target.value;
    if (bus) bus.gain.setTargetAtTime(volume, ctx.currentTime, 0.035);
  };
  document.querySelector("#audioFiles").onchange = (e) => {
    for (const f of e.target.files)
      tracks.push({
        titlu: f.name.replace(/\.[^.]*$/, ""),
        src: URL.createObjectURL(f),
      });
    if (e.target.files.length) {
      index = tracks.length - e.target.files.length;
      play();
    }
  };
  function fx(kind) {
    init();
    if (kind === "paper") {
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.23, ctx.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++)
        d[i] =
          (Math.random() - 0.5) * Math.sin((Math.PI * i) / d.length) * 0.07;
      const s = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800;
      s.buffer = b;
      s.connect(filter);
      filter.connect(bus);
      s.start();
      s.onended = () => filter.disconnect();
    } else if (kind === "flowers") {
      [523, 659, 784].forEach((f, i) => tone(f, 0.95, 0.05, "sine", i * 0.09));
    } else {
      tone(95, 0.19, 0.09, "triangle");
      tone(430, 0.065, 0.044, "sine", 0.065);
    }
  }
  ui();
  return {
    fx,
    pause,
    sleep: () => ctx?.suspend(),
    wake: () => ctx?.resume().catch(() => {}),
    get playing() {
      return playing;
    },
    resume: play,
  };
}
