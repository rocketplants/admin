// Shared helpers: DOM, formatting, drawer, toast.
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const today=()=>new Date().toISOString().slice(0,10);
const nowIso=()=>new Date().toISOString();
const fmtDate=d=>{if(!d)return "";const [y,m,dd]=String(d).slice(0,10).split("-");return dd&&m?`${dd}/${m}/${y}`:String(d)};
const fmtDT=d=>d?new Date(d).toLocaleString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

function toast(msg,err){const t=$("#toast");t.textContent=msg;t.classList.toggle("err",!!err);t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),err?7000:3200)}

// Drawer: open(title, bodyHtml, buttons[{label,cls,onClick}]) — one at a time.
const Drawer={
  onClose:null,
  open(title,html,buttons=[]){
    $("#dTitle").textContent=title;$("#dBody").innerHTML=html;$("#dBody").scrollTop=0;
    const f=$("#dFoot");f.innerHTML="";
    buttons.forEach(b=>{const el=document.createElement("button");el.className="btn "+(b.cls||"btn-dark");el.textContent=b.label;if(b.left)el.style.marginRight="auto";el.onclick=b.onClick;f.appendChild(el)});
    f.style.justifyContent=buttons.some(b=>b.left)?"space-between":"flex-end";
    $("#drawer").classList.add("on");$("#scrim").classList.add("on");$("#drawer").setAttribute("aria-hidden","false");
  },
  close(force){
    if(!force&&Drawer.onClose&&Drawer.onClose()===false)return;
    Drawer.onClose=null;$("#drawer").classList.remove("on");$("#scrim").classList.remove("on");$("#drawer").setAttribute("aria-hidden","true");
  },
  busy(on){$("#drawer").classList.toggle("saving",on)}
};
$("#dClose").onclick=()=>Drawer.close();$("#scrim").onclick=()=>Drawer.close();
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").classList.contains("on"))Drawer.close()});

// Small form helpers. Values are read back with readForm(root) using data-f="path".
const F={
  text:(k,label,v,ph="",type="text",extra="")=>`<div class="f"><label>${label}</label><input class="in" data-f="${k}" type="${type}" value="${esc(v)}" placeholder="${esc(ph)}" ${extra}></div>`,
  area:(k,label,v,ph="",rows=3)=>`<div class="f"><label>${label}</label><textarea class="in" data-f="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea></div>`,
  sel:(k,label,v,opts)=>`<div class="f"><label>${label}</label><select class="in" data-f="${k}">${Object.entries(opts).map(([o,l])=>`<option value="${esc(o)}" ${String(v??"")===o?"selected":""}>${esc(l)}</option>`).join("")}</select></div>`
};
function readForm(root){const o={};root.querySelectorAll("[data-f]").forEach(el=>{o[el.dataset.f]=el.type==="number"?(el.value===""?null:Number(el.value)):el.value.trim()});return o}
