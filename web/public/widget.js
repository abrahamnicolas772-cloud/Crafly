"use strict";var CustomizationHub=(()=>{var P=Object.defineProperty;var Y=Object.getOwnPropertyDescriptor;var W=Object.getOwnPropertyNames;var G=Object.prototype.hasOwnProperty;var K=(t,o)=>{for(var e in o)P(t,e,{get:o[e],enumerable:!0})},_=(t,o,e,r)=>{if(o&&typeof o=="object"||typeof o=="function")for(let n of W(o))!G.call(t,n)&&n!==e&&P(t,n,{get:()=>o[n],enumerable:!(r=Y(o,n))||r.enumerable});return t};var Z=t=>_(P({},"__esModule",{value:!0}),t);var ne={};K(ne,{mount:()=>N});async function O(t,o,e){let r=new FormData;r.set("file",e,"photo.jpg"),r.set("kind","original");let n=await fetch(`${t}/v1/uploads`,{method:"POST",headers:{"X-Api-Key":o},body:r});if(!n.ok)throw new Error(await A(n));return await n.json()}async function R(t,o,e){let r=await fetch(`${t}/v1/customizations`,{method:"POST",headers:{"Content-Type":"application/json","X-Api-Key":o},body:JSON.stringify(e)});if(!r.ok)throw new Error(await A(r));return r.json()}async function A(t){var o;try{return((o=(await t.json()).error)==null?void 0:o.message)||`HTTP ${t.status}`}catch{return`HTTP ${t.status}`}}var J=["image/jpeg","image/png","image/webp","image/gif"];function C(t){if(!J.includes(t.type)&&!/\.(jpe?g|png|webp|gif)$/i.test(t.name))throw new Error("Format non support\xE9. Utilisez JPG, PNG, WebP ou GIF.");if(t.size>12582912)throw new Error("Image trop lourde. Maximum 12 Mo.")}async function $(t){var h,m;C(t);let o=await V(t),e=o.width,r=o.height,n=1600;if(e>n||r>n){let p=n/Math.max(e,r);e=Math.round(e*p),r=Math.round(r*p)}let l=document.createElement("canvas"),d=l.getContext("2d");if(!d)throw new Error("Compression impossible sur cet appareil.");for(let p=.82;p>=.45;p-=.12){l.width=e,l.height=r,d.drawImage(o,0,0,e,r);let w=await U(l,p);if(w.size<=1048576)return(h=o.close)==null||h.call(o),w}return e=Math.round(e*.7),r=Math.round(r*.7),l.width=e,l.height=r,d.drawImage(o,0,0,e,r),(m=o.close)==null||m.call(o),U(l,.55)}function V(t){return new Promise((o,e)=>{let r=URL.createObjectURL(t),n=new Image;n.onload=()=>{URL.revokeObjectURL(r),o(n)},n.onerror=()=>{URL.revokeObjectURL(r),e(new Error("Impossible de lire cette image."))},n.src=r})}function U(t,o){return new Promise((e,r)=>{t.toBlob(n=>n?e(n):r(new Error("Compression \xE9chou\xE9e.")),"image/jpeg",o)})}function B(t,o){let e=t.getContext("2d");if(!e)throw new Error("Canvas 2D unavailable");let r={product:null,image:null,text:"",fontFamily:"Inter, system-ui, sans-serif",x:.5,y:.82,zone:o},n=!1,l=()=>{let i=Math.min(window.devicePixelRatio||1,2),s=t.getBoundingClientRect(),L=Math.max(1,Math.round(s.width*i)),g=Math.max(1,Math.round(s.height*i));(t.width!==L||t.height!==g)&&(t.width=L,t.height=g),e.setTransform(i,0,0,i,0,0),e.clearRect(0,0,s.width,s.height);let k=e.createLinearGradient(0,0,0,s.height);k.addColorStop(0,"#fbfbfa"),k.addColorStop(1,"#eeeae4"),e.fillStyle=k,e.fillRect(0,0,s.width,s.height),r.product&&Q(e,r.product,s.width,s.height);let x=r.zone.x/100*s.width,u=r.zone.y/100*s.height,b=r.zone.w/100*s.width,f=r.zone.h/100*s.height;e.save(),r.zone.shape==="circle"?(e.beginPath(),e.arc(x,u,Math.min(b,f)/2,0,Math.PI*2),e.clip()):(F(e,x-b/2,u-f/2,b,f,12),e.clip()),r.image?ee(e,r.image,x-b/2,u-f/2,b,f):(e.fillStyle="rgba(225,29,72,0.18)",e.fillRect(x-b/2,u-f/2,b,f)),e.restore(),e.strokeStyle="rgba(255,255,255,0.7)",e.lineWidth=2,r.zone.shape==="circle"?(e.beginPath(),e.arc(x,u,Math.min(b,f)/2,0,Math.PI*2),e.stroke()):(F(e,x-b/2,u-f/2,b,f,12),e.stroke());let M=r.text.trim()||"Votre texte",z=!r.text.trim(),a=Math.max(20,s.width*.075);e.font=`700 ${a}px ${r.fontFamily}`,e.textAlign="center",e.textBaseline="middle",e.globalAlpha=z?.38:1,e.lineWidth=Math.max(2,a*.08),e.strokeStyle="rgba(0,0,0,.5)",e.fillStyle="#fff";let c=r.x*s.width,y=r.y*s.height;z||e.strokeText(M,c,y),e.fillText(M,c,y),e.globalAlpha=1},d=(i,s)=>{let L=t.getBoundingClientRect();return{x:q((i-L.left)/L.width),y:q((s-L.top)/L.height)}},h=(i,s)=>{n=!0,t.classList.add("is-drag"),Object.assign(r,d(i,s)),l()},m=(i,s)=>{n&&(Object.assign(r,d(i,s)),l())},p=()=>{n=!1,t.classList.remove("is-drag")},w=i=>{i.preventDefault(),h(i.clientX,i.clientY)},E=i=>m(i.clientX,i.clientY),v=i=>{let s=i.changedTouches[0];s&&(i.preventDefault(),h(s.clientX,s.clientY))},T=i=>{let s=i.changedTouches[0];s&&(i.preventDefault(),m(s.clientX,s.clientY))};return t.addEventListener("mousedown",w),window.addEventListener("mousemove",E),window.addEventListener("mouseup",p),t.addEventListener("touchstart",v,{passive:!1}),t.addEventListener("touchmove",T,{passive:!1}),t.addEventListener("touchend",p),t.addEventListener("touchcancel",p),window.addEventListener("resize",l),{state:r,draw:l,destroy(){t.removeEventListener("mousedown",w),window.removeEventListener("mousemove",E),window.removeEventListener("mouseup",p),t.removeEventListener("touchstart",v),t.removeEventListener("touchmove",T),t.removeEventListener("touchend",p),t.removeEventListener("touchcancel",p),window.removeEventListener("resize",l)},setProduct(i){r.product=i,l()},setImage(i){r.image=i,l()},setText(i){r.text=i,l()},setFont(i){r.fontFamily=i,l()},setZone(i){r.zone=i,l()}}}function Q(t,o,e,r){let n=o.width/o.height,l=e/r,d=e,h=r,m=0,p=0;n>l?(h=e/n,p=(r-h)/2):(d=r*n,m=(e-d)/2),t.drawImage(o,m,p,d,h)}function ee(t,o,e,r,n,l){let d=o.width/o.height,h=n/l,m=n,p=l,w=e,E=r;d>h?(m=l*d,w=e+(n-m)/2):(p=n/d,E=r+(l-p)/2),t.drawImage(o,w,E,m,p)}function F(t,o,e,r,n,l){let d=Math.min(l,r/2,n/2);t.beginPath(),t.moveTo(o+d,e),t.arcTo(o+r,e,o+r,e+n,d),t.arcTo(o+r,e+n,o,e+n,d),t.arcTo(o,e+n,o,e,d),t.arcTo(o,e,o+r,e,d),t.closePath()}function q(t){return Math.min(1,Math.max(0,t))}var D=`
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
`;var I=[{id:"sans",label:"Sans",family:"Inter, system-ui, sans-serif"},{id:"serif",label:"Serif",family:'Georgia, "Times New Roman", serif'},{id:"script",label:"Script",family:'"Segoe Script", "Palatino Linotype", cursive'}];var X=!1,te='<svg class="ch-drop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>';function N(t,o){let e=typeof t=="string"?document.querySelector(t):t;if(!e)throw new Error("Widget mount target not found");if(!o.apiKey)throw new Error("apiKey is required");let r=(o.apiBase||"http://localhost:4000").replace(/\/$/,"");oe(),e.innerHTML="";let n=re("div","ch-root");o.brandColor&&n.style.setProperty("--ch-accent",o.brandColor),n.innerHTML=`
    <div class="ch-card">
      <header class="ch-head">
        <h2>Personnalisez votre produit</h2>
        <p>Ajoutez votre photo et votre texte. Nous nous occupons du reste.</p>
      </header>
      <div class="ch-layout">
        <div class="ch-preview-wrap">
          <canvas aria-label="Aper\xE7u en direct"></canvas>
          <p class="ch-preview-hint">Glissez le texte avec le doigt ou la souris</p>
        </div>
        <form class="ch-controls">
          <div class="ch-drop" data-drop>
            <input class="ch-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
            ${te}
            <div class="ch-thumb"><img alt="Aper\xE7u photo" /><button type="button" class="ch-thumb-x" data-clear aria-label="Supprimer la photo">\xD7</button></div>
            <div class="ch-drop-copy">
              <strong data-drop-title>Glissez votre photo ici</strong>
              <span>ou cliquez pour parcourir \xB7 JPG, PNG, WebP</span>
            </div>
          </div>
          <p class="ch-error" data-upload-error></p>
          <div class="ch-field">
            <input class="ch-input" id="ch-text" maxlength="${30}" placeholder=" " autocomplete="off" />
            <label for="ch-text">Votre texte</label>
            <span class="ch-count" data-count>0/${30}</span>
          </div>
          <div class="ch-fonts" role="group" aria-label="Police">
            ${I.map((a,c)=>`<button type="button" class="ch-font${c===0?" is-on":""}" data-id="${a.id}" style="font-family:${a.family}">${a.label}</button>`).join("")}
          </div>
          <button type="submit" class="ch-cta" data-cart>
            <span class="ch-cta-idle">Ajouter au panier</span>
            <span class="ch-cta-load"><span class="ch-spin"></span> Enregistrement...</span>
            <span class="ch-cta-ok">\u2713 Ajout\xE9 !</span>
          </button>
          <p class="ch-status" data-status></p>
        </form>
      </div>
    </div>
  `,e.appendChild(n);let l=n.querySelector("canvas"),d=n.querySelector(".ch-file"),h=n.querySelector("#ch-text"),m=n.querySelector("[data-status]"),p=n.querySelector("[data-upload-error]"),w=n.querySelector("form"),E=n.querySelector("[data-cart]"),v=n.querySelector("[data-drop]"),T=n.querySelector("[data-drop-title]"),i=n.querySelector(".ch-thumb img"),s=n.querySelector("[data-count]"),L={x:Number(o.overlayX)||50,y:Number(o.overlayY)||42,w:Number(o.overlayW)||28,h:Number(o.overlayH)||28,shape:o.overlayShape==="rect"?"rect":"circle"},g=B(l,L);if(o.productImage){let a=new Image;a.onload=()=>g.setProduct(a),a.src=o.productImage}g.draw();let k=I[0],x=null,u="",b=()=>{s.textContent=`${h.value.length}/${30}`},f=a=>{E.classList.remove("is-load","is-ok"),a&&E.classList.add(`is-${a}`),E.disabled=a==="load"},M=()=>{u&&URL.revokeObjectURL(u),u="",x=null,d.value="",i.removeAttribute("src"),v.classList.remove("is-filled"),T.textContent="Glissez votre photo ici",g.setImage(null)},z=async a=>{p.textContent="";try{C(a);let c=await $(a);x=c,u&&URL.revokeObjectURL(u),u=URL.createObjectURL(c);let y=new Image;y.onload=()=>g.setImage(y),y.src=u,i.src=u,v.classList.add("is-filled"),T.textContent="Photo ajout\xE9e"}catch(c){M(),p.textContent=c instanceof Error?c.message:"Image invalide."}};return v.addEventListener("click",a=>{a.target.closest("[data-clear]")||d.click()}),n.querySelector("[data-clear]").addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),M()}),["dragenter","dragover"].forEach(a=>{v.addEventListener(a,c=>{c.preventDefault(),v.classList.add("is-over")})}),["dragleave","drop"].forEach(a=>{v.addEventListener(a,c=>{c.preventDefault(),v.classList.remove("is-over")})}),v.addEventListener("drop",a=>{var y,H;let c=(H=(y=a.dataTransfer)==null?void 0:y.files)==null?void 0:H[0];c&&z(c)}),d.addEventListener("change",()=>{var c;let a=(c=d.files)==null?void 0:c[0];a&&z(a)}),h.addEventListener("input",()=>{h.value.length>30&&(h.value=h.value.slice(0,30)),b(),g.setText(h.value)}),n.querySelectorAll(".ch-font").forEach(a=>{a.addEventListener("click",()=>{n.querySelectorAll(".ch-font").forEach(c=>c.classList.remove("is-on")),a.classList.add("is-on"),k=I.find(c=>c.id===a.dataset.id)||I[0],g.setFont(k.family)})}),w.addEventListener("submit",async a=>{if(a.preventDefault(),!x){p.textContent="Ajoutez une photo pour continuer.";return}f("load"),j(m,"","");try{let c=await O(r,o.apiKey,x),y=await R(r,o.apiKey,{productId:o.productId,productTitle:o.productTitle,customerText:h.value.trim(),font:k.family,assetIds:[c.id],extra:{imageUrl:c.url,textX:g.state.x,textY:g.state.y}});f("ok"),j(m,"Personnalisation enregistr\xE9e.","ok"),n.dispatchEvent(new CustomEvent("ch:added",{bubbles:!0,detail:{asset:c,customization:y}})),window.setTimeout(()=>f(""),2200)}catch(c){f(""),j(m,c instanceof Error?c.message:"Envoi impossible.","err")}}),{destroy(){g.destroy(),u&&URL.revokeObjectURL(u),e.innerHTML=""}}}function oe(){if(X)return;let t=document.createElement("style");t.textContent=D,document.head.appendChild(t),X=!0}function re(t,o){let e=document.createElement(t);return e.className=o,e}function j(t,o,e){t.className=`ch-status${e?" "+e:""}`,t.textContent=o}return Z(ne);})();
