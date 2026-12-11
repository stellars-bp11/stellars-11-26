/* STELLARS Christmas details — decorations are attached to page elements, not the viewport. */
(() => {
"use strict";
const body=document.body;
if(!body||body.dataset.christmasDecorReady==="1")return;
body.dataset.christmasDecorReady="1";
const themeUrl="christmas-theme.css?v=20261211-smooth-v3";
const oldTheme=document.querySelector('link[href*="christmas-theme.css"]');
if(oldTheme)oldTheme.href=themeUrl;else{const link=document.createElement("link");link.rel="stylesheet";link.href=themeUrl;document.head.appendChild(link)}
const page=body.dataset.christmasPage||"home";
const configs={
home:{heroes:["header"],cards:[".quick-access-card",".accountings .item",".birthday-home-section"]},
library:{heroes:[".library-hero"],cards:[".library-access-card",".memory-card"]},
crewmates:{heroes:[".library-hero"],cards:[".crew-card",".crewmate-card"]},
lecturers:{heroes:[".lecturers-hero"],cards:[".featured-lecturer",".lecturer-card"]},
academic:{heroes:[".academic-access-card",".academic-grade-card"],cards:[".academic-result-card",".admin-module-card"]},
world:{heroes:[".world-header",".world-intro"],cards:[".panel",".task-panel",".places-panel"]},
radio:{heroes:[".radio-hero"],cards:[".radio-share-card",".radio-song-card"]},
birthday:{heroes:[".birthday-hero"],cards:[".birthday-person-card",".birthday-preview-card"]},
study:{heroes:[".study-hero"],cards:[".study-panel",".study-folder-card"]},
letters:{heroes:[".letters-hero"],cards:[".letters-compose-section",".letters-card",".private-mail-card"]},
suggestion:{heroes:[".suggestion-hero"],cards:[".suggestion-panel",".suggestion-card"]},
eilien:{heroes:["#memoryBookSpread","#pageTitle"],cards:["#birthdayFlow","#giftBoxArt",".memory-page",".challenge-step"]},
admin:{heroes:[".panel"],cards:[".panel",".actions"]},
hub:{heroes:["body"],cards:[]}
};
const config=configs[page]||configs.home;
const header=document.querySelector(".site-header,.academic-header,.world-header,header");
if(header&&!header.querySelector(".st-christmas-lights")){
header.classList.add("st-christmas-header");
const lights=document.createElement("div");lights.className="st-christmas-lights";lights.setAttribute("aria-hidden","true");
const colors=["#d52f46","#e9c46c","#238653","#fff1d0"];
for(let i=0;i<17;i++){const bulb=document.createElement("span");bulb.className="st-christmas-bulb";bulb.style.left=(2+i*5.9)+"%";bulb.style.setProperty("--bulb-color",colors[i%colors.length]);bulb.style.animationDelay=(-(i%6)*.37)+"s";lights.appendChild(bulb)}
header.appendChild(lights)
}
const heroes=["santa.svg","reindeer.svg","tree.svg","star.svg","candy-cane.svg","gift.svg"];
const cards=["gift.svg","candy-cane.svg","star.svg","scarf.svg","tree.svg"];
const addSticker=(target,file,position,size)=>{
if(!target||target.querySelector(":scope > .st-christmas-box-ornaments"))return;
target.classList.add("st-christmas-decorated");
const layer=document.createElement("span");layer.className="st-christmas-box-ornaments";layer.setAttribute("aria-hidden","true");
const img=document.createElement("img");img.className="st-christmas-sticker "+position+(size>38?" hero-ornament":"");img.src="assets/christmas/"+file;img.alt="";img.draggable=false;img.loading="lazy";img.style.setProperty("--sticker-size",size+"px");layer.appendChild(img);target.appendChild(layer)
};
const heroTargets=[];
(config.heroes||[]).forEach(sel=>document.querySelectorAll(sel).forEach(el=>{if(!heroTargets.includes(el))heroTargets.push(el)}));
heroTargets.slice(0,2).forEach((el,i)=>{addSticker(el,heroes[(i*2)%heroes.length],"top-right",50);addSticker(el,heroes[(i*2+1)%heroes.length],"bottom-left",38)});
const cardTargets=[];
(config.cards||[]).forEach(sel=>document.querySelectorAll(sel).forEach(el=>{if(!cardTargets.includes(el))cardTargets.push(el)}));
cardTargets.slice(0,12).forEach((el,i)=>{if(el.classList.contains("birthday-home-section"))return;addSticker(el,cards[i%cards.length],i%2?"bottom-right":"top-right",i%3===0?32:27)});

const snow=document.createElement("div");snow.className="st-christmas-snowfield";snow.setAttribute("aria-hidden","true");body.appendChild(snow);
const refreshHeight=()=>{snow.style.height=Math.max(body.scrollHeight,document.documentElement.scrollHeight,window.innerHeight)+"px"};
refreshHeight();
if("ResizeObserver"in window){const observer=new ResizeObserver(refreshHeight);observer.observe(body)}
window.addEventListener("load",refreshHeight,{once:true});window.addEventListener("resize",refreshHeight,{passive:true});
let seed=37;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const count=Math.min(42,Math.max(22,Math.round(snow.offsetHeight/145)));
for(let i=0;i<count;i++){
const flake=document.createElement("span");flake.className="st-christmas-flake"+(i%4===0?" dot":"");flake.textContent=i%4===0?"·":"❄";
flake.style.setProperty("--flake-left",random()*98+"%");flake.style.setProperty("--flake-top",random()*96+"%");flake.style.setProperty("--flake-size",7+random()*7+"px");flake.style.setProperty("--flake-duration",13+random()*9+"s");flake.style.setProperty("--flake-delay",-random()*18+"s");flake.style.setProperty("--flake-drift",(random()*66-33)+"px");flake.style.setProperty("--flake-fall",240+random()*180+"px");snow.appendChild(flake)
}
})();