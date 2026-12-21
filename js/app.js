// App shell: sign-in, navigation, dashboard and routing (#/pedidos, #/pedidos/P-0001, #/clientes, #/produtos).
const App={
  NAV:[
    ["Geral"],
    ["","Painel","i-home"],
    ["Comercial"],
    ["pedidos","Pedidos","i-inbox"],
    ["orcamentos","Orçamentos","i-doc",true],
    ["clientes","Clientes","i-users"],
    ["agenda","Agenda","i-cal",true],
    ["Operação"],
    ["produtos","Produtos do site","i-leaf"],
    ["stock","Stock","i-box",true],
    ["entradas","Entradas","i-in",true],
    ["Gestão"],
    ["financeiro","Financeiro","i-euro",true]
  ],
  route(){const h=location.hash.replace(/^#\/?/,"").split("/");return {page:h[0]||"",id:decodeURIComponent(h[1]||"")}},

  navCounts(){
    const novos=Pedidos.coll.items.filter(p=>(p.status||"novo")==="novo").length,dirty=Produtos.dirtyCount();
    const {page}=App.route();
    $("#nav").innerHTML=App.NAV.map(([k,l,ic,soon])=>l===undefined?`<div class="grp">${k}</div>`:
      `<a href="#/${k}" class="${page===k?"on":""} ${soon?"soon":""}"><svg width="18" height="18"><use href="#${ic}"/></svg>${l}${soon?"<small>em breve</small>":k==="pedidos"&&novos?`<span class="n">${novos}</span>`:k==="produtos"&&dirty?`<span class="n">${dirty}</span>`:""}</a>`).join("");
  },

  render(){
    const {page,id}=App.route(),m=$("#main");
    App.navCounts();
    if(page==="pedidos"){Pedidos.render(m);if(App.openNew){App.openNew=false;Pedidos.open(null)}else if(id&&!$("#drawer").classList.contains("on"))Pedidos.open(id);return}
    if(page==="clientes")return Clientes.render(m);
    if(page==="produtos")return Produtos.render(m);
    App.dashboard(m);
  },

  dashboard(m){
    const P=Pedidos.coll.items,t=today();
    const by=s=>P.filter(p=>(p.status||"novo")===s);
    const next=P.filter(p=>p.status==="aceito"&&(p.montagem||p.inicio)>=t).sort((a,b)=>String(a.montagem||a.inicio).localeCompare(String(b.montagem||b.inicio))).slice(0,8);
    const recent=P.slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,6);
    const hello=new Date().getHours()<13?"Bom dia":new Date().getHours()<20?"Boa tarde":"Boa noite";
    m.innerHTML=`
      <div class="toolbar"><h2>${hello}, ${esc((GH.user.name||"").split(" ")[0])}</h2><a class="btn btn-leaf" href="#/pedidos" id="dnew">+ Novo pedido</a></div>
      <div class="stats">
        <a class="stat hot" href="#/pedidos" data-f="novo"><b>${by("novo").length}</b><span>Pedidos novos</span></a>
        <a class="stat" href="#/pedidos" data-f="abertos"><b>${by("orcamento").length+by("enviado").length}</b><span>Orçamentos em curso</span></a>
        <a class="stat" href="#/pedidos" data-f="aceito"><b>${by("aceito").length}</b><span>Aceites</span></a>
        <a class="stat" href="#/clientes"><b>${Clientes.coll.items.length}</b><span>Clientes</span></a>
      </div>
      <div class="panel"><h3>Próximas montagens</h3>${next.length?`<div class="rows">${next.map(p=>`<a href="#/pedidos/${esc(p.id)}"><span class="d">${fmtDate(p.montagem||p.inicio)}</span><span>${esc(Pedidos.title(p))}<br><small class="muted">${esc([p.recinto,p.pabellonStand].filter(Boolean).join(" · "))}</small></span><span class="muted">${Pedidos.qty(p)} plantas</span></a>`).join("")}</div>`:`<p class="muted" style="margin:0">Nenhuma montagem marcada. Aparecem aqui os pedidos aceites com data de montagem.</p>`}</div>
      <div class="panel"><h3>Últimos pedidos</h3>${recent.length?`<div class="rows">${recent.map(p=>`<a href="#/pedidos/${esc(p.id)}"><span class="d">${fmtDate(p.recebidoEm)}</span><span>${esc(Pedidos.title(p))}</span>${Pedidos.badge(p.status)}</a>`).join("")}</div>`:`<p class="muted" style="margin:0">Ainda não há pedidos.</p>`}</div>`;
    m.querySelectorAll("[data-f]").forEach(a=>a.addEventListener("click",()=>{Pedidos.filter=a.dataset.f}));
    $("#dnew").addEventListener("click",()=>{App.openNew=true});
  },

  async start(){
    $("#login").classList.add("hidden");$("#shell").classList.remove("hidden");
    $("#me").innerHTML=`<img src="${esc(GH.user.avatar)}" alt=""><span><b>${esc(GH.user.name)}</b>@${esc(GH.user.login)}</span><button id="signOut">Sair</button>`;
    $("#signOut").onclick=$("#signOutM").onclick=App.signOut;
    $("#main").innerHTML=`<div class="empty">A carregar…</div>`;
    const results=await Promise.allSettled([Pedidos.coll.load(),Clientes.coll.load(),Produtos.load()]);
    const failed=results.map((r,i)=>r.status==="rejected"?["pedidos","clientes","catálogo"][i]+": "+r.reason.message:null).filter(Boolean);
    if(failed.length)toast("Não foi possível carregar "+failed.join(" · "),true);
    App.render();
  },
  signOut(){
    if(Produtos.dirtyCount()&&!confirm("Há alterações nos produtos que ainda não foram publicadas. Sair mesmo assim?"))return;
    try{localStorage.removeItem("rp-admin-token")}catch(e){}
    GH.signOut();Produtos.data=null;Produtos.saved="";location.hash="";location.reload();
  },
  showLogin(msg){
    $("#shell").classList.add("hidden");$("#login").classList.remove("hidden");
    const err=$("#loginErr");err.textContent=msg||"";err.classList.toggle("hidden",!msg);
    $("#tokenIn").focus();
  }
};

$("#tokenLink").href=RP_CONFIG.tokenUrl;
$("#signIn").onclick=async()=>{
  const err=$("#loginErr"),t=$("#tokenIn").value.trim();err.classList.add("hidden");
  if(!t){err.textContent="Cole primeiro a sua chave de acesso.";err.classList.remove("hidden");return}
  $("#signIn").disabled=true;$("#signIn").textContent="A entrar…";
  try{
    await GH.signIn(t);
    try{$("#remember").checked?localStorage.setItem("rp-admin-token",t):localStorage.removeItem("rp-admin-token")}catch(e){}
    $("#tokenIn").value="";await App.start();
  }catch(e){GH.signOut();err.textContent=e.message;err.classList.remove("hidden")}
  finally{$("#signIn").disabled=false;$("#signIn").textContent="Entrar"}
};
$("#tokenIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("#signIn").click()});
window.addEventListener("hashchange",()=>{if(!GH.user)return;if($("#drawer").classList.contains("on")&&!App.route().id)Drawer.close();App.render()});

(async()=>{
  let t="";try{t=localStorage.getItem("rp-admin-token")||""}catch(e){}
  if(!t)return App.showLogin();
  try{await GH.signIn(t);await App.start()}
  catch(e){GH.signOut();App.showLogin(e.message)}
})();
