import { createCustomization, uploadPhoto } from "./api.js";
import { compressImage, validateImage } from "./compress.js";
import { createPreview } from "./preview.js";
import { CSS } from "./styles.js";
import { FONTS, MAX_TEXT, type WidgetOptions } from "./types.js";

let stylesInjected = false;

const CAMERA = `<svg class="ch-drop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>`;

export function mount(target: string | HTMLElement, options: WidgetOptions) {
  const root = typeof target === "string" ? document.querySelector(target) : target;
  if (!root) throw new Error("Widget mount target not found");
  if (!options.apiKey) throw new Error("apiKey is required");
  if (!options.tenantId) throw new Error("tenantId is required");
  if (!options.apiBase) throw new Error("apiBase is required. Add data-api-base to the widget script.");

  const apiBase = options.apiBase.replace(/\/$/, "");
  injectStyles();

  root.innerHTML = "";
  const wrap = el("div", "ch-root");
  if (options.brandColor) wrap.style.setProperty("--ch-accent", options.brandColor);

  wrap.innerHTML = `
    <div class="ch-card">
      <header class="ch-head">
        <h2>Personnalisez votre produit</h2>
        <p>Ajoutez votre photo et votre texte. Nous nous occupons du reste.</p>
      </header>
      <div class="ch-layout">
        <div class="ch-preview-wrap">
          <canvas aria-label="Aperçu en direct"></canvas>
          <p class="ch-preview-hint">Glissez le texte avec le doigt ou la souris</p>
        </div>
        <form class="ch-controls">
          <div class="ch-drop" data-drop>
            <input class="ch-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
            ${CAMERA}
            <div class="ch-thumb"><img alt="Aperçu photo" /><button type="button" class="ch-thumb-x" data-clear aria-label="Supprimer la photo">×</button></div>
            <div class="ch-drop-copy">
              <strong data-drop-title>Glissez votre photo ici</strong>
              <span>ou cliquez pour parcourir · JPG, PNG, WebP</span>
            </div>
          </div>
          <p class="ch-error" data-upload-error></p>
          <div class="ch-field">
            <input class="ch-input" id="ch-text" maxlength="${MAX_TEXT}" placeholder=" " autocomplete="off" />
            <label for="ch-text">Votre texte</label>
            <span class="ch-count" data-count>0/${MAX_TEXT}</span>
          </div>
          <div class="ch-fonts" role="group" aria-label="Police">
            ${FONTS.map(
              (f, i) =>
                `<button type="button" class="ch-font${i === 0 ? " is-on" : ""}" data-id="${f.id}" style="font-family:${f.family}">${f.label}</button>`,
            ).join("")}
          </div>
          <button type="submit" class="ch-cta" data-cart>
            <span class="ch-cta-idle">Ajouter au panier</span>
            <span class="ch-cta-load"><span class="ch-spin"></span> Enregistrement...</span>
            <span class="ch-cta-ok">✓ Ajouté !</span>
          </button>
          <p class="ch-status" data-status></p>
        </form>
      </div>
    </div>
  `;
  root.appendChild(wrap);

  const canvas = wrap.querySelector("canvas")!;
  const fileInput = wrap.querySelector<HTMLInputElement>(".ch-file")!;
  const textInput = wrap.querySelector<HTMLInputElement>("#ch-text")!;
  const status = wrap.querySelector<HTMLElement>("[data-status]")!;
  const uploadError = wrap.querySelector<HTMLElement>("[data-upload-error]")!;
  const form = wrap.querySelector("form")!;
  const submit = wrap.querySelector<HTMLButtonElement>("[data-cart]")!;
  const drop = wrap.querySelector<HTMLElement>("[data-drop]")!;
  const dropTitle = wrap.querySelector<HTMLElement>("[data-drop-title]")!;
  const thumb = wrap.querySelector<HTMLImageElement>(".ch-thumb img")!;
  const count = wrap.querySelector<HTMLElement>("[data-count]")!;
  const zone = {
    x: Number(options.overlayX) || 50,
    y: Number(options.overlayY) || 42,
    w: Number(options.overlayW) || 28,
    h: Number(options.overlayH) || 28,
    shape: (options.overlayShape === "rect" ? "rect" : "circle") as "circle" | "rect",
  };
  const preview = createPreview(canvas, zone);
  if (options.productImage) {
    const productImg = new Image();
    productImg.onload = () => preview.setProduct(productImg);
    productImg.src = options.productImage;
  }
  preview.draw();

  let font = FONTS[0];
  let photoBlob: Blob | null = null;
  let objectUrl = "";

  const setCount = () => {
    count.textContent = `${textInput.value.length}/${MAX_TEXT}`;
  };

  const setCta = (mode: "" | "load" | "ok") => {
    submit.classList.remove("is-load", "is-ok");
    if (mode) submit.classList.add(`is-${mode}`);
    submit.disabled = mode === "load";
  };

  const clearPhoto = () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = "";
    photoBlob = null;
    fileInput.value = "";
    thumb.removeAttribute("src");
    drop.classList.remove("is-filled");
    dropTitle.textContent = "Glissez votre photo ici";
    preview.setImage(null);
  };

  const applyPhoto = async (file: File) => {
    uploadError.textContent = "";
    try {
      validateImage(file);
      const blob = await compressImage(file);
      photoBlob = blob;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => preview.setImage(img);
      img.src = objectUrl;
      thumb.src = objectUrl;
      drop.classList.add("is-filled");
      dropTitle.textContent = "Photo ajoutée";
    } catch (err) {
      clearPhoto();
      uploadError.textContent = err instanceof Error ? err.message : "Image invalide.";
    }
  };

  drop.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("[data-clear]")) return;
    fileInput.click();
  });
  wrap.querySelector("[data-clear]")!.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearPhoto();
  });

  ["dragenter", "dragover"].forEach((type) => {
    drop.addEventListener(type, (e) => {
      e.preventDefault();
      drop.classList.add("is-over");
    });
  });
  ["dragleave", "drop"].forEach((type) => {
    drop.addEventListener(type, (e) => {
      e.preventDefault();
      drop.classList.remove("is-over");
    });
  });
  drop.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) void applyPhoto(file);
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) void applyPhoto(file);
  });

  textInput.addEventListener("input", () => {
    if (textInput.value.length > MAX_TEXT) textInput.value = textInput.value.slice(0, MAX_TEXT);
    setCount();
    preview.setText(textInput.value);
  });

  wrap.querySelectorAll<HTMLButtonElement>(".ch-font").forEach((btn) => {
    btn.addEventListener("click", () => {
      wrap.querySelectorAll(".ch-font").forEach((n) => n.classList.remove("is-on"));
      btn.classList.add("is-on");
      font = FONTS.find((f) => f.id === btn.dataset.id) || FONTS[0];
      preview.setFont(font.family);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!photoBlob) {
      uploadError.textContent = "Ajoutez une photo pour continuer.";
      return;
    }
    setCta("load");
    setStatus(status, "", "");
    try {
      const asset = await uploadPhoto(apiBase, options.apiKey, options.tenantId, photoBlob);
      const customization = await createCustomization(apiBase, options.apiKey, options.tenantId, {
        productId: options.productId,
        productTitle: options.productTitle,
        customerText: textInput.value.trim(),
        font: font.family,
        assetIds: [asset.id],
        extra: {
          imageUrl: asset.url,
          textX: preview.state.x,
          textY: preview.state.y,
        },
      });
      setCta("ok");
      setStatus(status, "Personnalisation enregistrée.", "ok");
      wrap.dispatchEvent(
        new CustomEvent("ch:added", { bubbles: true, detail: { asset, customization } }),
      );
      window.setTimeout(() => setCta(""), 2200);
    } catch (err) {
      setCta("");
      setStatus(status, err instanceof Error ? err.message : "Envoi impossible.", "err");
    }
  });

  return {
    destroy() {
      preview.destroy();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      root.innerHTML = "";
    },
  };
}

function injectStyles() {
  if (stylesInjected) return;
  const tag = document.createElement("style");
  tag.textContent = CSS;
  document.head.appendChild(tag);
  stylesInjected = true;
}

function el(tag: string, className: string) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function setStatus(node: HTMLElement, message: string, kind: "" | "ok" | "err") {
  node.className = `ch-status${kind ? " " + kind : ""}`;
  node.textContent = message;
}
