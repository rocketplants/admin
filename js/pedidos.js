// Pedidos de orçamento — data/pedidos.json in the private data repository.
const Pedidos={
  coll:Object.assign(new Collection("pedidos","data/pedidos.json","pedido"),{prefix:()=>`P-${new Date().getFullYear()}-`,digits:3}),
  STATUS:{novo:"Novo",orcamento:"A preparar orçamento",enviado:"Orçamento enviado",aceito:"Aceite",perdido:"Perdido",cancelado:"Cancelado"},
  ORIGEM:{site:"Formulário do site",email:"Email",telefone:"Telefone",whatsapp:"WhatsApp",feira:"Na feira",indicacao:"Indicação",outro:"Outro"},
  MODAL:{"":"—",aluguel:"Aluguer",compra:"Compra",indefinido:"Ainda não sabe"},
  filter:"abertos",q:"",

  title:p=>[p.feira,p.empresa||p.contato].filter(Boolean).join(" · ")||p.id,
  badge:s=>`<span class="st st-${esc(s||"novo")}">${esc(Pedidos.STATUS[s]||s||"Novo")}</span>`,
  qty:p=>(p.itens||[]).reduce((a,i)=>a+(Number(i.qtd)||0),0),
  isOpen:p=>["novo","orcamento","enviado"].includes(p.status||"novo"),

  render(m){
    const all=Pedidos.coll.items;
    const segs={abertos:["Em aberto",Pedidos.isOpen],...Object.fromEntries(Object.entries(Pedidos.STATUS).map(([k,v])=>[k,[v,p=>(p.status||"novo")===k]])),todos:["Todos",()=>true]};
    const [,test]=segs[Pedidos.filter]||segs.abertos;
    const rows=all.filter(test).filter(p=>!Pedidos.q||norm(JSON.stringify(p)).includes(norm(Pedidos.q)))
      .sort((a,b)=>String(b.recebidoEm||b.createdAt).localeCompare(String(a.recebidoEm||a.createdAt))||String(b.id).localeCompare(String(a.id)));
    m.innerHTML=`
      <div class="toolbar"><h2>Pedidos</h2>
        <input class="search" id="pq" placeholder="Procurar feira, empresa, stand…" value="${esc(Pedidos.q)}">
        <button class="btn btn-leaf" id="pnew">+ Novo pedido</button></div>
      <div class="segs">${Object.entries(segs).map(([k,[l,t]])=>`<button class="seg ${k===Pedidos.filter?"on":""}" data-s="${k}">${l}<i>${all.filter(t).length}</i></button>`).join("")}</div>
      ${rows.length?`<div class="list">${rows.map(p=>`
        <div class="rec" data-id="${esc(p.id)}"><div><div class="t">${esc(Pedidos.title(p))}</div>
          <div class="s">${esc([p.recinto,p.pabellonStand,p.montagem&&"montagem "+fmtDate(p.montagem),Pedidos.qty(p)&&Pedidos.qty(p)+" plantas",Pedidos.ORIGEM[p.origem]].filter(Boolean).join(" · "))}</div></div>
          ${Pedidos.badge(p.status)}<div class="when"><span class="id">${esc(p.id)}</span><br>${fmtDate(p.recebidoEm)}</div></div>`).join("")}</div>`
      :`<div class="empty">${all.length?"Nenhum pedido nesta lista.":"Ainda não há pedidos. Quando chegar um email do formulário do site, clique em “+ Novo pedido” e cole o email."}</div>`}`;
    const q=$("#pq");q.oninput=()=>{Pedidos.q=q.value;Pedidos.render(m);const n=$("#pq");n.focus();n.setSelectionRange(n.value.length,n.value.length)};
    m.querySelectorAll(".seg").forEach(b=>b.onclick=()=>{Pedidos.filter=b.dataset.s;Pedidos.render(m)});
    $("#pnew").onclick=()=>Pedidos.open(null);
    m.querySelectorAll(".rec").forEach(r=>r.onclick=()=>{location.hash="#/pedidos/"+r.dataset.id});
  },

  // Reads the quote email sent by the website form (Web3Forms) and returns the fields it finds.
  parseEmail(text){
    const KEYS={"Empresa":"empresa","Contacto":"contato","Nombre":"contato","Email":"email","Teléfono":"telefone","Cómo nos conoció":"comoConheceu",
      "Feria / evento":"feira","Recinto":"recinto","Pabellón y stand":"pabellonStand","Nº de stand":"pabellonStand","Inicio de la feria":"inicio","Fin de la feria":"fim",
      "Día de montaje":"montagem","Modalidad":"modalidade","Tamaño del stand":"tamanho","Plantas":"plantas","Notas":"notas","Idioma":"idioma"};
    const names=Object.keys(KEYS).sort((a,b)=>b.length-a.length);
    const lines=String(text).replace(/\r/g,"").split("\n");
    const out={};let cur=null;
    for(const raw of lines){
      const line=raw.trim();
      const key=names.find(k=>line===k||line.startsWith(k+":")||line.startsWith(k+"\t")||line.startsWith(k+" :"));
      if(key){cur=KEYS[key];const v=line.slice(key.length).replace(/^\s*[:\t]\s*/,"").trim();out[cur]=v;continue}
      if(cur&&line){out[cur]=out[cur]?out[cur]+"\n"+line:line}
      else if(!line&&cur&&cur!=="plantas"&&cur!=="notas")cur=null;
    }
    const isoDate=v=>{if(!v)return "";const m1=v.match(/(\d{4})-(\d{2})-(\d{2})/);if(m1)return m1[0];const m2=v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m2?`${m2[3]}-${m2[2].padStart(2,"0")}-${m2[1].padStart(2,"0")}`:""};
    ["inicio","fim","montagem"].forEach(k=>{if(k in out)out[k]=isoDate(out[k])});
    if(out.modalidade){const m=norm(out.modalidade);out.modalidade=/alquiler|lloguer|hire/.test(m)?"aluguel":/compra|buy/.test(m)?"compra":"indefinido"}
    for(const k in out)if(out[k]==="—")out[k]="";
    if(out.plantas){
      out.itens=out.plantas.split("\n").map(l=>l.trim()).filter(l=>l&&l!=="—").map(l=>{const m=l.match(/^(\d+)\s*[×x]\s*(.+)$/i);return m?{qtd:Number(m[1]),nome:m[2].trim()}:{qtd:1,nome:l}});
      delete out.plantas;
    }
    return out;
  },

  itemLine:(i={})=>`<div class="line" data-line><input class="in" data-i="nome" list="plantList" placeholder="Planta ou produto" value="${esc(i.nome)}">
    <input class="in" data-i="qtd" type="number" min="0" placeholder="Qtd." value="${esc(i.qtd)}">
    <button class="ic danger" data-rm title="Remover"><svg width="16" height="16"><use href="#i-trash"/></svg></button></div>`,

  form(p){
    const clients=Clientes.coll.items.slice().sort((a,b)=>Clientes.label(a).localeCompare(Clientes.label(b)));
    const venues=(Produtos.data&&Produtos.data.venues||[]).map(v=>v.name);
    const plants=(Produtos.data&&Produtos.data.plants||[]).map(x=>x.name&&(x.name.es||x.name.en)).filter(Boolean);
    return `
      ${!p.id?`<div class="paste"><b>Veio do formulário do site?</b><span class="muted" style="font-size:13px">Copie o texto do email “Presupuesto: …” e cole aqui. Os campos são preenchidos sozinhos.</span>
        <textarea class="in" id="pastebox" rows="3" placeholder="Cole aqui o email…"></textarea><button class="btn btn-dark" id="pasteGo" style="justify-self:start">Preencher a partir do email</button></div>`:""}
      <div class="sec">Estado</div>
      <div class="cols3">${F.sel("status","Estado",p.status||"novo",Pedidos.STATUS)}${F.sel("origem","Origem",p.origem||"site",Pedidos.ORIGEM)}${F.text("recebidoEm","Recebido em",p.recebidoEm||today(),"","date")}</div>
      ${F.text("responsavel","Responsável",p.responsavel||GH.user.login)}
      <div class="sec">Cliente</div>
      <div class="f"><label>Ficha de cliente</label><select class="in" data-f="clienteId" id="pcli"><option value="">— Criar automaticamente ao guardar —</option>${clients.map(c=>`<option value="${esc(c.id)}" ${p.clienteId===c.id?"selected":""}>${esc(Clientes.label(c))}</option>`).join("")}</select>
        <div class="hint">Se ficar em branco, o admin procura um cliente com o mesmo email ou empresa e, se não existir, cria um novo.</div></div>
      <div class="cols2">${F.text("empresa","Empresa",p.empresa)}${F.text("contato","Pessoa de contacto",p.contato)}</div>
      <div class="cols2">${F.text("email","Email",p.email,"","email")}${F.text("telefone","Telefone",p.telefone,"","tel")}</div>
      ${F.text("comoConheceu","Como nos conheceu / indicado por",p.comoConheceu)}
      <div class="sec">Feira e stand</div>
      ${F.text("feira","Feira / evento",p.feira,"p. ej. ISE 2027")}
      <div class="cols2">${F.text("recinto","Recinto",p.recinto,"","text",'list="venueList"')}${F.text("pabellonStand","Pavilhão e stand",p.pabellonStand,"p. ej. Hall 2 · 2B-310")}</div>
      <div class="cols2">${F.text("inicio","Início da feira",p.inicio,"","date")}${F.text("fim","Fim da feira",p.fim,"","date")}</div>
      <div class="cols2">${F.text("montagem","Entrega / montagem",p.montagem,"","date")}${F.text("recolha","Recolha",p.recolha,"","date")}</div>
      <div class="cols2">${F.sel("modalidade","Aluguer ou compra",p.modalidade||"",Pedidos.MODAL)}${F.text("tamanho","Tamanho do stand",p.tamanho)}</div>
      <div class="sec">Plantas pedidas</div>
      <div class="lines" id="plines">${(p.itens&&p.itens.length?p.itens:[{}]).map(i=>Pedidos.itemLine(i)).join("")}</div>
      <button class="link" id="padd" style="justify-self:start">+ Adicionar linha</button>
      <div class="sec">Notas</div>
      ${F.area("notas","Notas do cliente e internas",p.notas,"Acabamento dos vasos, fotos de referência, render…",4)}
      ${p.id?`<div class="sec">Histórico</div>
        ${F.area("_comentario","Adicionar comentário",""," p. ej. Liguei ao cliente, envia o render amanhã",2)}
        <div class="hist">${(p.historico||[]).slice().reverse().map(h=>`<div><small>${fmtDT(h.em)} · ${esc(h.por)}</small>${esc(h.texto)}</div>`).join("")||`<span class="muted">Sem registos.</span>`}</div>
        <p class="muted" style="margin:0;font-size:12px">${esc(p.id)} · criado ${fmtDT(p.createdAt)} por ${esc(p.createdBy)}</p>`:""}
      <datalist id="venueList">${venues.map(v=>`<option value="${esc(v)}">`).join("")}</datalist>
      <datalist id="plantList">${plants.map(v=>`<option value="${esc(v)}">`).join("")}</datalist>`;
  },

  open(id){
    const p=id?clone(Pedidos.coll.get(id)):{status:"novo",origem:"site",recebidoEm:today(),itens:[{}]};
    if(!p)return toast("Pedido não encontrado.",true);
    Drawer.open(id?`${p.id} · ${Pedidos.title(p)}`:"Novo pedido",Pedidos.form(p),
      [...(id?[{label:"Apagar",cls:"btn-quiet",left:true,onClick:()=>Pedidos.remove(p)}]:[]),{label:"Guardar",cls:"btn-flame",onClick:()=>Pedidos.save(p)}]);
    Pedidos.wire(p);
    const snap=()=>JSON.stringify(Pedidos.read(p));let start=snap();
    Drawer.onClose=()=>{const ok=snap()===start||confirm("Há alterações não guardadas. Fechar mesmo assim?");if(ok&&location.hash.startsWith("#/pedidos/"))history.replaceState(null,"","#/pedidos");return ok};
    Pedidos._resetSnap=()=>{start=snap()};
  },
  wire(p){
    const body=$("#dBody");
    $("#padd").onclick=()=>{$("#plines").insertAdjacentHTML("beforeend",Pedidos.itemLine());$("#plines").lastElementChild.querySelector("input").focus()};
    body.addEventListener("click",e=>{const b=e.target.closest("[data-rm]");if(b)b.closest("[data-line]").remove()});
    // Choosing a client fills the empty contact fields.
    $("#pcli").onchange=e=>{const c=Clientes.coll.get(e.target.value);if(!c)return;const ct=(c.contatos||[])[0]||{};
      const set=(k,v)=>{const el=body.querySelector(`[data-f="${k}"]`);if(el&&!el.value&&v)el.value=v};
      set("empresa",c.nome);set("contato",ct.nome);set("email",ct.email||c.email);set("telefone",ct.telefone||c.telefone);set("comoConheceu",c.indicadoPor)};
    const go=$("#pasteGo");
    if(go)go.onclick=()=>{
      const d=Pedidos.parseEmail($("#pastebox").value);
      const n=Object.keys(d).length;if(!n)return toast("Não encontrei os campos do formulário nesse texto.",true);
      for(const [k,v] of Object.entries(d)){const el=body.querySelector(`[data-f="${k}"]`);if(el&&v)el.value=v}
      if(d.itens&&d.itens.length)$("#plines").innerHTML=d.itens.map(i=>Pedidos.itemLine(i)).join("");
      if(d.idioma){const el=body.querySelector('[data-f="notas"]');if(el&&!/Idioma do cliente/.test(el.value))el.value=(el.value?el.value+"\n":"")+"Idioma do cliente: "+d.idioma}
      const m=Clientes.match(d);if(m)$("#pcli").value=m.id;
      body.querySelector('[data-f="origem"]').value="site";
      toast(`Preenchido a partir do email ✓${m?" · cliente "+Clientes.label(m)+" encontrado":""}`);
    };
  },
  read(base){
    const body=$("#dBody"),f=readForm(body);
    const o={...base,...f};delete o._comentario;
    o.itens=[...body.querySelectorAll("#plines [data-line]")].map(l=>({nome:l.querySelector('[data-i="nome"]').value.trim(),qtd:Number(l.querySelector('[data-i="qtd"]').value)||0})).filter(i=>i.nome);
    o._comentario=f._comentario||"";
    return o;
  },
  async save(base){
    const p=Pedidos.read(base),comment=p._comentario;delete p._comentario;
    if(!p.empresa&&!p.contato&&!p.email&&!p.feira)return toast("Preencha pelo menos a empresa, o contacto, o email ou a feira.",true);
    const old=base.id?Pedidos.coll.get(base.id):null;
    p.historico=(old&&old.historico||[]).slice();
    const log=t=>p.historico.push({em:nowIso(),por:GH.user.login,texto:t});
    if(!old)log("Pedido registado"+(p.origem?" ("+Pedidos.ORIGEM[p.origem]+")":""));
    else if((old.status||"novo")!==p.status)log(`Estado: ${Pedidos.STATUS[old.status||"novo"]} → ${Pedidos.STATUS[p.status]}`);
    if(comment)log(comment);
    Drawer.busy(true);
    try{
      if(!p.clienteId&&(p.empresa||p.email||p.contato)){
        let c=Clientes.match(p);
        if(!c){
          c={nome:p.empresa||"",tipo:"expositor",email:"",telefone:"",indicadoPor:p.comoConheceu||"",pais:"España",contatos:[{nome:p.contato||"",email:p.email||"",telefone:p.telefone||""}].filter(x=>x.nome||x.email||x.telefone)};
          await Clientes.coll.save(c,Clientes.label(c));
          log(`Cliente criado: ${Clientes.label(c)} (${c.id})`);
        }
        p.clienteId=c.id;
      }
      await Pedidos.coll.save(p,Pedidos.title(p));
      Drawer.close(true);toast(`Pedido ${p.id} guardado ✓`);
      if(location.hash.startsWith("#/pedidos/"))history.replaceState(null,"","#/pedidos");
      App.render();
    }catch(e){toast("Não foi possível guardar: "+e.message,true)}finally{Drawer.busy(false)}
  },
  async remove(p){
    if(!confirm(`Apagar o pedido ${p.id} (${Pedidos.title(p)})? Isto não se pode desfazer no admin.`))return;
    Drawer.busy(true);
    try{await Pedidos.coll.remove(p.id,Pedidos.title(p));Drawer.close(true);history.replaceState(null,"","#/pedidos");toast("Pedido apagado.");App.render()}
    catch(e){toast("Não foi possível apagar: "+e.message,true)}finally{Drawer.busy(false)}
  }
};
