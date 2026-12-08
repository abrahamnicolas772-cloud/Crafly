"use client";

import { goLogin } from "@/components/landing/HardLink";
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Maximize2,
  MousePointer2,
  RotateCcw,
  Type,
  ZoomIn,
} from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";

const products = [
  {
    id: "mug",
    title: "Mug photo",
    sku: "MUG-EM-09",
    price: "29 $",
    text: "Emma",
    font: "Script",
    material: "Céramique",
    photo: "/products/mug.jpg",
    print: true,
  },
  {
    id: "tee",
    title: "T-shirt photo",
    sku: "TEE-LE-04",
    price: "39 $",
    text: "LEO",
    font: "Sans",
    material: "Coton 180g",
    photo: "/products/tee.jpg",
    print: true,
  },
  {
    id: "case",
    title: "Coque iPhone",
    sku: "CSE-CA-12",
    price: "24 $",
    text: "Camille",
    font: "Sans",
    material: "Polycarbonate",
    photo: "/products/case.jpg",
    print: true,
  },
  {
    id: "necklace",
    title: "Collier gravé",
    sku: "NL-EM-24K",
    price: "89 $",
    text: "Emma",
    font: "Script",
    material: "Or 24k",
    photo: "/products/necklace.jpg",
    print: false,
  },
] as const;

type Product = (typeof products)[number];
type Tab = "preview" | "layers" | "workshop";

const tools = [
  { icon: MousePointer2, label: "Sélection" },
  { icon: Type, label: "Texte" },
  { icon: ImageIcon, label: "Photo" },
  { icon: RotateCcw, label: "Rotation" },
  { icon: ZoomIn, label: "Zoom" },
  { icon: Maximize2, label: "Plein écran" },
];

const fonts = ["Sans", "Serif", "Script"] as const;

export function HeroConsole() {
  const [activeId, setActiveId] = useState<Product["id"]>("necklace");
  const [spot, setSpot] = useState({ x: 50, y: 40 });
  const [tool, setTool] = useState(0);
  const [tab, setTab] = useState<Tab>("preview");
  const [text, setText] = useState("Emma");
  const [font, setFont] = useState<(typeof fonts)[number]>("Script");
  const [size, setSize] = useState(42);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [overlay, setOverlay] = useState<string | null>(null);
  const [cart, setCart] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [layers, setLayers] = useState({ product: true, artwork: true, text: true });
  const studioRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const product = products.find((p) => p.id === activeId) ?? products[0];

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2200);
  };

  const selectProduct = (id: Product["id"]) => {
    const next = products.find((p) => p.id === id);
    setActiveId(id);
    if (next) {
      setText(next.text);
      setFont(next.font);
    }
  };

  const runTool = (index: number) => {
    setTool(index);
    if (index === 1) setTab("preview");
    if (index === 2) photoRef.current?.click();
    if (index === 3) setRotation((v) => (v + 15) % 360);
    if (index === 4) setZoom((v) => (v >= 1.35 ? 1 : Number((v + 0.15).toFixed(2))));
    if (index === 5) {
      const node = studioRef.current;
      if (!node) return;
      if (document.fullscreenElement) void document.exitFullscreen();
      else void node.requestFullscreen();
    }
  };

  const fontClass =
    font === "Script" ? "font-serif italic" : font === "Serif" ? "font-serif" : "font-sans";

  return (
    <div className="relative mx-auto max-w-[1280px]">
      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            setOverlay(String(reader.result || ""));
            setLayers((v) => ({ ...v, artwork: true }));
            flash("Photo ajoutée au calque");
          };
          reader.readAsDataURL(file);
        }}
      />
      <div
        className="relative overflow-hidden rounded-[28px] border border-[#E11D48]/40 bg-black/40 text-white shadow-[0_40px_140px_-20px_rgba(225,29,72,0.5),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setSpot({
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          });
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, rgba(225,29,72,0.22), transparent 42%)`,
          }}
        />

        <div className="relative flex items-center gap-3 border-b border-white/10 bg-black/30 px-4 py-2.5 backdrop-blur-xl">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <p className="text-[12px] font-medium">CustomifyPro</p>
          <div className="ml-4 hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-0.5 text-[11px] sm:flex">
            {(
              [
                ["preview", "Preview"],
                ["layers", "Calques"],
                ["workshop", "Atelier"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-full px-3 py-1 ${tab === id ? "bg-[#E11D48] text-white" : "text-white/45 hover:text-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="ml-auto hidden items-center gap-2 text-[11px] text-white/40 md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live · {size} pt · {font}
            {cart ? ` · Panier ${cart}` : ""}
          </span>
        </div>

        <div className="relative grid min-h-[640px] lg:grid-cols-[56px_1fr_320px]">
          <aside className="hidden flex-col items-center gap-2 border-r border-white/10 bg-black/25 py-4 backdrop-blur-xl lg:flex">
            {tools.map((item, i) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  title={item.label}
                  onClick={() => runTool(i)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                    tool === i
                      ? "border-[#E11D48]/60 bg-[#E11D48]/20 text-white"
                      : "border-transparent text-white/40 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </aside>

          <div ref={studioRef} className="hub-studio relative overflow-hidden">
            {tab === "workshop" ? (
              <WorkshopPanel product={product} text={text} font={font} />
            ) : tab === "layers" ? (
              <LayersPanel
                product={product}
                text={text}
                font={font}
                overlay={overlay}
                layers={layers}
                onToggle={(key) => setLayers((v) => ({ ...v, [key]: !v[key] }))}
              />
            ) : (
              <>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black to-transparent" />
                <div className="absolute left-4 top-4 z-20 flex gap-2 text-[10px] uppercase tracking-[0.16em] text-white/35">
                  <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 backdrop-blur">Studio</span>
                  <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 backdrop-blur">{product.sku}</span>
                </div>
                <div className="absolute right-4 top-4 z-20 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] text-white/45 backdrop-blur">
                  {rotation}° · {zoom.toFixed(1)}x
                </div>

                <div className="relative mx-auto flex h-[500px] items-end justify-center [perspective:1600px]">
                  {products.map((item, i) => {
                    const order = relativeOrder(item.id, activeId);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectProduct(item.id)}
                        className="absolute bottom-16 origin-bottom transition-all duration-500"
                        style={stageStyle(order, i)}
                      >
                        <div
                          className={order === 0 ? "hub-float" : ""}
                          style={{
                            transform: order === 0 ? `scale(${zoom}) rotate(${rotation}deg)` : undefined,
                          }}
                        >
                          {layers.product ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.photo}
                              alt={item.title}
                              className="h-[360px] w-[260px] rounded-2xl object-cover shadow-[0_30px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
                            />
                          ) : (
                            <div className="h-[360px] w-[260px] rounded-2xl border border-dashed border-white/15" />
                          )}
                          {order === 0 && layers.artwork && overlay ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={overlay}
                              alt=""
                              className="absolute left-1/2 top-[38%] h-24 w-24 -translate-x-1/2 rounded-lg object-cover ring-2 ring-white/40"
                            />
                          ) : null}
                          {order === 0 && layers.text && product.print ? (
                            <p
                              className={`absolute left-1/2 top-[58%] -translate-x-1/2 text-center tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${fontClass}`}
                              style={{ fontSize: size * 0.55 }}
                            >
                              {text}
                            </p>
                          ) : null}
                        </div>
                        {order === 0 ? <div className="mx-auto mt-2 h-3 w-36 rounded-[100%] bg-black/80 blur-md" /> : null}
                      </button>
                    );
                  })}
                </div>

                <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2 px-4">
                  {products.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectProduct(item.id)}
                      className={`overflow-hidden rounded-xl border bg-black/40 backdrop-blur ${
                        item.id === activeId ? "border-[#E11D48] shadow-[0_0_16px_rgba(225,29,72,0.4)]" : "border-white/10 opacity-70"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.photo} alt={item.title} className="h-14 w-14 object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}
            {notice ? (
              <div className="absolute bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/15 bg-black/70 px-4 py-2 text-[12px] backdrop-blur">
                {notice}
              </div>
            ) : null}
          </div>

          <aside className="flex flex-col border-t border-white/10 bg-black/35 backdrop-blur-xl lg:border-l lg:border-t-0">
            <div className="border-b border-white/10 px-5 py-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E11D48]">Inspecteur</p>
              <h2 className="mt-2 font-serif text-2xl tracking-tight">{product.title}</h2>
              <div className="mt-2 flex items-center justify-between text-[12px] text-white/40">
                <span>{product.sku}</span>
                <span className="text-lg font-medium text-white">{product.price}</span>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-auto px-5 py-4">
              <section>
                <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-white/35">
                  <Layers className="h-3.5 w-3.5" /> Calques
                </div>
                <div className="space-y-1.5">
                  {[
                    { key: "product" as const, name: "Produit", detail: product.material },
                    {
                      key: "artwork" as const,
                      name: product.print ? "Photo client" : "Gravure 24k",
                      detail: overlay ? "Personnalisée" : product.print ? "PNG · 2.1 Mo" : text,
                    },
                    { key: "text" as const, name: "Texte", detail: `${font} · ${text}` },
                  ].map((layer) => (
                    <button
                      key={layer.name}
                      type="button"
                      onClick={() => setLayers((v) => ({ ...v, [layer.key]: !v[layer.key] }))}
                      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-left text-[12px]"
                    >
                      <div>
                        <p className="font-medium">{layer.name}</p>
                        <p className="text-[10px] text-white/35">{layer.detail}</p>
                      </div>
                      {layers[layer.key] ? (
                        <Eye className="h-3.5 w-3.5 text-white/40" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-white/25" />
                      )}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-white/35">Typographie</p>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, 24))}
                  onFocus={() => setTool(1)}
                  className="mb-3 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm outline-none focus:border-[#E11D48]/50"
                  placeholder="Votre texte"
                />
                <div className="flex gap-1.5">
                  {fonts.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setFont(item)}
                      className={`rounded-full px-3 py-1 text-[11px] ${
                        item === font ? "bg-[#E11D48] text-white" : "border border-white/15 text-white/50 hover:text-white"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={22}
                  max={64}
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="mt-3 w-full accent-[#E11D48]"
                />
                <p className="mt-1 text-right text-[10px] text-white/30">Taille {size}</p>
              </section>

              <section>
                <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-white/35">Export atelier</p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">PNG 300dpi</div>
                  <div className="rounded-xl border border-[#E11D48]/30 bg-[#E11D48]/10 px-3 py-2 text-[#ffb4c4]">PDF vectoriel</div>
                </div>
              </section>
            </div>

            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => {
                  setCart((n) => n + 1);
                  flash(`${product.title} ajouté`);
                }}
                className="btn-glass btn-glass-primary flex h-11 w-full items-center justify-center text-[13px] font-semibold"
              >
                <span>{cart ? `Ajouter · ${cart} dans le panier` : "Ajouter au panier"}</span>
              </button>
              {cart ? (
                <button
                  type="button"
                  onClick={goLogin}
                  className="mt-2 w-full text-center text-[11px] text-white/45 hover:text-white"
                >
                  Commander — connexion
                </button>
              ) : null}
            </div>
          </aside>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2 text-[10px] text-white/35">
          <span>Fichier atelier · prêt</span>
          <span>Shopify · TikTok · Walmart</span>
          <span>Hub Widget v1.4</span>
        </div>
      </div>
    </div>
  );
}

function LayersPanel({
  product,
  text,
  font,
  overlay,
  layers,
  onToggle,
}: {
  product: Product;
  text: string;
  font: string;
  overlay: string | null;
  layers: { product: boolean; artwork: boolean; text: boolean };
  onToggle: (key: "product" | "artwork" | "text") => void;
}) {
  const rows = [
    { key: "product" as const, name: "Produit", detail: product.material },
    { key: "artwork" as const, name: overlay ? "Photo importée" : "Artwork", detail: overlay ? "Calque actif" : "Par défaut" },
    { key: "text" as const, name: "Texte", detail: `${font} · ${text}` },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-8">
      {rows.map((row) => (
        <button
          key={row.key}
          type="button"
          onClick={() => onToggle(row.key)}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-left"
        >
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-white/40">{row.detail}</p>
          </div>
          <span className={`text-xs ${layers[row.key] ? "text-emerald-300" : "text-white/30"}`}>
            {layers[row.key] ? "Visible" : "Masqué"}
          </span>
        </button>
      ))}
    </div>
  );
}

function WorkshopPanel({ product, text, font }: { product: Product; text: string; font: string }) {
  return (
    <div className="flex h-full flex-col justify-center gap-4 p-8">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#E11D48]">Fichier atelier</p>
      <h3 className="text-2xl font-semibold tracking-tight">{product.title}</h3>
      <div className="grid gap-2 text-sm text-white/55 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">SKU {product.sku}</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">{product.material}</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">Texte « {text} »</div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">Police {font}</div>
      </div>
      <p className="text-sm text-white/40">PNG 300 dpi et PDF vectoriel prêts pour la gravure, la broderie ou l’impression.</p>
    </div>
  );
}

function relativeOrder(id: Product["id"], active: Product["id"]) {
  const ids = products.map((p) => p.id);
  const a = ids.indexOf(active);
  const i = ids.indexOf(id);
  let d = i - a;
  if (d > 2) d -= 4;
  if (d < -1) d += 4;
  return d;
}

function stageStyle(order: number, i: number): CSSProperties {
  const map: Record<number, CSSProperties> = {
    0: { zIndex: 30, transform: "translateX(0) translateZ(80px) scale(1)", opacity: 1 },
    [-1]: { zIndex: 10, transform: "translateX(-220px) translateZ(-90px) rotateY(26deg) scale(0.68)", opacity: 0.5 },
    1: { zIndex: 10, transform: "translateX(220px) translateZ(-90px) rotateY(-26deg) scale(0.68)", opacity: 0.5 },
    2: { zIndex: 0, transform: "translateX(0) translateZ(-220px) scale(0.5)", opacity: 0 },
  };
  return { ...map[order], transitionDelay: `${i * 20}ms` };
}
