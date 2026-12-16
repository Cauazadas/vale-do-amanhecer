# Vale do Amanhecer — versão pública

> Estado atual (2026-12-16): teste atual publicado em
> https://reino-de-prisma.vercel.app a pedido explícito de
> Cauã ("Esse teste pode publicar no link"), deployment
> `dpl_FGPaexvw7Ufenp9vLVz3KP7rmWwS`, loader
> `loader-4263a5af93.js`, pacote de 273 arquivos. Novo
> principal LPC (cabelo branco, roupa preta, espada; idle/
> walk 4 direções, slash, hurt, death, sit), Status só com
> Principal + Cabeça de Abóbora + Musculoso (criador
> escondido; emote da Abóbora guardado e NÃO ligado; saves
> com traje removido migram para o principal sem perder
> progresso), sprites revisados 64×64, joystick recortado
> em 5 estados, interface paisagem + giro de tela, 3
> vampiros do Oeste (também na party do servidor) e
> caminhada sincronizada. Online reativado (presença/chat/
> party/casamento/amizade no Neon KV), login/saves Neon e
> saves v3 preservados, sem reset; Pedidos pelo servidor
> (Menu > Suporte e `pedido:` no chat); PWA preservado.
> Invisibilidade para monstros é só do teste e não está
> nesta versão (grep limpo na fonte e no JS ao vivo).
> Créditos LPC preservados em `src/assets/*-credits.txt`.
> Backup do público anterior:
> `~/workspace/backups/vale-publico-antes-publicacao-2026-12-16/`.
> As seções abaixo são o histórico das fases anteriores.

Cópia pública e standalone do jogo, pronta para deploy estático na Vercel
no mesmo link de antes. É o mesmo jogo do estado atual: Coelho Sombrio
como traje inicial, andar nas 4 direções e tocando/clicando no mapa,
praça limpa com o portal no centro, ponte de pedra, chão de folhas e de
pedra bege, água nova, galinhas menores animadas, Taverna do Tom
(casinha azul, plaquinha, Tom em frente, porta original por fora, porta
arqueada pequena por dentro, interior vazio, entrar/sair automático
andando), Floresta Verde, Caverna gótica recortada, missões, batalhas,
inventário, equipamentos, companheiro Cauã jr e chat interno.

## Como o save funciona

- Não tem servidor nem conta: abrir o link cai na tela inicial
  (JOGAR/MENU); JOGAR abre "Selecione o personagem" com 3 slots, cada
  um com progresso próprio no `localStorage` daquele aparelho (chave
  `vale-do-amanhecer:slots:v2`). Quem já tinha herói na chave antiga
  `vale-do-amanhecer:save:v1` vê esse herói no slot 1, sem perder nada.
  Dentro do jogo, o menu é o painel gótico com CONTINUE, OPTION e
  EXIT (sem SAVE/LOAD; o progresso salva sozinho).
- Recarregar a página continua de onde parou, com o mesmo herói.
- Limpar os dados do navegador, usar aba anônima ou trocar de aparelho
  começa outro herói do zero. Não há sincronização entre aparelhos.
- Nenhum progresso de outra pessoa vem embutido nesta cópia.
- Configurações e minimapa ficam só naquele aparelho
  (`vale-do-amanhecer:settings:v1` e
  `vale-do-amanhecer:minimap-open:v1`). Pedidos de alteração vão
  para o servidor (ver "Pedidos de alteração" abaixo); uma cópia
  fica naquele aparelho (`vale-do-amanhecer:pedidos:v1`).

## Arquivos

Site pronto para servir (é isto que vai ao ar):

- `public/index.html` — página do jogo, título "Vale do Amanhecer",
  caminhos relativos (`./assets/...`), funciona em site estático comum.
- `public/favicon.png` — ícone da aba (portal da praça).
- `public/assets/game-<hash>.js` — o jogo inteiro compilado e minificado.
- `public/assets/game-<hash>.css` — estilos compilados.
- `public/assets/*.png` (14 arquivos) — sprites/atlases do jogo com hash
  no nome: caverna, praça, galinha, portal (anel e vórtice), ponte de
  pedra, casinha azul, porta da taverna, Guerreiro Dourado, Coelho
  Sombrio, chão de pedra, chão de folhas e os dois tons de água.
- `vercel.json` — URLs limpas, `index.html` sem cache preso e assets
  com hash em cache longo.

Fonte para gerar de novo (não é servida ao visitante):

- `src/` — código do jogo reaproveitado (`App.tsx`, `game.ts`,
  `characters.ts`, `coelho.ts`, `golden.ts`, `chao.ts`, `theme.css`,
  `src/assets/*.png`), com as adaptações públicas em `src/api.ts`
  (save/pedidos em `localStorage`, sem backend), `src/onescreen.tsx`
  (tela cheia no navegador) e `src/main.tsx`.
- `build.mjs` + `package.json` — `bun build.mjs` (ou
  `bun run build:public`) recompila `public/` a partir de `src/`.
  Precisa de `react`, `react-dom`, `tailwindcss` e
  `bun-plugin-tailwind` instalados nesta pasta; neste workspace, se não
  houver `node_modules` aqui, o build reaproveita o do jogo original só
  durante a compilação. O site gerado não depende disso.

## Deploy

Publicado em https://reino-de-prisma.vercel.app (projeto Vercel
`reino-de-prisma`, produção). Publicar o pacote
`~/workspace/vale-deploy/` no projeto da Vercel serve `public/` como
raiz do site, com as funções `api/presence.js` (multiplayer) e
`api/pedidos.js` (pedidos). Como os arquivos de `public/assets/` têm hash no nome e
o `index.html` vai sem cache preso, uma versão nova entra sem o celular
ficar preso na antiga.

## Multiplayer fase 1 (presença e chat)

- `api/presence.js` (função Vercel) + `src/multiplayer.ts`: jogadores
  online na mesma área se veem andando no mapa (polling de 700ms com
  interpolação), com nome, nível, traje e balão de chat; lista de quem
  está online no painel de chat; mensagens entre jogadores reais em
  azul, separadas do Cauã jr.
- Armazenamento no Vercel Blob já conectado ao projeto
  (`vale-presence/`, `vale-chat/`). Token secreto por aparelho no
  localStorage; o servidor deriva id público por hash e não devolve
  token de ninguém. Presença expira em ~7s sem heartbeat; chat com
  anti-spam de 1 mensagem a cada 1,2s por jogador.
- Personagens/progresso continuam locais por aparelho (3 slots,
  save antigo migra para o slot 1). Sem party/batalha conjunta ainda.
- Pacote de deploy pronto em `~/workspace/vale-deploy/` (imagens
  otimizadas/divididas e JS em partes com loader; ver também a
  seção de pedidos).

## Pedidos de alteração (botão Pedidos)

- No mapa há um botão **Pedidos** ao lado do botão Chat: abre um
  painel com campo de texto (até 500 caracteres) e botão Enviar;
  ao enviar, mostra "Pedido enviado!". O caminho antigo também
  funciona: mensagem começando com `pedido: ...` no chat envia o
  pedido ao servidor (comando solto, sem o prefixo, continua só
  anotado no aparelho, como antes). Uma cópia de cada pedido fica
  na aba Pedidos do chat, naquele aparelho.
- `api/pedidos.js` + `src/pedidos.ts`: `POST /api/pedidos` público
  com o mesmo token de aparelho do multiplayer (o servidor nunca
  devolve token). Salva no Blob privado em `vale-pedidos/` com id,
  texto, nome/nível/vocação do personagem, área (id e nome legível)
  e data/hora do servidor. Validação: texto de 3 a 500 caracteres
  limpo, área e vocação em lista permitida, nível de 1 a 99;
  anti-spam por aparelho (no máximo 1 pedido por minuto e 20 em
  24h, olhando só os pedidos do próprio hash do aparelho).
- Leitura do vigia: `GET /api/pedidos?since=<ts em ms>` exige o
  header `x-vale-pedidos-key`; o servidor guarda só o SHA-256 da
  chave no código e compara o hash em tempo constante. Responde
  `{ ok, now, pedidos: [{ id, texto, personagem, nivel, vocacao,
  area, areaNome, horario, ts }] }` em ordem crescente. Sem chave
  ou com chave errada: `401` e nenhuma lista. `DELETE
  /api/pedidos?id=<id>` com a mesma chave apaga um pedido (usado
  para limpar pedido de teste).
- A chave em texto puro fica fora do código e do pacote de deploy,
  guardada pelo agente vigia; nunca commitar nem publicar a chave.
- Pacote de deploy em `~/workspace/vale-deploy/` (36 arquivos:
  inclui `api/presence.js` e `api/pedidos.js`, imagens otimizadas/
  divididas e JS em partes com loader).

## Cache e contador Online

- Os assets em `/assets/` vão com cache longo e imutável, então
  **todo** arquivo de lá precisa ter nome versionado: CSS e imagens
  já têm hash no nome, e o loader/partes do JS também
  (`loader-<versão>.js`, `game-part<i>-<versão>.txt`, versão = hash
  do JS). Sem isso, o celular fica preso na versão antiga do jogo
  mesmo com o `index.html` novo (foi o que escondeu o multiplayer
  de quem já tinha aberto o link antes). O `index.html` vai sem
  cache preso e aponta para o loader da versão atual.
- No mapa, acima dos botões Chat/Pedidos, há um selo sempre visível
  **"Online: N"** com o número de jogadores reais online (incluindo
  você), atualizado pela presença; a lista com nomes também fica
  sempre no topo do painel de chat.

## Multiplayer fase 2: grupo e batalha conjunta

- `api/party.js` + tipos/chamadas em `src/multiplayer.ts`: grupo de
  até 3 jogadores. Na lista Online do chat, botão **Convidar** ao
  lado de cada jogador; quem recebe vê o convite na tela e aceita ou
  recusa (convite vale 60s). Painel do grupo no mapa mostra membros,
  nível, HP e área; líder (👑) pode expulsar e qualquer um pode
  sair. Nome de membro do grupo aparece verde no mapa.
- Batalha conjunta: encostar num monstro com membros do grupo online
  na mesma área e perto (até 620px) abre a mesma batalha para todos,
  HP do monstro compartilhado (escala +55% por membro extra), turnos
  um de cada vez (atacar/habilidade/poção/fugir só sai ele), log com
  as ações de todos e o monstro atacando um membro no fim de cada
  rodada. Turno parado por 30s é pulado, então desconexão não trava
  a batalha. Servidor valida turno e limita o dano por nível,
  vocação e bônus de equipamento.
- Recompensas: XP e ouro do monstro sobem +60% por membro extra e
  são divididos entre quem participou sem fugir; cada participante
  tem sua própria chance de drop (28%, chefão 100%) e, se já tiver
  o item, ganha +10 de ouro no lugar. Missão de matar monstros e
  chefão contam para todos os participantes.
- Armazenamento no Blob privado: `vale-party/`, `vale-invite/`,
  `vale-party-of/` e `vale-battle/` (batalhas velhas são apagadas
  oportunisticamente após 30 min). Mesmo token de aparelho da fase
  1; nenhum token é devolvido.
- Pacote de deploy regenerado por `make-deploy.py` (38 arquivos,
  incluindo `api/party.js`).

## Correção 2026-12-13: Blob fora do tempo real (cota Hobby)

- Causa do bloqueio: o plano gratuito (Hobby) do Vercel Blob inclui
  só **2.000 operações avançadas/mês** (`put`/`list`) e 10.000
  simples. O polling de presença (700ms, 2 `list` + `put` por
  jogador) e o `state` da party (gravando party + membros a cada
  700ms) queimaram a cota em minutos; escritas passaram a voltar
  500 e o Blob fica bloqueado por ~30 dias a partir do estouro
  (só plano pago destrava antes). Não adiantava só espaçar o poll:
  qualquer presença em Blob estoura 2.000/mês.
- Agora presença, chat, party e batalha conjunta vivem na
  **memória do servidor** em `api/online.js` (endpoint único
  `/api/online`, `channel: presence|party`; `/api/presence` e
  `/api/party` reexportam o mesmo handler para clientes antigos).
  Zero operações de Blob no tempo real. Estado efêmero: presença
  expira em ~7s, party/batalha se desfazem se o servidor
  reiniciar/reciclar a instância; progresso continua no aparelho.
  Polls: presença 800ms, party 1000ms, com interpolação.
- Pedidos: **um arquivo agregado** `vale-pedidos.json` no Blob
  (1 `put` por pedido, leitura do vigia só com `get`, sem `list`)
  com fallback em memória enquanto o Blob estiver bloqueado; ao
  desbloquear, o próximo pedido grava o agregado com tudo que
  chegou. Vigia do WhatsApp a cada 10 min (era 5) para proteger a
  cota de operações simples da leitura.
- Deploy desta correção: `dpl_PAWKzqzMSh4iRaB6Rf7PUd3oybgS`
  (READY, alias oficial), verificado ao vivo com dois clientes:
  presença/movimento, chat, convite/party e batalha conjunta.
- Resiliência às instâncias: como a memória é por instância da
  função, uma resposta pode vir de uma instância que ainda não viu
  o grupo. O cliente mantém grupo/convite por 20s num poll vazio,
  mantém jogadores vistos há menos de 12s na lista Online e tenta
  convite/aceite/início de batalha até 4 vezes. Deploy
  `dpl_2V53TGF7nGihD7tUz5YfpBhCCrrq` (READY, alias oficial),
  verificado com dois clientes contra o servidor ao vivo: convite,
  grupo 2/3, batalha conjunta, vitória com +13 XP/+6 ouro para
  cada um, missão 1/3 para os dois e sair do grupo.

## Regiões do Mamaco (2026-12-13)

- Nova área explorável ao norte da Vila do Amanhecer, pedida de
  dentro do jogo (LeoBR) e aprovada por Cauã após teste. Portal
  azul recortado da imagem de Cauã (`src/assets/portal-azul.png`)
  no fim norte da rua da praça (placa "Regiões do Mamaco") e de
  volta ao sul da área nova (placa "Vila do Amanhecer"); entrar e
  sair andando em direção ao portal.
- Área limpa a pedido de Cauã: sem árvores, matos, arbustos,
  flores nem pedras — só chão de folhas, caminho de terra, lago a
  leste, mirante de pedra ao norte, placas e monstros. `mamaco` entrou nas allowlists de
  `api/online.js` (presença/chat/party/batalha) e
  `api/pedidos.js`, então jogadores se veem online lá também.
- Deploy `dpl_CjSnniMF8JYNxQA635GrQaHSgch5` (produção, alias
  oficial), verificado ao vivo: index com loader versionado novo,
  JS servido com a área, portal-azul 200, dois clientes de teste
  se vendo em `mamaco` com chat entregue (depois removidos com
  leave) e `/api/pedidos` sem chave = 401.

- Monstros da folha que Cauã mandou, recortados da própria folha
  sem redesenhar (`src/assets/atlas-mamaco.png`, 9 fileiras x 10
  quadros, fundo preto e etiquetas removidos): Goblin (Guerreiro),
  Esqueleto, Slime (Verde), Slime (Azul), Aranha, Morcego, Lobo,
  Javali e Golem — 15 espalhados pela região, Golem guardando o
  mirante. Quem dá dano é o mob: exatamente 30 de dano básico e
  60 no crítico (12%), no solo e na batalha em grupo
  (`api/online.js`); fugir deles é mais difícil, 25% de chance
  (contra 72% nos monstros comuns). Dano do herói sem mudança.
- Deploy `dpl_7mH6KH7JZmGV8ABKzQLYPwKfwfs6` (produção, alias
  oficial, loader `loader-7eed382ba3.js`), verificado ao vivo:
  JS servido com região/monstros/dano/fuga, atlas do Mamaco 200,
  dois clientes de teste se vendo em `mamaco` com chat entregue,
  batalha em grupo contra Slime (Verde) com dano exato de 30 do
  mob e fuga falhando, e `/api/pedidos` sem chave = 401 (dados de
  teste removidos com leave).


## Publicação 2026-12-14 (madrugada)

Publicado em produção (deployment `dpl_2jXFf1M8M55HUVrp2qw1D9MZZpzZ`,
loader `loader-2b963f9735.js`) tudo que foi aprovado na versão de
teste até então, EXCETO a invisibilidade para monstros (só do teste):
menu inicial novo, casas/NPCs recortados, portal em arco de pedra,
montaria Raposa de Fogo, velocidades novas, Traje do Criador
exclusivo escondido (só código no prompt de 5 toques; sem
desbloqueio automático no público) e Masmorra do Mamaco com 3
seções e seus mobs (sem drop novo). Multiplayer/pedidos preservados;
servidor aceita áreas da masmorra, style do criador, mounted e os
tipos de monstro atuais com dano exato. Backup da fonte anterior em
`~/workspace/backups/vale-publico-src-antes-publicacao-2026-12-14/`.

## Publicação 2026-12-14 (manhã)

Publicado em produção (deployment `dpl_DDX1xvyTfFX3RN7ECTfxTvctRMaS`,
READY, alias oficial, loader `loader-e18ed92157.js`) o aprovado no
teste desde a publicação da madrugada, EXCETO invisibilidade para
monstros (só do teste, sem opção no público): atributos
distribuíveis (0 inicial, 3 pontos/nível, Resetar grátis), interface
nova do mapa (barras HP/MP recortadas discretas e transparentes,
XP fina + level, painel inferior com joystick dentro e setinhas
inventário/armadura com personagem em proporção normal), minimapa
de exploração preto que abre ao explorar (casas vermelhas, taverna
azul, salvo por personagem/área), Menu tela cheia (Premium e
Platina simulado, Info do personagem, Fórum, Suporte, Logout,
Opções) e seleção de personagem com peças recortadas e dados reais.
Multiplayer/pedidos preservados e verificados ao vivo (dois
clientes se vendo e chat entregue, testes removidos com leave;
`/api/pedidos` sem chave = 401).

## Publicação aprovada 2026-12-14 (tarde) — pacote local, SEM deploy

Implementado localmente em `~/workspace/vale-do-amanhecer-publico/` e
pacote regenerado em `~/workspace/vale-deploy/` (129 arquivos,
~5,2 MB, loader `loader-a3bf9ae1dd.js`). **Ainda não publicado**:
aguarda o deploy ser feito/confirmado à parte. Mescla da fase teste
atual sobre a pública, preservando multiplayer em memória
(`api/online.js`), Pedidos em Menu > Suporte (`api/pedidos.js`, leitura
só com chave, 401 sem ela), PWA/manifest/ícones e cache-busting do
`make-deploy.py`.

- Conteúdo da tarde: casas top-down vermelhas + Forja (taverna azul
  fica), Vilarejo da Paz (portal/spawn, caminho em T de terra, cerca
  fina com passagens, 2 casas rentes, câmera afastada), Calabouço
  (escadas proporcionais, chão/paredes das fotos, Guardião único
  1000/1500 com dois avisos Sim/Não), moça da quest "Mate 20 slimes"
  fora do cercado, portal da praça bloqueado até entregar a quest,
  cristal como checkpoint (sem checkpoint renasce no Vilarejo),
  personagem base pelado masculino/feminino como único começo,
  outros trajes bloqueados e traje do criador escondido (só hash).
- **Sem invisibilidade para monstros** (opção/efeito/default
  removidos; grep limpo em `src/`, `api/` e no JS do pacote).
- **RESET geral**: saves locais antigos são ignorados (coleção v3,
  chaves `vale-do-amanhecer:v3:*` para save/guest/conta/settings/
  minimapa/pedidos); todo mundo começa do zero. Contas do Neon são
  novas/vazias; contas da fase teste Muse não foram tocadas.
- **Conta opcional no Neon** (`api/conta.js`): usa `DATABASE_URL` do
  ambiente via SQL-over-HTTP do Neon (fetch, sem dependência nova),
  cria as tabelas do schema na primeira utilização, senha com scrypt
  + salt, sessão com token aleatório guardado só como SHA-256
  (30 dias), trava após 8 senhas erradas + teto por IP, conflito de
  save fica com o mais recente. Jogar sem conta continua normal;
  "Salvar conta" é a primeira opção do Menu e some depois de
  salvar/logar; personagem registrado só aparece logado.
- `api/online.js`/`api/pedidos.js`: áreas `vilarejo`/`calabouco`,
  estilos `base`/`sombrio` (`manto` antigo vira `sombrio`), mobs de
  party `slime-paz` e `guardiao` (1000/1500, sem drop).
- Verificação local: `bun build.mjs` OK (JS 590,5 KB), typecheck
  strict OK, testes mock de conta/presença/party/pedidos OK, loader
  e assets conferidos, smoke HTTP do `public/` OK. Neon real não foi
  acessado localmente.

## Publicação 2026-12-15 (tarde) — teste atual no link

Publicado em produção às 15:27 (America/Fortaleza), deployment
`dpl_8Rdnw1ZxGgDZEJ5W3DEeK43p3wHF` (READY, alias oficial
`reino-de-prisma.vercel.app`), loader `loader-43cbebe5bc.js`,
pacote de 189 arquivos em `~/workspace/vale-deploy/`. Backup do
público anterior em
`~/workspace/backups/vale-publico-antes-publicacao-2026-12-15/`.

- Fonte pública sincronizada com o teste atual: drops de
  armas/armaduras por raridade, Cavaleiro como principal/padrão e
  Guerreiro da Capa Azul como traje opcional no Status, Fantasma
  da Trilha original em layers no Oeste, casamento online só com
  gold compartilhado (inventário separado) e editor da trilha com
  bloco/terreno 64×64, cabeçalho fixo e rolagem interna.
- Invisibilidade para monstros fora do público: sem efeito, opção
  ou texto no JS servido (grep limpo no pacote e no JS ao vivo).
- Preservados sem reset: saves v3 do aparelho, login/saves no Neon
  (`api/conta.js`), online/presença/chat/party/casamento/amizade
  (`api/online.js` + `api/presence.js`/`api/party.js`), Pedidos
  (`api/pedidos.js`) e PWA (manifest/ícones).
- Verificação ao vivo: index 200 apontando para
  `loader-43cbebe5bc.js`; loader e 12 partes do JS 200, JS
  reconstruído com hash `43cbebe5bc`; manifest/ícones/CSS e
  atlases do Cavaleiro/Capa Azul 200; `/api/conta`
  (`getAccountSave` sem token) 401, `/api/pedidos` sem chave 401 e
  `/api/online` sem token 400 (`token`, sem expor dados). Dois
  clientes descartáveis se viram na presença no Oeste, chat foi
  entregue e lido pelo outro, e os dois saíram com `leave`
  (presença ausente na leitura seguinte; a mensagem de teste fica
  só no histórico até a faxina de 6h do chat).
