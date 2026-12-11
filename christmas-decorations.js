/* STELLARS Christmas experience v6 — snow controls, WHAM! player and unlockable tree gift. */
(() => {
"use strict";
const body=document.body;
if(!body||body.dataset.christmasDecorReady==="v6")return;
body.dataset.christmasDecorReady="v6";
const themeUrl="christmas-theme.css?v=20261211-solid-v6";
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
 img.style.setProperty("--sticker-size",size+"px");img.setAttribute("aria-hidden","true");el.appendChild(img);return true
};
const heroFiles=["santa.svg","reindeer.svg","tree.svg","star.svg","candy-cane.svg","gift.svg"];
let heroCount=0;
for(const selector of config.hero){
 for(const el of document.querySelectorAll(selector)){
  if(heroCount>=2)break;
  addSticker(el,heroFiles[heroCount%heroFiles.length],heroCount%2?"bottom-right":"top-right",heroCount===0?48:40);heroCount++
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
 watcher.observe(body,{childList:true,subtree:true})
}

/* Restore the denser original snowfall, but keep flakes small and translucent. */
const snow=document.createElement("div");snow.className="st-christmas-snowfield";snow.setAttribute("aria-hidden","true");body.appendChild(snow);
const setSnowHeight=()=>{snow.style.height=Math.max(body.scrollHeight,document.documentElement.scrollHeight,window.innerHeight)+"px"};
setSnowHeight();
if("ResizeObserver"in window){const resizeObserver=new ResizeObserver(setSnowHeight);resizeObserver.observe(body)}
window.addEventListener("load",setSnowHeight,{once:true});window.addEventListener("resize",setSnowHeight,{passive:true});
let seed=37;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const count=Math.min(42,Math.max(22,Math.round(snow.offsetHeight/145)));
for(let i=0;i<count;i++){
 const flake=document.createElement("span");flake.className="st-christmas-flake";flake.textContent="❄";
 flake.style.setProperty("--flake-left",random()*98+"%");flake.style.setProperty("--flake-top",random()*96+"%");
 flake.style.setProperty("--flake-size",7+random()*6+"px");flake.style.setProperty("--flake-duration",12+random()*10+"s");
 flake.style.setProperty("--flake-delay",-random()*18+"s");flake.style.setProperty("--flake-drift",(random()*66-33)+"px");
 flake.style.setProperty("--flake-fall",240+random()*180+"px");snow.appendChild(flake)
}

/* Compact functional controls: snowfall is on by default and remembers the user's choice. */
let snowOff=false;
try{snowOff=localStorage.getItem("stellars-xmas-snow-v1")==="off"}catch(_){}
if(snowOff)body.classList.add("st-snow-paused");
const dock=document.createElement("div");dock.className="st-xmas-tools";dock.setAttribute("aria-label","Christmas controls");
const snowButton=document.createElement("button");snowButton.type="button";snowButton.className="st-xmas-tool st-xmas-snow-toggle";
const syncSnowButton=()=>{const on=!body.classList.contains("st-snow-paused");snowButton.textContent=on?"❄ Snow: On":"❄ Snow: Off";snowButton.setAttribute("aria-pressed",String(on));};
snowButton.addEventListener("click",()=>{
 body.classList.toggle("st-snow-paused");
 try{localStorage.setItem("stellars-xmas-snow-v1",body.classList.contains("st-snow-paused")?"off":"on")}catch(_){}
 syncSnowButton()
});
syncSnowButton();dock.appendChild(snowButton);
const treeLink=document.createElement("a");treeLink.className="st-xmas-tool st-xmas-tree-link";
treeLink.href=page==="home"?"#stellars-christmas-tree":"index.html#stellars-christmas-tree";
treeLink.textContent="🎄 Tree";treeLink.setAttribute("aria-label","Go to the STELLARS Christmas Tree");dock.appendChild(treeLink);

if(page!=="eilien"){
 const player=document.createElement("section");player.className="st-xmas-player";player.hidden=true;
 player.setAttribute("aria-label","WHAM! Last Christmas music player");
 const playerTop=document.createElement("div");playerTop.className="st-xmas-player-top";
 const playerTitle=document.createElement("strong");playerTitle.textContent="WHAM! — Last Christmas";
 const closePlayer=document.createElement("button");closePlayer.type="button";closePlayer.className="st-xmas-player-close";closePlayer.textContent="×";closePlayer.setAttribute("aria-label","Close music player");
 const playerFrame=document.createElement("div");playerFrame.className="st-xmas-player-frame";
 playerTop.append(playerTitle,closePlayer);player.append(playerTop,playerFrame);body.appendChild(player);
 const musicButton=document.createElement("button");musicButton.type="button";musicButton.className="st-xmas-tool st-xmas-music-toggle";musicButton.textContent="♫ Play Last Christmas";musicButton.setAttribute("aria-expanded","false");
 const closeMusic=()=>{player.hidden=true;playerFrame.replaceChildren();musicButton.textContent="♫ Play Last Christmas";musicButton.setAttribute("aria-expanded","false")};
 musicButton.addEventListener("click",()=>{
  if(!player.hidden){closeMusic();return}
  player.hidden=false;musicButton.textContent="♫ Hide music";musicButton.setAttribute("aria-expanded","true");
  const frame=document.createElement("iframe");
  frame.src="https://www.youtube-nocookie.com/embed/E8gmARGvPlI?autoplay=1&playsinline=1&rel=0&modestbranding=1";
  frame.title="WHAM! — Last Christmas (Official Video)";frame.loading="lazy";
  frame.allow="autoplay; encrypted-media; picture-in-picture; web-share";frame.referrerPolicy="strict-origin-when-cross-origin";frame.allowFullscreen=true;
  playerFrame.replaceChildren(frame)
 });
 closePlayer.addEventListener("click",closeMusic);
 dock.appendChild(musicButton)
}
body.appendChild(dock);

/* The present becomes available at midnight WIB on 18 December 2026. */
const treeSection=document.querySelector("#stellars-christmas-tree");
if(treeSection){
 const unlockAt=new Date("2026-12-18T00:00:00+07:00").getTime();
 const ids={days:treeSection.querySelector("#christmasTreeDays"),hours:treeSection.querySelector("#christmasTreeHours"),minutes:treeSection.querySelector("#christmasTreeMinutes"),seconds:treeSection.querySelector("#christmasTreeSeconds")};
 const giftButton=treeSection.querySelector("#christmasGiftButton");
 const giftTitle=treeSection.querySelector("#christmasGiftButtonTitle");
 const status=treeSection.querySelector("#christmasGiftStatus");
 const reveal=treeSection.querySelector("#christmasGiftReveal");
 const pad=n=>String(n).padStart(2,"0");
 const opened=()=>{reveal.hidden=false;giftButton.classList.add("is-open");giftButton.setAttribute("aria-expanded","true");giftTitle.textContent="Your gift is open";status.textContent="The surprise is yours, Stars!";};
 const update=()=>{
  const left=unlockAt-Date.now();
  if(left<=0){
   Object.values(ids).forEach(el=>{if(el)el.textContent="00"});
   giftButton.classList.remove("is-locked");giftButton.classList.add("is-unlocked");
   if(reveal&&!reveal.hidden){
    giftTitle.textContent="Your gift is open";status.textContent="The surprise is yours, Stars!";
   }else{
    giftTitle.textContent="Open Your Gift";status.textContent="The wait is over. Your Christmas gift is ready to open.";
   }
   return
  }
  const seconds=Math.floor(left/1000);
  if(ids.days)ids.days.textContent=String(Math.floor(seconds/86400)).padStart(2,"0");
  if(ids.hours)ids.hours.textContent=pad(Math.floor((seconds%86400)/3600));
  if(ids.minutes)ids.minutes.textContent=pad(Math.floor((seconds%3600)/60));
  if(ids.seconds)ids.seconds.textContent=pad(seconds%60);
 };
 giftButton.classList.add("is-locked");
 giftButton.setAttribute("aria-expanded","false");
 try{if(Date.now()>=unlockAt&&localStorage.getItem("stellars-xmas-gift-opened-v1")==="yes")opened()}catch(_){}
 giftButton.addEventListener("click",()=>{
  if(Date.now()<unlockAt){
   status.textContent="Still sealed! This present unlocks on 18 December 2026 at 00:00 WIB.";
   giftButton.classList.remove("is-locked-feedback");void giftButton.offsetWidth;giftButton.classList.add("is-locked-feedback");
   return
  }
  opened();try{localStorage.setItem("stellars-xmas-gift-opened-v1","yes")}catch(_){}
 });
 update();setInterval(update,1000)
}
})();
