const svgNS = "http://www.w3.org/2000/svg";

function font(style: CSSStyleDeclaration) {
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}

// SVG images are decoded in a separate document without the editor's fonts.
// Render each label in its original layer, preserving ancestor transforms and opacity.
function paintLabel(text: SVGTextElement, copy: SVGTextElement, scale: number) {
  if (!text.getNumberOfChars()) return;
  const style = getComputedStyle(text);
  const box = text.getBBox();
  const pad = parseFloat(style.fontSize) * 0.5;
  const w = box.width + 2 * pad, h = box.height + 2 * pad;
  const canvas = document.createElement("canvas");
  const resolution = Math.min(Math.max(2, scale * 2), 8192 / w, 8192 / h);
  canvas.width = Math.ceil(w * resolution);
  canvas.height = Math.ceil(h * resolution);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / w, canvas.height / h);
  ctx.font = font(style);
  ctx.fillStyle = style.fill;
  // All plan labels use text-anchor="middle" and dominant-baseline="central".
  // Align the font box, including descenders, rather than the visible ink.
  ctx.textAlign = "center";
  const metrics = ctx.measureText("Mg");
  const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  if (!Number.isFinite(baseline)) ctx.textBaseline = "middle";
  ctx.fillText((text.textContent ?? "").trim().replace(/[ \n\r\t]+/g, " "),
    w / 2, h / 2 + (Number.isFinite(baseline) ? baseline : 0));
  const image = document.createElementNS(svgNS, "image");
  image.setAttribute("x", String(box.x - pad));
  image.setAttribute("y", String(box.y - pad));
  image.setAttribute("width", String(w));
  image.setAttribute("height", String(h));
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("transform", text.getAttribute("transform") || "");
  image.setAttribute("href", canvas.toDataURL());
  copy.replaceWith(image);
  canvas.width = canvas.height = 0;
}

async function dataURL(url: URL) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Font unavailable");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Fontsource splits Inter into unicode ranges. Keep each range and weight
// descriptor, resolving Next's hashed asset URLs against the stylesheet.
async function embedInter(group: SVGGElement) {
  const faces = new Map<string, Promise<string>>();
  function visit(rules: CSSRuleList, base: string) {
    for (const rule of Array.from(rules)) {
      if ("cssRules" in rule) visit((rule as CSSGroupingRule).cssRules, base);
      if (rule.type !== CSSRule.FONT_FACE_RULE) continue;
      const face = (rule as CSSFontFaceRule).style;
      if (face.fontFamily.replace(/["']/g, "") !== "Inter Variable") continue;
      const src = face.getPropertyValue("src");
      const match = src.match(/url\(["']?([^"')]+)["']?\)/);
      if (!match) continue;
      const url = new URL(match[1], base);
      if (url.origin !== location.origin && url.protocol !== "data:") continue;
      const css = rule.cssText;
      if (!faces.has(css)) faces.set(css, dataURL(url).then(data =>
        css.replace(match[0], `url("${data}")`)));
    }
  }
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
    visit(sheet.cssRules, sheet.href || document.baseURI);
  }
  if (!faces.size) throw new Error("Inter stylesheet unavailable");
  const style = document.createElementNS(svgNS, "style");
  style.textContent = (await Promise.all(faces.values())).join("\n");
  group.prepend(style);
}

export async function exportDrawing(g: SVGGElement, png: boolean): Promise<Blob> {
  const labels = Array.from(g.querySelectorAll("text"));
  const samples = new Map<string, string>();
  for (const text of labels) {
    const key = font(getComputedStyle(text));
    samples.set(key, (samples.get(key) || "") + (text.textContent ?? ""));
  }
  await Promise.all(Array.from(samples, ([key, value]) => document.fonts.load(key, value)));
  await document.fonts.ready;
  const b = g.getBBox(), w = b.width + 160, h = b.height + 160;
  const scale = Math.min(2, 5000 / Math.max(w, h));
  const clone = g.cloneNode(true) as SVGGElement;
  clone.querySelectorAll('rect[stroke="#7354ed"][width="118"]').forEach(r => r.remove());
  if (png) {
    clone.querySelectorAll("text").forEach((copy, i) => paintLabel(labels[i], copy, scale));
  } else if (Array.from(samples.keys()).some(key => key.includes("Inter Variable"))) {
    await embedInter(clone);
  }
  const s = `<svg xmlns="${svgNS}" width="${w}" height="${h}" viewBox="${b.x - 80} ${b.y - 80} ${w} ${h}"><rect width="100%" height="100%" x="${b.x - 80}" y="${b.y - 80}" fill="white"/>${new XMLSerializer().serializeToString(clone)}</svg>`;
  const svg = new Blob([s], { type: "image/svg+xml" });
  if (!png) return svg;
  const img = new Image();
  img.src = URL.createObjectURL(svg);
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed"))));
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
