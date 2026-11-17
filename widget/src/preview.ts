export type OverlayZone = {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: "circle" | "rect";
};

export type PreviewState = {
  product: HTMLImageElement | null;
  image: HTMLImageElement | null;
  text: string;
  fontFamily: string;
  x: number;
  y: number;
  zone: OverlayZone;
};

export function createPreview(canvas: HTMLCanvasElement, zone: OverlayZone) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  const state: PreviewState = {
    product: null,
    image: null,
    text: "",
    fontFamily: "Inter, system-ui, sans-serif",
    x: 0.5,
    y: 0.82,
    zone,
  };

  let dragging = false;

  const draw = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const g = ctx.createLinearGradient(0, 0, 0, rect.height);
    g.addColorStop(0, "#fbfbfa");
    g.addColorStop(1, "#eeeae4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, rect.width, rect.height);

    if (state.product) {
      containImage(ctx, state.product, rect.width, rect.height);
    }

    const zx = (state.zone.x / 100) * rect.width;
    const zy = (state.zone.y / 100) * rect.height;
    const zw = (state.zone.w / 100) * rect.width;
    const zh = (state.zone.h / 100) * rect.height;
    ctx.save();
    if (state.zone.shape === "circle") {
      ctx.beginPath();
      ctx.arc(zx, zy, Math.min(zw, zh) / 2, 0, Math.PI * 2);
      ctx.clip();
    } else {
      rounded(ctx, zx - zw / 2, zy - zh / 2, zw, zh, 12);
      ctx.clip();
    }
    if (state.image) {
      coverImage(ctx, state.image, zx - zw / 2, zy - zh / 2, zw, zh);
    } else {
      ctx.fillStyle = "rgba(225,29,72,0.18)";
      ctx.fillRect(zx - zw / 2, zy - zh / 2, zw, zh);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2;
    if (state.zone.shape === "circle") {
      ctx.beginPath();
      ctx.arc(zx, zy, Math.min(zw, zh) / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      rounded(ctx, zx - zw / 2, zy - zh / 2, zw, zh, 12);
      ctx.stroke();
    }

    const label = state.text.trim() || "Votre texte";
    const ghost = !state.text.trim();
    const size = Math.max(20, rect.width * 0.075);
    ctx.font = `700 ${size}px ${state.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = ghost ? 0.38 : 1;
    ctx.lineWidth = Math.max(2, size * 0.08);
    ctx.strokeStyle = "rgba(0,0,0,.5)";
    ctx.fillStyle = "#fff";
    const px = state.x * rect.width;
    const py = state.y * rect.height;
    if (!ghost) ctx.strokeText(label, px, py);
    ctx.fillText(label, px, py);
    ctx.globalAlpha = 1;
  };

  const pointFromEvent = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((clientX - rect.left) / rect.width),
      y: clamp((clientY - rect.top) / rect.height),
    };
  };

  const onDown = (x: number, y: number) => {
    dragging = true;
    canvas.classList.add("is-drag");
    Object.assign(state, pointFromEvent(x, y));
    draw();
  };
  const onMove = (x: number, y: number) => {
    if (!dragging) return;
    Object.assign(state, pointFromEvent(x, y));
    draw();
  };
  const onUp = () => {
    dragging = false;
    canvas.classList.remove("is-drag");
  };

  const onMouseDown = (e: MouseEvent) => {
    e.preventDefault();
    onDown(e.clientX, e.clientY);
  };
  const onMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    e.preventDefault();
    onDown(t.clientX, t.clientY);
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (!t) return;
    e.preventDefault();
    onMove(t.clientX, t.clientY);
  };

  canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onUp);
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onUp);
  canvas.addEventListener("touchcancel", onUp);
  window.addEventListener("resize", draw);

  return {
    state,
    draw,
    destroy() {
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onUp);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onUp);
      canvas.removeEventListener("touchcancel", onUp);
      window.removeEventListener("resize", draw);
    },
    setProduct(img: HTMLImageElement | null) {
      state.product = img;
      draw();
    },
    setImage(img: HTMLImageElement | null) {
      state.image = img;
      draw();
    },
    setText(text: string) {
      state.text = text;
      draw();
    },
    setFont(family: string) {
      state.fontFamily = family;
      draw();
    },
    setZone(next: OverlayZone) {
      state.zone = next;
      draw();
    },
  };
}

function containImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
) {
  const ir = img.width / img.height;
  const cr = width / height;
  let dw = width;
  let dh = height;
  let dx = 0;
  let dy = 0;
  if (ir > cr) {
    dh = width / ir;
    dy = (height - dh) / 2;
  } else {
    dw = height * ir;
    dx = (width - dw) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function coverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const ir = img.width / img.height;
  const cr = width / height;
  let dw = width;
  let dh = height;
  let dx = x;
  let dy = y;
  if (ir > cr) {
    dw = height * ir;
    dx = x + (width - dw) / 2;
  } else {
    dh = width / ir;
    dy = y + (height - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function clamp(n: number) {
  return Math.min(1, Math.max(0, n));
}
