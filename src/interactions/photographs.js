import * as T from "three";

export async function photographs(app, config) {
  const items = [];
  function mount(mesh, texture) {
    const { width, height } = mesh.geometry.parameters;
    const img = texture.image;
    const imageRatio =
      (img.videoWidth || img.width) / (img.videoHeight || img.height);
    const relative = imageRatio / (width / height);
    mesh.scale.set(Math.min(1, relative), Math.min(1, 1 / relative), 1);
    mesh.material.map = texture;
    mesh.material.needsUpdate = true;
  }
  async function load(item) {
    const map = await new T.TextureLoader().loadAsync(item.src);
    map.colorSpace = T.SRGBColorSpace;
    return { map, src: item.src, title: item.titlu || "Fotografie" };
  }
  const photos = config.media.filter((item) => item.tip !== "video");
  const results = await Promise.allSettled(photos.map(load));
  for (const result of results)
    if (result.status === "fulfilled") items.push(result.value);
  const pictures = items.slice();
  items.push(
    { map: app.herb, title: "Studiu de trandafiri" },
    ...app.art.map((map, i) => ({
      map,
      title: ["Nocturnă", "Amurg", "Reverie"][i],
    })),
  );
  app.scene.traverse((mesh) => {
    const match = /^Print(\d+)$/.exec(mesh.userData.hit || "");
    if (match && pictures.length)
      mount(mesh, pictures[Number(match[1]) % pictures.length].map);
  });
  let index = 0;
  function show(i) {
    items[index]?.video?.pause();
    index = (i + items.length) % items.length;
    mount(app.frame, items[index].map);
  }
  show(0);
  return {
    pictures,
    get title() {
      return items[index].title;
    },
    show,
    next(d) {
      show(index + d);
    },
    get isVideo() {
      return !!items[index].video;
    },
    get playing() {
      return items[index].video?.paused === false;
    },
    pause() {
      items[index].video?.pause();
    },
    async toggleVideo() {
      const video = items[index].video;
      if (video.paused) await video.play();
      else video.pause();
    },
    async add(file) {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.muted = video.playsInline = video.loop = true;
        try {
          await new Promise((ok, fail) => {
            video.onloadeddata = ok;
            video.onerror = fail;
            video.src = url;
          });
          const map = new T.VideoTexture(video);
          map.colorSpace = T.SRGBColorSpace;
          items.push({ map, title: file.name, video });
        } catch (e) {
          URL.revokeObjectURL(url);
          throw e;
        }
      } else {
        try {
          items.push(await load({ src: url, titlu: file.name }));
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      show(items.length - 1);
    },
  };
}
