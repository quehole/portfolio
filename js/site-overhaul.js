(() => {
"use strict";
const galleries={
finda:[{src:"/assets/showcase/finda/finda.png",alt:"FINDA storefront screenshot one"},{src:"/assets/showcase/finda/finda2.png",alt:"FINDA storefront screenshot two"},{src:"/assets/showcase/finda/finda3.png",alt:"FINDA storefront screenshot three"}],
fluxbox:[{src:"/assets/showcase/fluxbox/fluxbox.png",alt:"Fluxbox temporary email utility interface"}],
"spotify-activity":[{src:"/assets/showcase/spotifycard/spotifycard.png",alt:"Spotify Activity Card rendered example"}],
uta:[{src:"/assets/showcase/uta/uta1.png",alt:"UTA interface screenshot one"},{src:"/assets/showcase/uta/uta2.png",alt:"UTA interface screenshot two"}]
};
// GitHub Pages serves this repository beneath /portfolio/, while Vercel uses the domain root.
const assetRoot=location.pathname.startsWith("/portfolio/")?"/portfolio":"";
Object.values(galleries).flat().forEach(item=>{item.src=assetRoot+item.src});
const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const addCaseGallery=()=>{
const main=document.querySelector(".case-main[data-project-file]");
if(!main||main.querySelector(".case-showcase"))return;
const id=main.dataset.projectFile,images=galleries[id];if(!images||!images.length)return;
const gallery=document.createElement("section");gallery.className="case-showcase";gallery.dataset.imageCount=String(images.length);gallery.setAttribute("aria-labelledby","case-showcase-title");
const tiles=images.map((image,i)=>'<button class="case-showcase-tile" type="button" data-showcase-open data-project-id="'+esc(id)+'" data-showcase-index="'+i+'" aria-label="Open screenshot '+(i+1)+' of '+images.length+'"><img src="'+image.src+'" alt="'+esc(image.alt)+'" loading="lazy" decoding="async"><span>SCREEN '+(i+1)+' OF '+images.length+'</span></button>').join("");
gallery.innerHTML='<div class="case-showcase-head"><div><span>PROJECT VISUALS</span><h2 id="case-showcase-title">A closer look</h2></div><p>'+String(images.length).padStart(2,"0")+(images.length===1?" SCREENSHOT":" SCREENSHOTS")+'</p></div><div class="case-showcase-grid">'+tiles+'</div>';
const hero=main.querySelector(".case-hero"),anchor=main.querySelector(".case-meta"),fallback=main.querySelector(".case-grid");
if(hero)hero.insertAdjacentElement("afterend",gallery);else if(anchor)anchor.insertAdjacentElement("afterend",gallery);else if(fallback)fallback.insertAdjacentElement("beforebegin",gallery);
};
let dialog=null,image=null,title=null,count=null,prev=null,next=null,id="",index=0,returnFocus=null;
const close=()=>{if(dialog&&dialog.open)dialog.close()};
const move=delta=>{const list=galleries[id];if(!list||list.length<2)return;index=(index+delta+list.length)%list.length;render()};
const render=()=>{
const list=galleries[id];if(!list||!list.length)return;
image.src=list[index].src;image.alt=list[index].alt;title.textContent=id.toUpperCase()+" / SCREENSHOTS";
count.textContent=String(index+1).padStart(2,"0")+" / "+String(list.length).padStart(2,"0");
prev.hidden=next.hidden=list.length<2;prev.disabled=next.disabled=list.length<2;
};
const open=(projectId,slide,trigger)=>{
const list=galleries[projectId];if(!list)return;
if(!dialog){
dialog=document.createElement("dialog");dialog.className="qf-showcase-viewer";dialog.setAttribute("aria-label","Project screenshot viewer");
dialog.innerHTML='<div class="qf-showcase-viewer-inner"><div class="qf-showcase-viewer-top"><span data-title></span><button type="button" data-close>CLOSE ×</button></div><div class="qf-showcase-viewer-image-wrap"><img alt=""></div><div class="qf-showcase-viewer-bottom"><span data-count></span><div><button type="button" data-prev aria-label="Previous screenshot">←</button> <button type="button" data-next aria-label="Next screenshot">→</button></div></div></div>';
document.body.append(dialog);image=dialog.querySelector("img");title=dialog.querySelector("[data-title]");count=dialog.querySelector("[data-count]");prev=dialog.querySelector("[data-prev]");next=dialog.querySelector("[data-next]");
dialog.querySelector("[data-close]").addEventListener("click",close);prev.addEventListener("click",()=>move(-1));next.addEventListener("click",()=>move(1));
dialog.addEventListener("click",e=>{if(e.target===dialog)close()});dialog.addEventListener("close",()=>{if(returnFocus&&returnFocus.focus)returnFocus.focus({preventScroll:true});returnFocus=null});
dialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();move(-1)}if(e.key==="ArrowRight"){e.preventDefault();move(1)}});
}
id=projectId;index=Math.max(0,Math.min(list.length-1,Number(slide)||0));returnFocus=trigger;render();if(!dialog.open)dialog.showModal();dialog.querySelector("[data-close]").focus({preventScroll:true});
};
const init=()=>{
addCaseGallery();
document.addEventListener("click",e=>{const trigger=e.target.closest("[data-showcase-open]");if(!trigger||!galleries[trigger.dataset.projectId])return;e.preventDefault();open(trigger.dataset.projectId,trigger.dataset.showcaseIndex,trigger)});
document.querySelectorAll(".project-os-card[data-project-id]").forEach(card=>{
const projectId=card.dataset.projectId,list=galleries[projectId];if(!list||card.querySelector(".project-os-preview"))return;
const button=document.createElement("button");button.type="button";button.className="project-os-preview";button.dataset.showcaseOpen="";button.dataset.projectId=projectId;button.setAttribute("aria-label","View "+projectId+" screenshots");
button.innerHTML='<img src="'+list[0].src+'" alt="'+esc(list[0].alt)+'" loading="lazy" decoding="async"><span>'+String(list.length).padStart(2,"0")+(list.length===1?" IMAGE":" IMAGES")+' <b>↗</b></span>';card.prepend(button);
});
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();