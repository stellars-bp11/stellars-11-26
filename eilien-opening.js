export function showEilienOpening() {
  const overlay=document.getElementById("eilienOpening");
  const blowButton=document.getElementById("eilienBlowCandles");
  const openLetterButton=document.getElementById("eilienOpenLetter");
  const hint=document.getElementById("eilienOpeningHint");
  if(!overlay||!blowButton||!openLetterButton)return;
  overlay.hidden=false;
  blowButton.addEventListener("click",()=>{
    overlay.classList.add("is-blown");
    blowButton.disabled=true;
    blowButton.textContent="Wish sent ✦";
    if(hint)hint.textContent="May this year bring you lovely little things.";
  },{once:true});
  openLetterButton.addEventListener("click",()=>{
    openLetterButton.disabled=true;
    window.setTimeout(()=>window.location.assign("eilien-dec13.html"),420);
  },{once:true});
}
