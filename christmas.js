/* STELLARS — Christmas Under the Stars. Vanilla JS, additive and safe for existing app logic. */
(() => {
 "use strict";
 const root=document.documentElement, body=document.body;
 if(!body || body.dataset.xmasLayerReady==="1") return;
 body.dataset.xmasLayerReady="1";
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const mobile=window.matchMedia("(max-width: 600px)").matches;
 const legacySheets=[...document.querySelectorAll('link[rel="stylesheet"][href*="christmas-theme.css"]')];
 const KEY="stellars-christmas-theme-v2";
 let enabled=true;
 try{enabled=localStorage.getItem(KEY)!=="off"}catch(_){}
 const setEnabled=value=>{
   enabled=!!value;root.classList.toggle("xmas-theme-off",!enabled);
   legacySheets.forEach(link=>{link.disabled=!enabled});
   toggle.setAttribute("aria-pressed",String(enabled));
   toggle.textContent=enabled?"🎄 Tema Natal: ON":"🎄 Tema Natal: OFF";
   try{localStorage.setItem(KEY,enabled?"on":"off")}catch(_){}
   snow.hidden=!enabled;
 };
 const toggle=document.createElement("button");
 toggle.type="button";toggle.className="xmas-theme-toggle";toggle.setAttribute("aria-label","Toggle Christmas theme");toggle.addEventListener("click",()=>setEnabled(!enabled));
 document.body.appendChild(toggle);
 const snow=document.createElement("div");snow.className="xmas-snow-layer";snow.setAttribute("aria-hidden","true");document.body.appendChild(snow);
 const seed=Math.random;
 const count=reduced?0:(mobile?18:42);
 const glyphs=["❄","✦","❅"];
 for(let i=0;i<count;i++){
   const f=document.createElement("span");f.className="xmas-flake";f.textContent=glyphs[i%glyphs.length];
   f.style.setProperty("--x",(seed()*100)+"vw");f.style.setProperty("--size",(8+seed()*10)+"px");
   f.style.setProperty("--alpha",(.32+seed()*.56).toFixed(2));f.style.setProperty("--duration",(9+seed()*13)+"s");
   f.style.setProperty("--delay",(-seed()*22)+"s");f.style.setProperty("--drift",(-35+seed()*70)+"px");snow.appendChild(f);
 }
 const header=document.querySelector(".site-header,.academic-header,.world-header,header");
 if(header){
   const wire=document.createElement("div");wire.className="xmas-fairy-wire";wire.setAttribute("aria-hidden","true");
   const colors=["#d94b59","#ffd779","#42b883","#fffaf0"];
   for(let i=0;i<15;i++){const bulb=document.createElement("i");bulb.style.setProperty("--bulb",colors[i%colors.length]);bulb.style.animationDelay=(-Math.random()*2)+"s";wire.appendChild(bulb)}
   header.appendChild(wire);
 }
 const logo=document.querySelector(".site-header .logo,.academic-brand,.world-brand,.logo");
 if(logo && getComputedStyle(logo).position==="static")logo.style.position="relative";
 if(logo && !logo.querySelector(".xmas-santa-hat")){const hat=document.createElement("span");hat.className="xmas-santa-hat";hat.setAttribute("aria-hidden","true");logo.appendChild(hat)}
 document.querySelectorAll(".site-header,.academic-header,.world-header").forEach(el=>el.classList.add("xmas-themed-card"));
 document.querySelectorAll(".quick-access-card,.pulse-home-shell,.library-access-card,.memory-card,.crew-card,.crewmate-card,.lecturer-card,.academic-result-card,.radio-song-card,.birthday-person-card,.study-folder-card,.suggestion-card,.tapin-reminder-card,.panel").forEach(el=>el.classList.add("xmas-themed-card"));
 const burst=(x,y)=>{
   if(!enabled||reduced)return;
   for(let i=0;i<7;i++){const p=document.createElement("span");p.className="xmas-confetti";p.textContent=["✦","❄","★","•"][i%4];p.style.left=x+"px";p.style.top=y+"px";p.style.setProperty("--dx",(Math.random()*110-55)+"px");p.style.setProperty("--dy",(Math.random()*-100-15)+"px");document.body.appendChild(p);p.addEventListener("animationend",()=>p.remove(),{once:true})}
 };
 document.addEventListener("click",e=>{
   if(!enabled)return;
   const target=e.target.closest("button,a,[role=button]");
   if(target && !target.classList.contains("xmas-theme-toggle"))burst(e.clientX,e.clientY);
 });
 let logoClicks=0,logoTimer;
 if(logo){logo.addEventListener("click",()=>{if(!enabled)return;logoClicks++;clearTimeout(logoTimer);logoTimer=setTimeout(()=>logoClicks=0,1800);if(logoClicks>=5){logoClicks=0;const rocket=document.createElement("span");rocket.className="xmas-rocket-trail";rocket.textContent="🎅🛷";document.body.appendChild(rocket);rocket.addEventListener("animationend",()=>rocket.remove(),{once:true});}})}
 if(!reduced&&!mobile){
   let last=0;document.addEventListener("pointermove",e=>{if(!enabled||performance.now()-last<90)return;last=performance.now();const s=document.createElement("span");s.className="xmas-cursor-spark";s.textContent=Math.random()>.5?"✦":"❄";s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";document.body.appendChild(s);s.addEventListener("animationend",()=>s.remove(),{once:true})},{passive:true});
 }
 document.addEventListener("keydown",e=>{
   if(!enabled||reduced)return;
   if(e.key==="*" || e.key.toLowerCase()==="p"){root.classList.add("xmas-party");setTimeout(()=>root.classList.remove("xmas-party"),5000)}
 });
 setEnabled(enabled);
})();
