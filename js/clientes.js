// Clientes e contactos — data/clientes.json in the private data repository.
const Clientes={
  coll:Object.assign(new Collection("clientes","data/clientes.json","cliente"),{prefix:()=>"C-"}),
  TIPOS:{expositor:"Expositor",standista:"Standista / montador",agencia:"Agência de eventos",organizador:"Organizador de feira",outro:"Outro"},
  q:"",tipo:"all",

  label:c=>c?(c.nome||(c.contatos&&c.contatos[0]&&c.contatos[0].nome)||c.email||c.id):"",
  // Finds an existing client by email (any contact) or by company name.
  match({empresa,email}){
    const e=norm(email),n=norm(empresa);
    return Clientes.coll.items.find(c=>e&&[c.email,...(c.contatos||[]).map(x=>x.email)].some(x=>norm(x)===e))
        ||Clientes.coll.items.find(c=>n&&norm(c.nome)===n);
  },

  render(m){
    const items=Clientes.coll.items;
    const rows=items.filter(c=>(Clientes.tipo==="all"||c.tipo===Clientes.tipo)&&(!Clientes.q||norm(JSON.stringify(c)).includes(norm(Clientes.q))))
      .sort((a,b)=>Clientes.label(a).localeCompare(Clientes.label(b)));
    const ped=Pedidos.coll.items;
    m.innerHTML=`
      <div class="toolbar"><h2>Clientes</h2>
        <input class="search" id="cq" placeholder="Procurar empresa, pessoa, email…" value="${esc(Clientes.q)}">
        <select class="pill" id="ctipo"><option value="all">Todos os tipos</option>${Object.entries(Clientes.TIPOS).map(([k,v])=>`<option value="${k}" ${k===Clientes.tipo?"selected":""}>${v}</option>`).join("")}</select>
        <button class="btn btn-leaf" id="cnew">+ Novo cliente</button></div>
      ${rows.length?`<div class="list">${rows.map(c=>{
        const n=ped.filter(p=>p.clienteId===c.id).length,ct=(c.contatos||[])[0]||{};
        return `<div class="rec" data-id="${esc(c.id)}"><div><div class="t">${esc(Clientes.label(c))}</div>
          <div class="s">${esc([Clientes.TIPOS[c.tipo],c.cidade,ct.nome,c.email||ct.email,c.telefone||ct.telefone].filter(Boolean).join(" · "))}</div></div>
          <span class="st ${n?"st-enviado":"st-perdido"}">${n} pedido${n===1?"":"s"}</span><div class="when"><span class="id">${esc(c.id)}</span></div></div>`}).join("")}</div>`
      :`<div class="empty">${items.length?"Nenhum cliente encontrado.":"Ainda não há clientes. Eles são criados aqui ou automaticamente ao registar um pedido."}</div>`}`;
    const q=$("#cq");q.oninput=()=>{Clientes.q=q.value;Clientes.render(m);const n=$("#cq");n.focus();n.setSelectionRange(n.value.length,n.value.length)};
    $("#ctipo").onchange=e=>{Clientes.tipo=e.target.value;Clientes.render(m)};
    $("#cnew").onclick=()=>Clientes.open(null);
    m.querySelectorAll(".rec").forEach(r=>r.onclick=()=>Clientes.open(r.dataset.id));
  },

  contactLine:(c={})=>`<div class="line c4" data-line>
    <input class="in" data-c="nome" placeholder="Nome" value="${esc(c.nome)}"><input class="in" data-c="cargo" placeholder="Cargo" value="${esc(c.cargo)}">
    <input class="in" data-c="email" placeholder="Email" value="${esc(c.email)}"><input class="in" data-c="telefone" placeholder="Telefone" value="${esc(c.telefone)}">
    <button class="ic danger" data-rm title="Remover"><svg width="16" height="16"><use href="#i-trash"/></svg></button></div>`,

  open(id){
    const c=id?clone(Clientes.coll.get(id)):{tipo:"expositor",pais:"España",contatos:[{}]};
    if(!c)return toast("Cliente não encontrado.",true);
    const peds=id?Pedidos.coll.items.filter(p=>p.clienteId===id).sort((a,b)=>String(b.recebidoEm).localeCompare(String(a.recebidoEm))):[];
    Drawer.open(id?Clientes.label(c):"Novo cliente",`
      <div class="sec">Empresa</div>
      ${F.text("nome","Nome da empresa",c.nome,"p. ej. Konami")}
      <div class="cols3">${F.sel("tipo","Tipo",c.tipo,Clientes.TIPOS)}${F.text("nif","NIF / CIF",c.nif)}${F.text("site","Site",c.site,"https://…")}</div>
      <div class="cols2">${F.text("email","Email geral",c.email,"","email")}${F.text("telefone","Telefone geral",c.telefone,"+34 …","tel")}</div>
      <div class="sec">Morada (para orçamentos)</div>
      ${F.text("endereco","Endereço",c.endereco)}
      <div class="cols3">${F.text("cp","Código postal",c.cp)}${F.text("cidade","Cidade",c.cidade)}${F.text("pais","País",c.pais)}</div>
      <div class="sec">Contactos</div>
      <div class="lines" id="clines">${(c.contatos&&c.contatos.length?c.contatos:[{}]).map(x=>Clientes.contactLine(x)).join("")}</div>
      <button class="link" id="cadd" style="justify-self:start">+ Adicionar contacto</button>
      <div class="sec">Outros</div>
      ${F.text("indicadoPor","Indicado por / como nos conheceu",c.indicadoPor)}
      ${F.area("notas","Notas",c.notas)}
      ${id?`<div class="sec">Pedidos (${peds.length})</div>
        ${peds.length?`<div class="rows">${peds.map(p=>`<a href="#/pedidos/${esc(p.id)}"><span class="d">${fmtDate(p.recebidoEm)}</span><span>${esc(Pedidos.title(p))}</span>${Pedidos.badge(p.status)}</a>`).join("")}</div>`:`<p class="muted" style="margin:0">Ainda sem pedidos.</p>`}
        <p class="muted" style="margin:0;font-size:12px">Criado ${fmtDT(c.createdAt)} por ${esc(c.createdBy)} · atualizado ${fmtDT(c.updatedAt)} por ${esc(c.updatedBy)}</p>`:""}`,
      [...(id?[{label:"Apagar",cls:"btn-quiet",left:true,onClick:()=>Clientes.remove(c,peds.length)}]:[]),
       {label:"Guardar",cls:"btn-flame",onClick:()=>Clientes.save(c)}]);
    const body=$("#dBody");
    $("#cadd").onclick=()=>{$("#clines").insertAdjacentHTML("beforeend",Clientes.contactLine());$("#clines").lastElementChild.querySelector("input").focus()};
    body.addEventListener("click",e=>{const b=e.target.closest("[data-rm]");if(b)b.closest("[data-line]").remove()});
    const snap=()=>JSON.stringify(Clientes.read(c));const start=snap();
    Drawer.onClose=()=>snap()===start||confirm("Há alterações não guardadas. Fechar mesmo assim?");
  },
  read(base){
    const body=$("#dBody"),o={...base,...readForm(body)};
    o.contatos=[...body.querySelectorAll("#clines [data-line]")].map(l=>{const x={};l.querySelectorAll("[data-c]").forEach(i=>x[i.dataset.c]=i.value.trim());return x}).filter(x=>x.nome||x.email||x.telefone);
    return o;
  },
  async save(base){
    const c=Clientes.read(base);
    if(!c.nome&&!c.contatos.length)return toast("Preencha pelo menos o nome da empresa ou um contacto.",true);
    Drawer.busy(true);
    try{await Clientes.coll.save(c,Clientes.label(c));Drawer.close(true);toast("Cliente guardado ✓");App.render()}
    catch(e){toast("Não foi possível guardar: "+e.message,true)}finally{Drawer.busy(false)}
  },
  async remove(c,n){
    if(!confirm(`Apagar o cliente “${Clientes.label(c)}”?${n?`\n\nEle tem ${n} pedido(s). Os pedidos ficam guardados, mas sem ligação a este cliente.`:""}`))return;
    Drawer.busy(true);
    try{await Clientes.coll.remove(c.id,Clientes.label(c));Drawer.close(true);toast("Cliente apagado.");App.render()}
    catch(e){toast("Não foi possível apagar: "+e.message,true)}finally{Drawer.busy(false)}
  }
};
