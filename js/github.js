// GitHub access: sign-in with a member's fine-grained token, JSON files read/written through the Contents API.
const GH={
  token:"",user:null,siteRepo:null,
  b64(str){const b=new TextEncoder().encode(str);let s="";for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(s)},
  unb64(s){return new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\n/g,"")),c=>c.charCodeAt(0)))},

  async api(path,opts={}){
    const url=path.startsWith("http")?path:"https://api.github.com"+path;
    const r=await fetch(url,{...opts,cache:"no-store",headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",Authorization:`Bearer ${GH.token}`,...(opts.headers||{})}});
    if(r.status===204)return null;
    const body=await r.json().catch(()=>({}));
    if(!r.ok)throw Object.assign(new Error(body.message||r.statusText),{status:r.status});
    return body;
  },

  // Reads a JSON file. Returns {data:null,sha:null} when the file doesn't exist yet.
  async readJSON(repo,path){
    try{
      const f=await GH.api(`/repos/${repo}/contents/${path}?ref=${RP_CONFIG.branch}`);
      let text=f.content;
      if(!text||f.encoding==="none"){const b=await GH.api(`/repos/${repo}/git/blobs/${f.sha}`);text=b.content}
      return {data:JSON.parse(GH.unb64(text)),sha:f.sha};
    }catch(e){if(e.status===404)return {data:null,sha:null};throw e}
  },
  async writeJSON(repo,path,data,sha,message){
    const body={message,content:GH.b64(JSON.stringify(data,null,2)+"\n"),branch:RP_CONFIG.branch};if(sha)body.sha=sha;
    const r=await GH.api(`/repos/${repo}/contents/${path}`,{method:"PUT",body:JSON.stringify(body)});
    return r.content.sha;
  },
  async putFile(repo,path,base64,message){
    return GH.api(`/repos/${repo}/contents/${path}`,{method:"PUT",body:JSON.stringify({message,content:base64,branch:RP_CONFIG.branch})});
  },

  // Sign-in: the token must belong to an organisation member who can write to the data repository.
  async signIn(token){
    GH.token=token.trim();
    let user;
    try{user=await GH.api("/user")}catch(e){throw new Error(e.status===401?"Essa chave não é válida ou expirou. Gere uma nova no GitHub.":"Não foi possível falar com o GitHub: "+e.message)}
    let repo;
    try{repo=await GH.api(`/repos/${RP_CONFIG.dataRepo}`)}
    catch(e){
      const m=String(e.message||"");
      if(/approv|pending/i.test(m))throw new Error("A sua chave ainda está à espera de aprovação do responsável pela organização. Peça para ele aprovar em GitHub › rocketplants › Settings › Personal access tokens › Pending requests.");
      if(/fine-grained|forbids access/i.test(m))throw new Error("A organização não aceitou esta chave. Gere a chave com Resource owner = rocketplants.");
      if(e.status===404||e.status===403)throw new Error(`A conta ${user.login} não tem acesso aos dados da Rocket Plants. Confirme que você é membro da organização e que a chave foi gerada para rocketplants com “All repositories”.`);
      throw e;
    }
    if(!repo.permissions||!repo.permissions.push)throw new Error("Esta chave só consegue ler. Gere de novo com Contents: Read and write.");
    GH.user={login:user.login,name:user.name||user.login,avatar:user.avatar_url};
    GH.siteRepo=null;
    for(const r of RP_CONFIG.siteRepos){
      try{const s=await GH.api(`/repos/${r}`);if(s.permissions&&s.permissions.push){GH.siteRepo=s.full_name;break}}catch(e){}
    }
    return GH.user;
  },
  signOut(){GH.token="";GH.user=null;GH.siteRepo=null}
};

// A collection of records kept in one JSON file of the private data repository.
// Every change re-reads the file first, so two people editing different records never overwrite each other.
class Collection{
  constructor(name,path,label){this.name=name;this.path=path;this.label=label;this.items=[];this.sha=null;this.loaded=false}
  async load(){const {data,sha}=await GH.readJSON(RP_CONFIG.dataRepo,this.path);this.items=Array.isArray(data)?data:[];this.sha=sha;this.loaded=true;return this.items}
  get(id){return this.items.find(x=>x.id===id)}
  async mutate(fn,message){
    for(let attempt=0;attempt<3;attempt++){
      const {data,sha}=await GH.readJSON(RP_CONFIG.dataRepo,this.path);
      const items=Array.isArray(data)?data:[];
      const result=fn(items);
      try{
        this.sha=await GH.writeJSON(RP_CONFIG.dataRepo,this.path,items,sha,typeof message==="function"?message():message);
        this.items=items;return result;
      }catch(e){if(e.status!==409&&e.status!==422)throw e}
    }
    throw new Error("Outra pessoa está a gravar ao mesmo tempo. Tente de novo.");
  }
  // Insert or replace by id. Stamps who and when.
  async save(rec,label){
    const isNew=!rec.id||!this.get(rec.id);
    return this.mutate(items=>{
      const stamp={updatedAt:nowIso(),updatedBy:GH.user.login};
      if(!rec.id)rec.id=this.nextId(items);
      const i=items.findIndex(x=>x.id===rec.id);
      if(i<0){Object.assign(rec,{createdAt:nowIso(),createdBy:GH.user.login},stamp);items.push(rec)}
      else{Object.assign(rec,stamp);items[i]=rec}
      return rec;
    },()=>`Admin: ${isNew?"novo":"atualiza"} ${this.label} ${rec.id}${label?" · "+label:""}`);
  }
  async remove(id,label){
    return this.mutate(items=>{const i=items.findIndex(x=>x.id===id);if(i>=0)items.splice(i,1)},`Admin: apaga ${this.label} ${id}${label?" · "+label:""}`);
  }
  // Next number after the highest one with the same prefix (e.g. C-0007 → C-0008, P-2026-012 → P-2026-013).
  nextId(items){const p=this.prefix(),w=this.digits||4;return p+String(items.filter(x=>String(x.id).startsWith(p)).reduce((m,x)=>Math.max(m,parseInt(String(x.id).slice(p.length),10)||0),0)+1).padStart(w,"0")}
  prefix(){return ""}
}
