import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, limit, doc, getDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
const cfg={apiKey:"AIzaSyD3ptwKTkLqFCmvrTVJFooFiVLE63mh83c",authDomain:"class-web-7241e.firebaseapp.com",projectId:"class-web-7241e",storageBucket:"class-web-7241e.firebasestorage.app",messagingSenderId:"167560389153",appId:"1:167560389153:web:f61f4f821275c48373f960",measurementId:"G-DTHTZNT135"};
const app=getApps().length?getApp():initializeApp(cfg),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
let currentUser=null,profile=null,isAdmin=false,items=[];
const gate=$("suggestionGate"),content=$("suggestionContent");
const categoryName=v=>({academic:"Academic",website:"Website / Technical Issue",event:"Class Event",facilities:"Facilities",other:"Other"})[v]||"Other";
const statusName=v=>({new:"New",reviewing:"Reviewing",planned:"Planned",completed:"Completed",declined:"Declined"})[v]||"New";
function setStatus(el,msg,type=""){el.textContent=msg||"";el.dataset.type=msg?type:"";}
function showGate(msg,title="A space for our crew."){gate.hidden=false;gate.style.setProperty("display","grid","important");content.hidden=true;content.style.setProperty("display","none","important");$("suggestionGateTitle").textContent=title;$("suggestionGateMessage").textContent=msg;}
function dateLabel(v){const d=v&&v.toDate?v.toDate():null;return d?new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Jakarta"}).format(d):"Recently";}
function makeButton(text,cls,fn){const b=document.createElement("button");b.type="button";b.textContent=text;b.className=cls;b.addEventListener("click",fn);return b;}
async function loadSuggestions(){
 const list=$("suggestionList");list.replaceChildren();const loading=document.createElement("p");loading.className="suggestion-empty";loading.textContent="Loading suggestions...";list.append(loading);
 const ref=collection(db,"suggestions"),q=isAdmin?query(ref,limit(100)):query(ref,where("submittedByUid","==",currentUser.uid),limit(50));
 const snap=await getDocs(q);items=snap.docs.map(d=>({id:d.id,data:d.data()})).sort((a,b)=>(b.data.createdAt?.toMillis?.()||0)-(a.data.createdAt?.toMillis?.()||0));renderSuggestions();
}
function renderSuggestions(){
 $("suggestionCount").textContent=String(items.length);$("suggestionListTitle").textContent=isAdmin?"Suggestion inbox":"My suggestions";$("suggestionListKicker").textContent=isAdmin?"PRIVATE ADMIN INBOX":"YOUR SUBMISSIONS";
 const list=$("suggestionList");list.replaceChildren();
 if(!items.length){const p=document.createElement("p");p.className="suggestion-empty";p.textContent=isAdmin?"No suggestions have been submitted yet.":"You have not sent a suggestion yet.";list.append(p);return;}
 items.forEach(({id,data})=>{
  const card=document.createElement("article");card.className="suggestion-card";const top=document.createElement("div");top.className="suggestion-card-top";
  const category=document.createElement("span");category.className="suggestion-category";category.textContent=categoryName(data.category);
  const date=document.createElement("span");date.textContent=dateLabel(data.createdAt);top.append(category,date);
  const title=document.createElement("h3");title.textContent=data.title;const message=document.createElement("p");message.className="suggestion-card-message";message.textContent=data.message;
  const state=document.createElement("span");state.className="suggestion-state";state.dataset.status=data.status||"new";state.textContent=statusName(data.status);card.append(top,title,message,state);
  if(isAdmin){const who=document.createElement("p");who.className="suggestion-card-top";who.style.marginTop="10px";who.textContent=data.displayAsAnonymous?"Sender: Anonymous member (account verified)":"Sender: "+String(data.submittedByName||"STELLARS member");card.append(who);}
  else if(data.adminReply){const reply=document.createElement("div");reply.className="suggestion-response";const label=document.createElement("strong");label.textContent="Response from STELLARS Admin";const text=document.createElement("span");text.textContent=data.adminReply;reply.append(label,text);card.append(reply);}
  if(isAdmin){const controls=document.createElement("div");controls.className="suggestion-admin-controls";const select=document.createElement("select");["new","reviewing","planned","completed","declined"].forEach(v=>select.append(new Option(statusName(v),v)));select.value=data.status||"new";
   const response=document.createElement("textarea");response.maxLength=500;response.placeholder="Optional admin response...";response.value=data.adminReply||"";
   const save=makeButton("Save","",async()=>{save.disabled=true;try{await updateDoc(doc(db,"suggestions",id),{status:select.value,adminReply:response.value.trim(),updatedAt:serverTimestamp()});await loadSuggestions();}catch(e){console.error(e);save.disabled=false;alert("Could not update suggestion. Check Firestore Rules.");}});
   const remove=makeButton("Delete","danger",async()=>{if(!confirm("Delete this suggestion permanently?"))return;remove.disabled=true;try{await deleteDoc(doc(db,"suggestions",id));await loadSuggestions();}catch(e){console.error(e);remove.disabled=false;alert("Could not delete suggestion.");}});
   controls.append(select,response,save,remove);card.append(controls);}
  list.append(card);
 });
}
$("suggestionSignIn").addEventListener("click",()=>$("siteAccountLoginButton")?.click());
$("suggestionForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!currentUser)return;
 const category=$("suggestionCategory").value,title=$("suggestionTitle").value.trim(),message=$("suggestionMessage").value.trim();
 if(title.length<3||message.length<10){setStatus($("suggestionFormStatus"),"Title must be 3+ characters and message 10+ characters.","error");return;}
 const submit=$("suggestionSubmit");submit.disabled=true;setStatus($("suggestionFormStatus"),"Sending suggestion...");
 try{await addDoc(collection(db,"suggestions"),{submittedByUid:currentUser.uid,submittedByName:profile.fullName,displayAsAnonymous:$("suggestionAnonymous").checked,category,title,message,status:"new",adminReply:"",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});$("suggestionForm").reset();setStatus($("suggestionFormStatus"),"Suggestion sent. You can track its status below.","success");await loadSuggestions();}
 catch(err){console.error(err);setStatus($("suggestionFormStatus"),err.code==="permission-denied"?"Firestore Rules do not allow submissions yet. Deploy the latest Rules.":"Suggestion could not be sent. Please try again.","error");}
 finally{submit.disabled=false;}
});
onAuthStateChanged(auth,async signed=>{
 currentUser=signed||null;profile=null;isAdmin=false;
 if(!currentUser){showGate("Sign in with an active STELLARS account to share a suggestion.");return;}
 showGate("Checking your STELLARS membership...","One moment, Star.");
 try{const snap=await getDoc(doc(db,"users",currentUser.uid));if(!snap.exists()){showGate("Your STELLARS profile could not be found.","Account not recognized");return;}
  profile=snap.data()||{};const role=String(profile.role||"");if(profile.isActive!==true||!["student","admin","superAdmin","super_admin"].includes(role)){showGate("This page is available to active STELLARS members only.","Member access required");return;}
  isAdmin=["admin","superAdmin","super_admin"].includes(role);gate.hidden=true;gate.style.setProperty("display","none","important");content.hidden=false;content.style.removeProperty("display");await loadSuggestions();
 }catch(e){console.error(e);const reason=e?.code?e.code+(e.message?": "+e.message:""):(e?.message||"Unknown error");showGate("Account verification failed ("+reason+"). Check your connection and Firestore Rules, then refresh.","Access check unavailable");}
});
