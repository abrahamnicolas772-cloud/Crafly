export const CSS = `
.ch-root{
  --ch-bg:#ffffff;
  --ch-paper:#f6f5f3;
  --ch-ink:#111111;
  --ch-muted:#6b6b6b;
  --ch-line:#e5e5e5;
  --ch-soft:#f0efed;
  --ch-accent:#111111;
  --ch-danger:#c81e1e;
  --ch-ok:#157347;
  --ch-shadow:0 20px 40px rgba(0,0,0,.08);
  font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  color:var(--ch-ink);
  max-width:980px;
  margin:0 auto;
  box-sizing:border-box;
  -webkit-font-smoothing:antialiased;
}
.ch-root *,.ch-root *::before,.ch-root *::after{box-sizing:border-box}
.ch-card{
  background:var(--ch-bg);
  border:1px solid rgba(255,255,255,.7);
  border-radius:24px;
  box-shadow:var(--ch-shadow);
  padding:20px 18px 18px;
  display:flex;
  flex-direction:column;
  gap:18px;
  backdrop-filter:blur(18px);
  -webkit-backdrop-filter:blur(18px);
}
.ch-head h2{
  margin:0;
  font-size:1.35rem;
  font-weight:650;
  letter-spacing:-.03em;
  line-height:1.2;
}
.ch-head p{
  margin:8px 0 0;
  color:var(--ch-muted);
  font-size:.92rem;
  line-height:1.45;
}
.ch-layout{display:flex;flex-direction:column;gap:18px}
.ch-preview-wrap{
  position:relative;
  background:linear-gradient(180deg,#fbfbfa 0%,var(--ch-paper) 100%);
  border:1px solid var(--ch-line);
  border-radius:20px;
  overflow:hidden;
  aspect-ratio:1/1;
  min-height:280px;
  touch-action:none;
}
.ch-preview-wrap canvas{
  display:block;
  width:100%;
  height:100%;
  cursor:grab;
}
.ch-preview-wrap canvas.is-drag{cursor:grabbing}
.ch-preview-hint{
  position:absolute;
  left:12px;
  right:12px;
  bottom:12px;
  margin:0;
  padding:8px 12px;
  border-radius:999px;
  background:rgba(255,255,255,.72);
  backdrop-filter:blur(10px);
  font-size:12px;
  color:var(--ch-muted);
  text-align:center;
  pointer-events:none;
}
.ch-controls{display:flex;flex-direction:column;gap:16px}
.ch-drop{
  position:relative;
  display:flex;
  align-items:center;
  gap:14px;
  min-height:92px;
  padding:16px;
  border:2px dashed var(--ch-line);
  border-radius:18px;
  background:var(--ch-paper);
  cursor:pointer;
  transition:border-color .2s ease, background .2s ease, transform .2s ease;
}
.ch-drop:hover,.ch-drop.is-over{
  border-color:var(--ch-accent);
  background:#fff;
  transform:translateY(-1px);
}
.ch-drop.is-filled{border-style:solid;background:#fff}
.ch-drop svg{width:28px;height:28px;flex-shrink:0;color:var(--ch-ink);opacity:.8}
.ch-drop-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.ch-drop-copy strong{font-size:.92rem;font-weight:600}
.ch-drop-copy span{font-size:.78rem;color:var(--ch-muted)}
.ch-file{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0,0,0,0)}
.ch-thumb{
  position:relative;
  width:64px;
  height:64px;
  flex-shrink:0;
  border-radius:14px;
  overflow:hidden;
  display:none;
  border:1px solid var(--ch-line);
}
.ch-drop.is-filled .ch-thumb{display:block}
.ch-drop.is-filled .ch-drop-icon{display:none}
.ch-thumb img{width:100%;height:100%;object-cover}
.ch-thumb-x{
  position:absolute;
  top:4px;
  right:4px;
  width:22px;
  height:22px;
  border:0;
  border-radius:999px;
  background:rgba(17,17,17,.82);
  color:#fff;
  cursor:pointer;
  font-size:13px;
  line-height:22px;
  padding:0;
}
.ch-error{margin:0;min-height:1.1em;font-size:.8rem;color:var(--ch-danger)}
.ch-field{position:relative}
.ch-field input{
  width:100%;
  height:56px;
  padding:22px 14px 8px;
  border:1px solid var(--ch-line);
  border-radius:16px;
  background:#fff;
  font-size:16px;
  color:var(--ch-ink);
  outline:none;
  transition:border-color .2s ease, box-shadow .2s ease;
}
.ch-field input:focus{
  border-color:var(--ch-accent);
  box-shadow:0 0 0 4px rgba(17,17,17,.1);
}
.ch-field label{
  position:absolute;
  left:14px;
  top:50%;
  transform:translateY(-50%);
  color:var(--ch-muted);
  font-size:.95rem;
  pointer-events:none;
  transition:transform .18s ease, font-size .18s ease, top .18s ease, color .18s ease;
}
.ch-field input:focus + label,
.ch-field input:not(:placeholder-shown) + label{
  top:10px;
  transform:none;
  font-size:.7rem;
  letter-spacing:.04em;
  text-transform:uppercase;
  color:var(--ch-ink);
}
.ch-count{
  position:absolute;
  right:12px;
  top:10px;
  font-size:.7rem;
  color:var(--ch-muted);
}
.ch-fonts{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.ch-font{
  height:52px;
  border:1px solid var(--ch-line);
  border-radius:14px;
  background:#fff;
  cursor:pointer;
  font-size:15px;
  color:var(--ch-ink);
  transition:border-color .2s ease, background .2s ease, transform .15s ease;
}
.ch-font.is-on{
  border-color:var(--ch-accent);
  background:var(--ch-ink);
  color:#fff;
}
.ch-font[data-id="serif"]{font-family:Georgia,serif}
.ch-font[data-id="script"]{font-family:"Segoe Script",cursive;font-size:17px}
.ch-cta{
  position:relative;
  width:100%;
  min-height:54px;
  border:0;
  border-radius:16px;
  background:var(--ch-ink);
  color:#fff;
  font-size:16px;
  font-weight:650;
  cursor:pointer;
  overflow:hidden;
  transition:transform .18s ease, box-shadow .18s ease, background .18s ease;
}
.ch-cta:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(0,0,0,.16)}
.ch-cta:active{transform:translateY(0)}
.ch-cta:disabled{cursor:wait;transform:none}
.ch-cta.is-ok{background:var(--ch-ok)}
.ch-cta-idle,.ch-cta-load,.ch-cta-ok{
  display:flex;align-items:center;justify-content:center;gap:8px;
}
.ch-cta-load,.ch-cta-ok{display:none}
.ch-cta.is-load .ch-cta-idle,.ch-cta.is-ok .ch-cta-idle{display:none}
.ch-cta.is-load .ch-cta-load{display:flex}
.ch-cta.is-ok .ch-cta-ok{display:flex}
.ch-spin{
  width:16px;height:16px;border-radius:99px;
  border:2px solid rgba(255,255,255,.35);border-top-color:#fff;
  animation:ch-spin .7s linear infinite;
}
@keyframes ch-spin{to{transform:rotate(360deg)}}
.ch-status{margin:0;min-height:1.1em;font-size:.85rem;text-align:center}
.ch-status.ok{color:var(--ch-ok)}
.ch-status.err{color:var(--ch-danger)}
@media(min-width:820px){
  .ch-card{padding:28px}
  .ch-layout{flex-direction:row;align-items:stretch;gap:28px}
  .ch-preview-wrap{flex:1.15 1 0;min-height:420px;aspect-ratio:4/5}
  .ch-controls{flex:.95 1 0;justify-content:center}
  .ch-head h2{font-size:1.7rem}
}
`;
