// Rocket Plants admin — where things live on GitHub.
window.RP_CONFIG={
  org:"rocketplants",
  branch:"main",
  // Private repository with the company's data (orders, clients, …). Only organisation members can read it.
  dataRepo:"rocketplants/rocket-plants-dados",
  // Public website repository. The first one the signed-in member can write to is used for the catalogue.
  siteRepos:["rocketplants/rocket-plants","davimoretto2015-beep/rocket-plants"],
  siteUrl:"https://rocketplants.es/",
  // Opens GitHub's "new fine-grained token" page with the right owner, name and permission filled in.
  tokenUrl:"https://github.com/settings/personal-access-tokens/new?name=Admin%20Rocket%20Plants&description=Acesso%20ao%20admin%20da%20Rocket%20Plants&target_name=rocketplants&expires_in=366&contents=write"
};
