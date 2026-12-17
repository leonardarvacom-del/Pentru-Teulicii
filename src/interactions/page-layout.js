// Use the same line breaks when validating a draft and painting the 3D page.
const context = document.createElement("canvas").getContext("2d");
export function wrapPage(value) {
  for (const size of [42, 38, 34, 30, 26, 22]) {
    context.font = "italic " + size + "px Georgia";
    const lines = [];
    for (const paragraph of value.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? line + " " + word : word;
        if (context.measureText(candidate).width <= 506) {
          line = candidate;
          continue;
        }
        if (line) lines.push(line);
        line = "";
        for (const char of word) {
          if (context.measureText(line + char).width > 506) {
            lines.push(line);
            line = "";
          }
          line += char;
        }
      }
      lines.push(line);
    }
    if (lines.length * size * 1.28 <= 585) return { size, lines };
  }
  return null;
}
