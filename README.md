# Rocket Plants · Admin

Painel interno da Rocket Plants. É um site estático (GitHub Pages) sem servidor próprio: cada pessoa da equipa entra com a sua chave de acesso do GitHub e o admin grava diretamente nos repositórios da organização `rocketplants`.

| O quê | Onde fica |
|---|---|
| Pedidos | `rocketplants/rocket-plants-dados` → `data/pedidos.json` (privado) |
| Clientes e contactos | `rocketplants/rocket-plants-dados` → `data/clientes.json` (privado) |
| Plantas, packs, recintos, galeria, contacto do site | `rocketplants/rocket-plants` → `data/catalog.json` (o site público) |

Cada gravação é um commit com o nome de quem a fez, por isso o histórico do GitHub é também o registo de alterações.

## Entrar
1. Ser membro da organização `rocketplants` no GitHub.
2. Gerar uma chave *fine-grained* (o ecrã de login tem o link e os passos): owner **rocketplants**, *All repositories*, **Contents: Read and write**, validade 1 ano.
3. Na primeira vez, o responsável da organização aprova a chave em *Settings › Personal access tokens › Pending requests*.

## Estrutura
- `index.html` — esqueleto, login e menu
- `css/admin.css` — estilos
- `js/config.js` — nomes dos repositórios e do site
- `js/github.js` — login e leitura/gravação de ficheiros JSON (com nova tentativa se duas pessoas gravarem ao mesmo tempo)
- `js/pedidos.js`, `js/clientes.js`, `js/produtos.js` — módulos
- `js/app.js` — painel inicial e navegação

Próximas etapas: orçamentos em PDF e agenda; stock e entradas; financeiro (controlo interno).
