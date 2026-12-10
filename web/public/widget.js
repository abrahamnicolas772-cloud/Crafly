"use strict";var CustomizationHub=(()=>{var C=Object.defineProperty;var K=Object.getOwnPropertyDescriptor;var _=Object.getOwnPropertyNames;var Z=Object.prototype.hasOwnProperty;var J=(r,t)=>{for(var e in t)C(r,e,{get:t[e],enumerable:!0})},V=(r,t,e,o)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of _(t))!Z.call(r,n)&&n!==e&&C(r,n,{get:()=>t[n],enumerable:!(o=K(t,n))||o.enumerable});return r};var Q=r=>V(C({},"__esModule",{value:!0}),r);var se={};J(se,{mount:()=>H});async function A(r,t,e,o){let n=new FormData;n.set("file",o,"photo.jpg"),n.set("kind","original");let s=await fetch(`${r}/v1/uploads?tenantId=${encodeURIComponent(e)}`,{method:"POST",headers:{"X-Api-Key":t},body:n});if(!s.ok)throw new Error(await U(s));return await s.json()}async function O(r,t,e,o){let n=await fetch(`${r}/v1/customizations?tenantId=${encodeURIComponent(e)}`,{method:"POST",headers:{"Content-Type":"application/json","X-Api-Key":t},body:JSON.stringify(o)});if(!n.ok)throw new Error(await U(n));return n.json()}async function U(r){var t;try{return((t=(await r.json()).error)==null?void 0:t.message)||`HTTP ${r.status}`}catch{return`HTTP ${r.status}`}}var ee=["image/jpeg","image/png","image/webp","image/gif"];function P(r){if(!ee.includes(r.type)&&!/\.(jpe?g|png|webp|gif)$/i.test(r.name))throw new Error("Format non support\xE9. Utilisez JPG, PNG, WebP ou GIF.");if(r.size>12582912)throw new Error("Image trop lourde. Maximum 12 Mo.")}async function $(r){var h,m;P(r);let t=await te(r),e=t.width,o=t.height,n=1600;if(e>n||o>n){let p=n/Math.max(e,o);e=Math.round(e*p),o=Math.round(o*p)}let s=document.createElement("canvas"),d=s.getContext("2d");if(!d)throw new Error("Compression impossible sur cet appareil.");for(let p=.82;p>=.45;p-=.12){s.width=e,s.height=o,d.drawImage(t,0,0,e,o);let y=await B(s,p);if(y.size<=1048576)return(h=t.close)==null||h.call(t),y}return e=Math.round(e*.7),o=Math.round(o*.7),s.width=e,s.height=o,d.drawImage(t,0,0,e,o),(m=t.close)==null||m.call(t),B(s,.55)}function te(r){return new Promise((t,e)=>{let o=URL.createObjectURL(r),n=new Image;n.onload=()=>{URL.revokeObjectURL(o),t(n)},n.onerror=()=>{URL.revokeObjectURL(o),e(new Error("Impossible de lire cette image."))},n.src=o})}function B(r,t){return new Promise((e,o)=>{r.toBlob(n=>n?e(n):o(new Error("Compression \xE9chou\xE9e.")),"image/jpeg",t)})}function D(r,t){let e=r.getContext("2d");if(!e)throw new Error("Canvas 2D unavailable");let o={product:null,image:null,text:"",fontFamily:"Inter, system-ui, sans-serif",x:.5,y:.82,zone:t},n=!1,s=()=>{let i=Math.min(window.devicePixelRatio||1,2),c=r.getBoundingClientRect(),L=Math.max(1,Math.round(c.width*i)),g=Math.max(1,Math.round(c.height*i));(r.width!==L||r.height!==g)&&(r.width=L,r.height=g),e.setTransform(i,0,0,i,0,0),e.clearRect(0,0,c.width,c.height);let k=e.createLinearGradient(0,0,0,c.height);k.addColorStop(0,"#fbfbfa"),k.addColorStop(1,"#eeeae4"),e.fillStyle=k,e.fillRect(0,0,c.width,c.height),o.product&&re(e,o.product,c.width,c.height);let x=o.zone.x/100*c.width,u=o.zone.y/100*c.height,b=o.zone.w/100*c.width,f=o.zone.h/100*c.height;e.save(),o.zone.shape==="circle"?(e.beginPath(),e.arc(x,u,Math.min(b,f)/2,0,Math.PI*2),e.clip()):(q(e,x-b/2,u-f/2,b,f,12),e.clip()),o.image?oe(e,o.image,x-b/2,u-f/2,b,f):(e.fillStyle="rgba(225,29,72,0.18)",e.fillRect(x-b/2,u-f/2,b,f)),e.restore(),e.strokeStyle="rgba(255,255,255,0.7)",e.lineWidth=2,o.zone.shape==="circle"?(e.beginPath(),e.arc(x,u,Math.min(b,f)/2,0,Math.PI*2),e.stroke()):(q(e,x-b/2,u-f/2,b,f,12),e.stroke());let M=o.text.trim()||"Votre texte",I=!o.text.trim(),a=Math.max(20,c.width*.075);e.font=`700 ${a}px ${o.fontFamily}`,e.textAlign="center",e.textBaseline="middle",e.globalAlpha=I?.38:1,e.lineWidth=Math.max(2,a*.08),e.strokeStyle="rgba(0,0,0,.5)",e.fillStyle="#fff";let l=o.x*c.width,w=o.y*c.height;I||e.strokeText(M,l,w),e.fillText(M,l,w),e.globalAlpha=1},d=(i,c)=>{let L=r.getBoundingClientRect();return{x:F((i-L.left)/L.width),y:F((c-L.top)/L.height)}},h=(i,c)=>{n=!0,r.classList.add("is-drag"),Object.assign(o,d(i,c)),s()},m=(i,c)=>{n&&(Object.assign(o,d(i,c)),s())},p=()=>{n=!1,r.classList.remove("is-drag")},y=i=>{i.preventDefault(),h(i.clientX,i.clientY)},E=i=>m(i.clientX,i.clientY),v=i=>{let c=i.changedTouches[0];c&&(i.preventDefault(),h(c.clientX,c.clientY))},T=i=>{let c=i.changedTouches[0];c&&(i.preventDefault(),m(c.clientX,c.clientY))};return r.addEventListener("mousedown",y),window.addEventListener("mousemove",E),window.addEventListener("mouseup",p),r.addEventListener("touchstart",v,{passive:!1}),r.addEventListener("touchmove",T,{passive:!1}),r.addEventListener("touchend",p),r.addEventListener("touchcancel",p),window.addEventListener("resize",s),{state:o,draw:s,destroy(){r.removeEventListener("mousedown",y),window.removeEventListener("mousemove",E),window.removeEventListener("mouseup",p),r.removeEventListener("touchstart",v),r.removeEventListener("touchmove",T),r.removeEventListener("touchend",p),r.removeEventListener("touchcancel",p),window.removeEventListener("resize",s)},setProduct(i){o.product=i,s()},setImage(i){o.image=i,s()},setText(i){o.text=i,s()},setFont(i){o.fontFamily=i,s()},setZone(i){o.zone=i,s()}}}function re(r,t,e,o){let n=t.width/t.height,s=e/o,d=e,h=o,m=0,p=0;n>s?(h=e/n,p=(o-h)/2):(d=o*n,m=(e-d)/2),r.drawImage(t,m,p,d,h)}function oe(r,t,e,o,n,s){let d=t.width/t.height,h=n/s,m=n,p=s,y=e,E=o;d>h?(m=s*d,y=e+(n-m)/2):(p=n/d,E=o+(s-p)/2),r.drawImage(t,y,E,m,p)}function q(r,t,e,o,n,s){let d=Math.min(s,o/2,n/2);r.beginPath(),r.moveTo(t+d,e),r.arcTo(t+o,e,t+o,e+n,d),r.arcTo(t+o,e+n,t,e+n,d),r.arcTo(t,e+n,t,e,d),r.arcTo(t,e,t+o,e,d),r.closePath()}function F(r){return Math.min(1,Math.max(0,r))}var X=`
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
`;var S=[{id:"sans",label:"Sans",family:"Inter, system-ui, sans-serif"},{id:"serif",label:"Serif",family:'Georgia, "Times New Roman", serif'},{id:"script",label:"Script",family:'"Segoe Script", "Palatino Linotype", cursive'}];var N=!1,ne='<svg class="ch-drop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>';function H(r,t){let e=typeof r=="string"?document.querySelector(r):r;if(!e)throw new Error("Widget mount target not found");if(!t.apiKey)throw new Error("apiKey is required");if(!t.tenantId)throw new Error("tenantId is required");if(!t.apiBase)throw new Error("apiBase is required. Add data-api-base to the widget script.");let o=t.apiBase.replace(/\/$/,"");ae(),e.innerHTML="";let n=ie("div","ch-root");t.brandColor&&n.style.setProperty("--ch-accent",t.brandColor),n.innerHTML=`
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
            ${ne}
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
            ${S.map((a,l)=>`<button type="button" class="ch-font${l===0?" is-on":""}" data-id="${a.id}" style="font-family:${a.family}">${a.label}</button>`).join("")}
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
  `,e.appendChild(n);let s=n.querySelector("canvas"),d=n.querySelector(".ch-file"),h=n.querySelector("#ch-text"),m=n.querySelector("[data-status]"),p=n.querySelector("[data-upload-error]"),y=n.querySelector("form"),E=n.querySelector("[data-cart]"),v=n.querySelector("[data-drop]"),T=n.querySelector("[data-drop-title]"),i=n.querySelector(".ch-thumb img"),c=n.querySelector("[data-count]"),L={x:Number(t.overlayX)||50,y:Number(t.overlayY)||42,w:Number(t.overlayW)||28,h:Number(t.overlayH)||28,shape:t.overlayShape==="rect"?"rect":"circle"},g=D(s,L);if(t.productImage){let a=new Image;a.onload=()=>g.setProduct(a),a.src=t.productImage}g.draw();let k=S[0],x=null,u="",b=()=>{c.textContent=`${h.value.length}/${30}`},f=a=>{E.classList.remove("is-load","is-ok"),a&&E.classList.add(`is-${a}`),E.disabled=a==="load"},M=()=>{u&&URL.revokeObjectURL(u),u="",x=null,d.value="",i.removeAttribute("src"),v.classList.remove("is-filled"),T.textContent="Glissez votre photo ici",g.setImage(null)},I=async a=>{p.textContent="";try{P(a);let l=await $(a);x=l,u&&URL.revokeObjectURL(u),u=URL.createObjectURL(l);let w=new Image;w.onload=()=>g.setImage(w),w.src=u,i.src=u,v.classList.add("is-filled"),T.textContent="Photo ajout\xE9e"}catch(l){M(),p.textContent=l instanceof Error?l.message:"Image invalide."}};return v.addEventListener("click",a=>{a.target.closest("[data-clear]")||d.click()}),n.querySelector("[data-clear]").addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),M()}),["dragenter","dragover"].forEach(a=>{v.addEventListener(a,l=>{l.preventDefault(),v.classList.add("is-over")})}),["dragleave","drop"].forEach(a=>{v.addEventListener(a,l=>{l.preventDefault(),v.classList.remove("is-over")})}),v.addEventListener("drop",a=>{var w,R;let l=(R=(w=a.dataTransfer)==null?void 0:w.files)==null?void 0:R[0];l&&I(l)}),d.addEventListener("change",()=>{var l;let a=(l=d.files)==null?void 0:l[0];a&&I(a)}),h.addEventListener("input",()=>{h.value.length>30&&(h.value=h.value.slice(0,30)),b(),g.setText(h.value)}),n.querySelectorAll(".ch-font").forEach(a=>{a.addEventListener("click",()=>{n.querySelectorAll(".ch-font").forEach(l=>l.classList.remove("is-on")),a.classList.add("is-on"),k=S.find(l=>l.id===a.dataset.id)||S[0],g.setFont(k.family)})}),y.addEventListener("submit",async a=>{if(a.preventDefault(),!x){p.textContent="Ajoutez une photo pour continuer.";return}f("load"),j(m,"","");try{let l=await A(o,t.apiKey,t.tenantId,x),w=await O(o,t.apiKey,t.tenantId,{productId:t.productId,productTitle:t.productTitle,customerText:h.value.trim(),font:k.family,assetIds:[l.id],extra:{imageUrl:l.url,textX:g.state.x,textY:g.state.y}});f("ok"),j(m,"Personnalisation enregistr\xE9e.","ok"),n.dispatchEvent(new CustomEvent("ch:added",{bubbles:!0,detail:{asset:l,customization:w}})),window.setTimeout(()=>f(""),2200)}catch(l){f(""),j(m,l instanceof Error?l.message:"Envoi impossible.","err")}}),{destroy(){g.destroy(),u&&URL.revokeObjectURL(u),e.innerHTML=""}}}function ae(){if(N)return;let r=document.createElement("style");r.textContent=X,document.head.appendChild(r),N=!0}function ie(r,t){let e=document.createElement(r);return e.className=t,e}function j(r,t,e){r.className=`ch-status${e?" "+e:""}`,r.textContent=t}var Y,W,G;if(typeof document!="undefined"&&document.currentScript instanceof HTMLScriptElement){let r=document.currentScript,t=document.createElement("div");t.className="customifypro-widget-mount",r.insertAdjacentElement("afterend",t);try{H(t,{apiBase:(Y=r.dataset.apiBase)!=null?Y:"",apiKey:(W=r.dataset.key)!=null?W:"",tenantId:(G=r.dataset.tenant)!=null?G:"",productId:r.dataset.productId,productTitle:r.dataset.productTitle,brandColor:r.dataset.color})}catch(e){t.textContent=e instanceof Error?e.message:"CustomifyPro could not load the widget.",t.setAttribute("role","alert")}}return Q(se);})();
