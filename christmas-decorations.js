/* STELLARS Christmas decor v4 — curated, small ornaments inside page sections. */
(() => {
"use strict";
const body=document.body;
if(!body||body.dataset.christmasDecorReady==="v4")return;
body.dataset.christmasDecorReady="v4";
const themeUrl="christmas-theme.css?v=20261211-solid-v5";
const themeLink=document.querySelector('link[href*="christmas-theme.css"]');
if(themeLink)themeLink.href=themeUrl;
else{const link=document.createElement("link");link.rel="stylesheet";link.href=themeUrl;document.head.appendChild(link)}
const page=body.dataset.christmasPage||"home";
const config={
home:{hero:[".home-hero"],cards:[".pulse-home-shell",".quick-access-card"]},
library:{hero:[".library-hero"],cards:[".library-access-card",".memory-card"]},
crewmates:{hero:[".library-hero"],cards:[".crew-card",".crewmate-card"]},
lecturers:{hero:[".lecturers-hero"],cards:[".featured-lecturer",".lecturer-card"]},
academic:{hero:[".academic-access-card",".academic-grade-card"],cards:[".academic-result-card",".admin-module-card"]},
world:{hero:[".world-header",".world-intro"],cards:[".panel",".task-panel",".places-panel"]},
radio:{hero:[".radio-hero"],cards:[".radio-share-card",".radio-song-card"]},
birthday:{hero:[".birthday-hero"],cards:[".birthday-person-card",".birthday-preview-card"]},
study:{hero:[".study-hero"],cards:[".study-panel",".study-folder-card"]},
letters:{hero:[".letters-hero"],cards:[".letters-compose-section",".letters-card",".private-mail-card"]},
suggestion:{hero:[".suggestion-hero"],cards:[".suggestion-panel",".suggestion-card"]},
eilien:{hero:["#memoryBookSpread","#pageTitle"],cards:["#birthdayFlow","#giftBoxArt",".memory-page",".challenge-step"]},
admin:{hero:[".panel"],cards:[".panel",".actions"]},
hub:{hero:["body"],cards:[]}
}[page]||{hero:["header"],cards:[".quick-access-card"]};

const header=document.querySelector(".site-header,.academic-header,.world-header,header");
if(header&&!header.querySelector(".st-christmas-lights")){
 header.classList.add("st-christmas-header");
 const wire=document.createElement("div");wire.className="st-christmas-lights";wire.setAttribute("aria-hidden","true");
 const colors=["#b92f43","#e9c46c","#218451","#fff2d8"];
 for(let i=0;i<13;i++){
  const bulb=document.createElement("span");bulb.className="st-christmas-bulb";
  bulb.style.left=(3+i*7.8)+"%";bulb.style.setProperty("--bulb-color",colors[i%colors.length]);
  bulb.style.animationDelay=(-(i%5)*.43)+"s";wire.appendChild(bulb)
 }
 header.appendChild(wire)
}

const addSticker=(el,file,position,size)=>{
 if(!el||el.querySelector(":scope > .st-christmas-sticker"))return false;
 el.classList.add("st-christmas-decorated");
 const img=document.createElement("img");img.className="st-christmas-sticker "+position;
 img.src="assets/christmas/"+file;img.alt="";img.draggable=false;img.loading="lazy";
 img.style.setProperty("--sticker-size",size+"px");
 img.setAttribute("aria-hidden","true");el.appendChild(img);return true
};
const heroFiles=["santa.svg","reindeer.svg","tree.svg","star.svg","candy-cane.svg","gift.svg"];
let heroCount=0;
for(const selector of config.hero){
 for(const el of document.querySelectorAll(selector)){
  if(heroCount>=2)break;
  const f=heroFiles[heroCount%heroFiles.length];
  addSticker(el,f,heroCount%2?"bottom-right":"top-right",heroCount===0?48:40);
  heroCount++
 }
 if(heroCount>=2)break
}

const cardFiles=["gift.svg","candy-cane.svg","star.svg","scarf.svg","tree.svg","reindeer.svg"];
let cardCount=0;
const decorateCards=()=>{
 for(const selector of config.cards){
  for(const el of document.querySelectorAll(selector)){
   if(cardCount>=3)return;
   if(el.querySelector(":scope > .st-christmas-sticker"))continue;
   if(addSticker(el,cardFiles[cardCount%cardFiles.length],cardCount%2?"bottom-right":"top-right",30))cardCount++
  }
  if(cardCount>=3)return
 }
};
decorateCards();
if("MutationObserver"in window){
 const watcher=new MutationObserver(()=>{if(cardCount<3)decorateCards();else watcher.disconnect()});
 watcher.observe(body,{childList:true,subtree:true});
}

const snow=document.createElement("div");snow.className="st-christmas-snowfield";snow.setAttribute("aria-hidden","true");body.appendChild(snow);
const setSnowHeight=()=>{snow.style.height=Math.max(body.scrollHeight,document.documentElement.scrollHeight,window.innerHeight)+"px"};
setSnowHeight();
if("ResizeObserver"in window){const resizeObserver=new ResizeObserver(setSnowHeight);resizeObserver.observe(body)}
window.addEventListener("load",setSnowHeight,{once:true});
window.addEventListener("resize",setSnowHeight,{passive:true});
let seed=37;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const count=Math.min(32,Math.max(17,Math.round(snow.offsetHeight/193)));
for(let i=0;i<count;i++){
 const flake=document.createElement("span");flake.className="st-christmas-flake";flake.textContent="❄";
 flake.style.setProperty("--flake-left",random()*98+"%");
 flake.style.setProperty("--flake-top",random()*96+"%");
 flake.style.setProperty("--flake-size",7+random()*7+"px");
 flake.style.setProperty("--flake-duration",13+random()*9+"s");
 flake.style.setProperty("--flake-delay",-random()*18+"s");
 flake.style.setProperty("--flake-drift",(random()*66-33)+"px");
 flake.style.setProperty("--flake-fall",240+random()*180+"px");
 snow.appendChild(flake)
}
})();