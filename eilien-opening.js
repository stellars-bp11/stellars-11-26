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
    window.setTimeout(() => {
      // Local testing should reveal the full page immediately; the public site
      // keeps the scheduled Dec 13 reveal and countdown.
      const isLocalPreview = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
      const destination = isLocalPreview
        ? "eilien-dec13.html?preview=1"
        : "eilien-dec13.html";
      window.location.assign(destination);
    }, 420);
  },{once:true});
}
