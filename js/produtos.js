// Produtos do site — data/catalog.json in the public website repository.
// Edits stay in the browser until "Publicar no site", which writes one commit (plus any new photos).
const Produtos={
  data:null,saved:"",sha:null,tab:"plants",editing:null,q:"",cat:"all",readOnly:true,
  LANGS:["es","ca","en"],
  CATS:{floor:"Planta de chão",tree:"Árvore",table:"Planta de mesa",wall:"Jardim vertical"},
  TABS:[["plants","Plantas"],["packages","Packs"],["venues","Recintos"],["gallery","Galeria"],["contact","Contacto do site"]],

  src(p){return !p?"":/^(https?:|data:|blob:)/.test(p)?p:RP_CONFIG.siteUrl+p},
  get SCHEMA(){const C=Produtos.CATS;return{
    plants:{one:"planta",
      fields:[["photo","photo","Foto"],["name","i18n","Nome"],["latin","text","Nome botânico / subtítulo"],["category","select","Categoria",C],
              ["height","text","Altura / tamanho","p. ej. 1,6–1,8 m"],["price","number","Preço (€ por feira)"],["tag","i18n","Etiqueta (opcional)","Texto pequeno sobre a foto, p. ej. Top ventas"],["visible","bool","Mostrar no site"]],
      blank:()=>({id:"p"+Date.now().toString(36),name:{es:"",ca:"",en:""},latin:"",category:"floor",height:"",price:0,tag:{es:"",ca:"",en:""},photo:"",visible:true}),
      title:x=>x.name.es||x.name.en||"Planta sem nome",sub:x=>[x.name.en,C[x.category],x.height].filter(Boolean).join(" · "),meta:x=>`${x.price} €<small> / feira</small>`},
    packages:{one:"pack",
      fields:[["name","text","Nome"],["price","number","Preço (€ por feira)"],["featured","bool","Destacar como “El más pedido”"],["size","i18n","Linha do tamanho do stand"],
              ["items","i18nlist","O que inclui","Um item por linha"],["visible","bool","Mostrar no site"]],
      blank:()=>({id:"k"+Date.now().toString(36),name:"",price:0,featured:false,size:{es:"",ca:"",en:""},items:{es:[],ca:[],en:[]},visible:true}),
      title:x=>x.name||"Pack sem nome",sub:x=>x.size&&x.size.es,meta:x=>`${x.price} €<small> / feira</small>`},
    gallery:{one:"foto",
      fields:[["photo","photo","Foto"],["title","text","Título","p. ej. Fira Gran Via"],["caption","text","Legenda","p. ej. Stand 3C-210 · 2026"],
              ["stock","bool","Foto ilustrativa (mostra “Ejemplo” / “foto ilustrativa”)"],["visible","bool","Mostrar no site"]],
      blank:()=>({photo:"",title:"",caption:"",stock:false,visible:true}),
      title:x=>x.title||"Sem título",sub:x=>x.caption,meta:()=>""}
  }},

  async load(){
    Produtos.readOnly=!GH.siteRepo;
    if(GH.siteRepo){const {data,sha}=await GH.readJSON(GH.siteRepo,"data/catalog.json");Produtos.data=data;Produtos.sha=sha}
    else{const r=await fetch(RP_CONFIG.siteUrl+"data/catalog.json",{cache:"no-cache"});Produtos.data=await r.json();Produtos.sha=null}
    const d=Produtos.data;for(const k of ["plants","packages","venues","gallery"])d[k]=d[k]||[];d.contact=d.contact||{};
    Produtos.saved=JSON.stringify(d);
  },
  dirtyCount(){
    const d=Produtos.data;if(!d)return 0;const a=JSON.parse(Produtos.saved);let n=0;
    for(const k of ["plants","packages","venues","gallery"]){const A=a[k]||[],B=d[k]||[];n+=Math.abs(A.length-B.length);for(let i=0;i<Math.min(A.length,B.length);i++)if(JSON.stringify(A[i])!==JSON.stringify(B[i]))n++}
    if(JSON.stringify(a.contact)!==JSON.stringify(d.contact))n++;
    return n;
  },
  changed(full){App.navCounts();Produtos.renderTop();if(full!==false)Produtos.renderBody()},

  render(m){
    if(!Produtos.data){m.innerHTML=`<div class="empty">A carregar o catálogo…</div>`;return}
    m.innerHTML=`
      ${Produtos.readOnly?`<div class="notice"><span><b>Só leitura.</b> O admin ainda não consegue gravar no repositório do site. Isto resolve-se quando o repositório <b>rocket-plants</b> for transferido para a organização rocketplants.</span></div>`:""}
      <div class="toolbar"><h2>Produtos do site</h2><span id="pubWrap"></span></div>
      <div class="segs" id="ptabs"></div>
      <div id="pbody" class="${Produtos.readOnly?"ro":""}"></div>`;
    Produtos.renderTop();Produtos.renderBody();
  },
  renderTop(){
    const w=$("#pubWrap");if(!w)return;const n=Produtos.dirtyCount();
    w.innerHTML=`<a class="btn btn-quiet" href="${RP_CONFIG.siteUrl}" target="_blank" rel="noopener">Ver site ↗</a>
      <button class="btn btn-flame" id="publish" ${Produtos.readOnly||!n?"disabled":""}>Publicar no site${n?` <span class="badge">${n}</span>`:""}</button>`;
    $("#publish").onclick=Produtos.publish;
    $("#ptabs").innerHTML=Produtos.TABS.map(([k,l])=>`<button class="seg ${k===Produtos.tab?"on":""}" data-t="${k}">${l}${Array.isArray(Produtos.data[k])?`<i>${Produtos.data[k].length}</i>`:""}</button>`).join("");
    $("#ptabs").querySelectorAll(".seg").forEach(b=>b.onclick=()=>{Produtos.tab=b.dataset.t;Produtos.q="";Produtos.renderTop();Produtos.renderBody()});
  },
  renderBody(){
    const m=$("#pbody");if(!m)return;const tab=Produtos.tab,d=Produtos.data;
    if(tab==="venues")return Produtos.renderVenues(m);
    if(tab==="contact")return Produtos.renderContact(m);
    const S=Produtos.SCHEMA[tab],arr=d[tab];
    const rows=arr.map((x,i)=>({x,i})).filter(({x})=>(tab!=="plants"||Produtos.cat==="all"||x.category===Produtos.cat)&&(!Produtos.q||norm(JSON.stringify(x)).includes(norm(Produtos.q))));
    const keep=document.activeElement&&document.activeElement.id==="prq";
    m.innerHTML=`
      <div class="toolbar">
        <input class="search" id="prq" placeholder="Procurar…" value="${esc(Produtos.q)}">
        ${tab==="plants"?`<select class="pill" id="prcat"><option value="all">Todas as categorias</option>${Object.entries(Produtos.CATS).map(([k,v])=>`<option value="${k}" ${k===Produtos.cat?"selected":""}>${v}</option>`).join("")}</select>`:""}
        <span class="spacer" style="flex:1"></span><button class="btn btn-leaf" id="padd2">+ Adicionar ${S.one}</button>
      </div>
      ${rows.length?`<div class="list">${rows.map(({x,i})=>`
        <div class="item ${x.visible===false?"off":""}" data-i="${i}">
          <div class="grip"><button class="ic" data-act="up" title="Subir"><svg width="16" height="16"><use href="#i-up"/></svg></button><button class="ic" data-act="down" title="Descer"><svg width="16" height="16"><use href="#i-down"/></svg></button></div>
          ${"photo" in x?(x.photo?`<img class="thumb" src="${esc(Produtos.src(x.photo))}" alt="">`:`<div class="noimg">?</div>`):`<div class="noimg">${esc((S.title(x)[0]||"?").toUpperCase())}</div>`}
          <div><div class="t">${esc(S.title(x))}${x.featured?`<span class="chip feat">Destaque</span>`:""}${x.visible===false?`<span class="chip hid">Oculto</span>`:""}</div><div class="s">${esc(S.sub(x)||"")}</div></div>
          <div class="meta">${S.meta(x)}</div>
          <div class="acts">
            <button class="ic" data-act="vis" title="${x.visible===false?"Mostrar":"Ocultar"} no site"><svg width="18" height="18"><use href="#${x.visible===false?"i-eyeoff":"i-eye"}"/></svg></button>
            <button class="ic" data-act="dup" title="Duplicar"><svg width="18" height="18"><use href="#i-copy"/></svg></button>
            <button class="ic danger" data-act="del" title="Apagar"><svg width="18" height="18"><use href="#i-trash"/></svg></button>
          </div>
        </div>`).join("")}</div>`:`<div class="empty">Nada por aqui.</div>`}`;
    if(keep){const s=$("#prq");s.focus();s.setSelectionRange(s.value.length,s.value.length)}
    $("#prq").oninput=e=>{Produtos.q=e.target.value;Produtos.renderBody()};
    if($("#prcat"))$("#prcat").onchange=e=>{Produtos.cat=e.target.value;Produtos.renderBody()};
    $("#padd2").onclick=()=>{arr.push(S.blank());Produtos.changed();Produtos.openItem(arr.length-1)};
    if(Produtos.readOnly)return;
    m.querySelectorAll(".item").forEach(row=>row.onclick=e=>{
      const b=e.target.closest("[data-act]");const i=+row.dataset.i;
      if(b){e.stopPropagation();Produtos.act(b.dataset.act,i)}else Produtos.openItem(i);
    });
  },
  renderVenues(m){
    const d=Produtos.data;
    m.innerHTML=`
      <div class="toolbar"><p class="muted" style="margin:0;flex:1">Preço de entrega + recolha em €. Use 0 para “Gratis desde 200 €”.</p><button class="btn btn-leaf" id="vadd">+ Adicionar recinto</button></div>
      <table class="tbl"><thead><tr><th></th><th>Recinto</th><th>Cidade</th><th>Entrega €</th><th></th></tr></thead><tbody>
      ${d.venues.map((v,i)=>`<tr data-i="${i}" class="${v.visible===false?"off":""}">
        <td style="width:40px"><div class="grip"><button class="ic" data-act="up"><svg width="16" height="16"><use href="#i-up"/></svg></button><button class="ic" data-act="down"><svg width="16" height="16"><use href="#i-down"/></svg></button></div></td>
        <td><input class="in" data-vf="name" value="${esc(v.name)}"></td>
        <td><input class="in" data-vf="city" value="${esc(v.city)}"></td>
        <td style="width:120px"><input class="in" data-vf="delivery" type="number" min="0" step="5" value="${esc(v.delivery)}"></td>
        <td style="width:84px"><div class="acts"><button class="ic" data-act="vis" title="Mostrar / ocultar"><svg width="18" height="18"><use href="#${v.visible===false?"i-eyeoff":"i-eye"}"/></svg></button><button class="ic danger" data-act="del" title="Apagar"><svg width="18" height="18"><use href="#i-trash"/></svg></button></div></td>
      </tr>`).join("")}</tbody></table>`;
    $("#vadd").onclick=()=>{d.venues.push({name:"",city:"",delivery:0,visible:true});Produtos.changed();const ins=m.querySelectorAll('[data-vf="name"]');ins[ins.length-1].focus()};
    if(Produtos.readOnly){m.querySelectorAll("input").forEach(i=>i.disabled=true);return}
    m.querySelectorAll("tr[data-i]").forEach(tr=>{
      tr.onclick=e=>{const b=e.target.closest("[data-act]");if(b)Produtos.act(b.dataset.act,+tr.dataset.i)};
      tr.oninput=e=>{const el=e.target;if(!el.dataset.vf)return;const v=d.venues[+tr.dataset.i];v[el.dataset.vf]=el.dataset.vf==="delivery"?Number(el.value||0):el.value;Produtos.changed(false)};
    });
  },
  renderContact(m){
    const c=Produtos.data.contact;
    const fld=(k,l,h)=>`<div class="f"><label>${l}</label><input class="in" data-cf="${k}" value="${esc(c[k])}" placeholder="${h||""}"></div>`;
    m.innerHTML=`<div class="card">${fld("phone","Telefone","+34 …")}${fld("email","Email","hola@rocketplants.es")}${fld("whatsapp","Número de WhatsApp","+34 …")}${fld("instagram","URL do Instagram","https://instagram.com/…")}${fld("linkedin","URL do LinkedIn","https://linkedin.com/company/…")}
      <p class="muted" style="margin:0;font-size:13px">Aparecem no topo, no bloco “¿Prefieres hablar con nosotros?” e no rodapé. Campos vazios ficam escondidos no site.</p></div>`;
    if(Produtos.readOnly)return m.querySelectorAll("input").forEach(i=>i.disabled=true);
    m.oninput=e=>{const el=e.target;if(el.dataset.cf){c[el.dataset.cf]=el.value;Produtos.changed(false)}};
  },
  act(a,i){
    const arr=Produtos.data[Produtos.tab];
    if(a==="up"&&i>0)[arr[i-1],arr[i]]=[arr[i],arr[i-1]];
    else if(a==="down"&&i<arr.length-1)[arr[i+1],arr[i]]=[arr[i],arr[i+1]];
    else if(a==="vis")arr[i].visible=arr[i].visible===false;
    else if(a==="dup"){const c=clone(arr[i]);if(c.id)c.id+="-"+Date.now().toString(36).slice(-4);if(c.name&&typeof c.name==="object")for(const l of Produtos.LANGS)c.name[l]=c.name[l]?c.name[l]+" (cópia)":"";else if(typeof c.name==="string")c.name+=" (cópia)";arr.splice(i+1,0,c)}
    else if(a==="del"){if(!Produtos.removeAt(i))return}
    else return;
    Produtos.changed();
  },
  removeAt(i){
    const tab=Produtos.tab,S=Produtos.SCHEMA[tab],x=Produtos.data[tab][i],label=S?S.title(x):x.name;
    if(!confirm(`Apagar “${label}”? Sai do site quando publicar.`))return false;
    Produtos.data[tab].splice(i,1);return true;
  },

  field(x,[k,type,label,extra],idx){
    const id=`pf${idx}`,hint=typeof extra==="string"?`<div class="hint">${esc(extra)}</div>`:"";
    if(type==="text"||type==="number")return `<div class="f"><label for="${id}">${label}</label><input class="in" id="${id}" data-k="${k}" type="${type}" ${type==="number"?'min="0" step="1"':""} value="${esc(x[k])}" placeholder="${type==="text"&&extra?esc(extra):""}"></div>`;
    if(type==="select")return `<div class="f"><label for="${id}">${label}</label><select class="in" id="${id}" data-k="${k}">${Object.entries(extra).map(([v,l])=>`<option value="${v}" ${x[k]===v?"selected":""}>${l}</option>`).join("")}</select></div>`;
    if(type==="bool")return `<label class="switch"><input type="checkbox" data-k="${k}" ${x[k]!==false&&x[k]?"checked":""}><span class="k"></span>${label}</label>`;
    if(type==="i18n")return `<div class="f"><span class="lbl">${label}</span>${hint}<div class="tri">${Produtos.LANGS.map(l=>`<div class="lang"><span>${l.toUpperCase()}</span><input class="in" data-k="${k}" data-l="${l}" value="${esc((x[k]||{})[l])}"></div>`).join("")}</div></div>`;
    if(type==="i18nlist")return `<div class="f"><span class="lbl">${label}</span>${hint}<div class="tri stack">${Produtos.LANGS.map(l=>`<div class="lang"><span>${l.toUpperCase()}</span><textarea class="in" data-k="${k}" data-l="${l}" data-list="1">${esc(((x[k]||{})[l]||[]).join("\n"))}</textarea></div>`).join("")}</div></div>`;
    if(type==="photo")return `<div class="f"><span class="lbl">${label}</span><div class="photo">
        <img class="pv" id="pv" src="${esc(Produtos.src(x.photo))}" alt="" ${x.photo?"":'style="visibility:hidden"'}>
        <div class="ops"><label class="drop" id="drop"><input type="file" accept="image/*" id="file" hidden>Arraste uma foto ou <b>escolha um ficheiro</b><br><small>Reduzida para 1200 px automaticamente</small></label>
        <input class="in" data-k="photo" placeholder="…ou cole o link de uma imagem" value="${/^data:/.test(x.photo)?"":esc(x.photo)}">
        ${/^data:/.test(x.photo)?`<div class="hint">Foto nova, enviada quando publicar.</div>`:""}</div></div></div>`;
    return "";
  },
  openItem(i){
    Produtos.editing=i;const S=Produtos.SCHEMA[Produtos.tab],x=Produtos.data[Produtos.tab][i];
    Drawer.open(`Editar ${S.one}`,S.fields.map((f,j)=>Produtos.field(x,f,j)).join("")+`<p class="muted" style="margin:0;font-size:13px">As alterações ficam guardadas aqui e vão para o site quando clicar em “Publicar no site”.</p>`,
      [{label:"Apagar",cls:"btn-quiet",left:true,onClick:()=>{if(Produtos.removeAt(i)){Drawer.close(true);Produtos.changed()}}},{label:"Concluído",cls:"btn-dark",onClick:()=>Drawer.close()}]);
    Drawer.onClose=()=>{Produtos.editing=null;Produtos.changed();return true};
    const body=$("#dBody");
    body.oninput=e=>{
      const el=e.target,k=el.dataset.k;if(!k||Produtos.editing==null)return;
      if(el.dataset.l){x[k]=x[k]||{};x[k][el.dataset.l]=el.dataset.list?el.value.split("\n").map(s=>s.trim()).filter(Boolean):el.value}
      else if(el.type==="checkbox")x[k]=el.checked;
      else if(el.type==="number")x[k]=el.value===""?0:Number(el.value);
      else x[k]=el.value;
      if(k==="photo"){const pv=$("#pv");pv.src=Produtos.src(el.value);pv.style.visibility=el.value?"visible":"hidden"}
      Produtos.changed(false);
    };
    body.onchange=body.oninput;
    const file=$("#file");
    if(file){
      const drop=$("#drop");
      file.onchange=()=>file.files[0]&&Produtos.setPhoto(file.files[0],i);
      drop.ondragover=e=>{e.preventDefault();drop.classList.add("over")};
      drop.ondragleave=()=>drop.classList.remove("over");
      drop.ondrop=e=>{e.preventDefault();drop.classList.remove("over");const f=e.dataTransfer.files[0];if(f)Produtos.setPhoto(f,i)};
    }
  },
  async setPhoto(f,i){
    if(!/^image\//.test(f.type))return toast("Esse ficheiro não é uma imagem.",true);
    const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=URL.createObjectURL(f)});
    const k=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement("canvas");
    c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    URL.revokeObjectURL(img.src);
    Produtos.data[Produtos.tab][i].photo=c.toDataURL("image/jpeg",.82);
    Produtos.openItem(i);Produtos.changed(false);
  },

  slug:s=>String(s||"foto").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"foto",
  async publish(){
    const btn=$("#publish");btn.disabled=true;const repo=GH.siteRepo,d=Produtos.data;
    try{
      const out=clone(d),pending=[];
      for(const k of ["plants","gallery"])out[k].forEach((x,i)=>{if(/^data:/.test(x.photo))pending.push([k,i,x])});
      let n=0;
      for(const [k,i,x] of pending){
        btn.textContent=`A enviar fotos ${++n}/${pending.length}…`;
        const name=k==="plants"?(x.name.en||x.name.es):x.title,path=`img/${Produtos.slug(name)}-${Date.now().toString(36)}.jpg`;
        await GH.putFile(repo,path,x.photo.split(",")[1],`Admin: foto nova ${path}`);
        out[k][i].photo=path;d[k][i].photo=path;
      }
      btn.textContent="A publicar…";
      const remote=await GH.readJSON(repo,"data/catalog.json");
      if(Produtos.sha&&remote.sha!==Produtos.sha&&!confirm("Outra pessoa publicou alterações no catálogo desde que abriu o admin. Publicar as suas mesmo assim e substituir as dela?"))throw new Error("Publicação cancelada. Recarregue a página para ver a versão mais recente.");
      const n2=Produtos.dirtyCount();
      Produtos.sha=await GH.writeJSON(repo,"data/catalog.json",out,remote.sha,`Admin: atualiza catálogo (${n2} alteraç${n2===1?"ão":"ões"})`);
      Produtos.saved=JSON.stringify(out);
      toast("Publicado ✓  O site atualiza em cerca de 1 minuto.");
    }catch(e){toast("Não foi possível publicar: "+e.message,true)}
    finally{Produtos.changed()}
  }
};
window.addEventListener("beforeunload",e=>{if(Produtos.dirtyCount()){e.preventDefault();e.returnValue=""}});
