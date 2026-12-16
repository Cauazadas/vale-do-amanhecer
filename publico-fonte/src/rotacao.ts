/* Rotação própria do jogo (2026-12-15): Cauã gira o iPhone e o
   jogo não roda junto — dentro do app a viewport fica travada em
   pé mesmo com o aparelho deitado, então a media query de
   paisagem e a classe vale-paisagem sozinhas não resolvem.
   Aqui o jogo percebe o aparelho deitado e gira o container
   inteiro (o .vale-palco do main.tsx) por conta própria: o
   palco ganha largura/altura trocadas e rotate(±90deg), a
   interface deitada da foto entra junto (vale-paisagem) e os
   toques acompanham — botão é hit-test do navegador, que já
   entende o transform; mapa e joystick convertem a coordenada
   do dedo para a coordenada local do palco girado com
   pontoLocalDoPalco/vetorLocalDoPalco.
   Sinais, nesta ordem: screen.orientation/window.orientation
   quando o sistema deixa eles mudarem; senão o sensor
   (deviceorientation), que continua enxergando o aparelho
   deitado mesmo com a tela travada em pé. No iPhone o sensor
   pede permissão: o pedido sai no primeiro toque no jogo
   (exigência do iOS, precisa de gesto do usuário). Se a
   viewport já estiver deitada (sistema rodou a tela), nada de
   transform: só a interface deitada, como antes.

   Correção do "tela girando sem parar" (2026-12-15): a primeira
   versão lia só o gamma do sensor com limiares fixos. Perto de
   plano (aparelho quase deitado na mão/mesa) o gamma fica
   instável e salta de sinal, e cada salto girava o palco de
   +90 para -90 (ou de volta para 0) com animação — a tela
   rodando sem parar. Agora são três travas juntas:
   1) o sensor é lido como vetor da gravidade (beta + gamma):
      deitado de verdade a gravidade aponta para a lateral do
      aparelho; plano, ela aponta para dentro da tela e a
      leitura é ignorada (mantém o estado atual);
   2) a leitura é suavizada e tem zona morta com histerese
      (entrar no giro exige gravidade lateral dominante, sair
      exige gravidade de volta para baixo);
   3) nenhuma rotação é aplicada na hora: a direção desejada
      precisa ficar estável por um tempo (dwell) e depois de
      girar há um respiro antes do próximo giro. Sinal
      oscilando nunca completa o dwell, então o palco não
      alterna — só gira quando o aparelho realmente deitou ou
      voltou para em pé e ficou lá. */

export type RotacaoPalco = 0 | 90 | -90;

/* rotação já aplicada no palco */
let rotacaoAtual: RotacaoPalco = 0;
/* direção que o sensor está indicando agora (antes do dwell) */
let direcaoSensor: RotacaoPalco = 0;
let ultimoEstado = "";

/* Trava anti-giro-sem-parar: direção desejada esperando
   confirmação e desde quando ela está estável. */
let rotacaoPendente: RotacaoPalco | null = null;
let pendenteDesde = 0;
let ultimoGiroEm = 0;
const DWELL_MS = 550;
/* virar direto de um lado deitado para o outro exige mais
   certeza: é o salto que parecia a tela rodando */
const DWELL_OPOSTO_MS = 1200;
/* respiro depois de girar antes de aceitar o próximo giro */
const RESPIRO_MS = 600;

export function rotacaoDoPalco(): RotacaoPalco {
  return rotacaoAtual;
}

/* Ponto do dedo (clientX/clientY) na coordenada local do
   elemento, já descontando o giro do palco. Sem giro é o
   clientX - rect.left de sempre. Girado, o rect é a caixa
   envolvente (largura/altura trocadas) e o ponto gira de
   volta ao redor do centro. */
export function pontoLocalDoPalco(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): { x: number; y: number; largura: number; altura: number } {
  if (rotacaoAtual === 0) {
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      largura: rect.width,
      altura: rect.height,
    };
  }
  const sx = clientX - (rect.left + rect.width / 2);
  const sy = clientY - (rect.top + rect.height / 2);
  const largura = rect.height;
  const altura = rect.width;
  return rotacaoAtual === 90
    ? { x: largura / 2 + sy, y: altura / 2 - sx, largura, altura }
    : { x: largura / 2 - sy, y: altura / 2 + sx, largura, altura };
}

/* Vetor do dedo (dx/dy na tela) na direção local do palco:
   é o que o joystick usa, para empurrar para cima no jogo
   deitado andar para cima no mapa, não para o lado. */
export function vetorLocalDoPalco(
  dx: number,
  dy: number,
): { x: number; y: number } {
  if (rotacaoAtual === 90) return { x: dy, y: -dx };
  if (rotacaoAtual === -90) return { x: -dy, y: dx };
  return { x: dx, y: dy };
}

/* Direção que o sistema reporta, quando reporta: aparelho
   girado para a esquerda (topo apontando para a esquerda)
   pede o palco girado +90deg para ficar de pé para quem
   segura; para a direita, -90deg. null = sistema diz em pé
   ou não sabe (aí quem manda é o sensor). */
function direcaoDoSistema(): RotacaoPalco | null {
  const orientacao = window.screen?.orientation;
  if (orientacao) {
    if (orientacao.angle === 90) return 90;
    if (orientacao.angle === 270) return -90;
    if (orientacao.type === "landscape-primary") return 90;
    if (orientacao.type === "landscape-secondary") return -90;
  }
  const legado = (window as { orientation?: number }).orientation;
  if (legado === 90) return 90;
  if (legado === -90) return -90;
  return null;
}

function aplicarRotacao() {
  const largura = window.innerWidth;
  const altura = window.innerHeight;
  const viewportDeitada = largura > altura && largura >= 560;
  /* só gira por conta própria em tela de celular em pé: em
     janela larga/deitada o sistema já rodou e o transform
     só atrapalharia */
  const viewportEmPeDeCelular =
    altura > largura && largura <= 900 && altura >= 560;
  const desejada: RotacaoPalco = viewportEmPeDeCelular
    ? (direcaoDoSistema() ?? direcaoSensor)
    : 0;

  /* Dwell anti-oscilação: a direção desejada só vira giro de
     verdade depois de ficar estável o tempo todo. Se o sinal
     fica alternando (sensor instável, sistema flipando), o
     relógio zera a cada troca e nada gira. */
  const agora = Date.now();
  if (desejada === rotacaoAtual) {
    rotacaoPendente = null;
  } else if (rotacaoPendente !== desejada) {
    rotacaoPendente = desejada;
    /* o respiro pós-giro empurra o começo da contagem */
    pendenteDesde = Math.max(agora, ultimoGiroEm + RESPIRO_MS);
    const espera =
      (rotacaoAtual !== 0 && desejada !== 0
        ? DWELL_OPOSTO_MS
        : DWELL_MS) +
      Math.max(0, pendenteDesde - agora) +
      30;
    window.setTimeout(aplicarRotacao, espera);
  } else {
    const dwell =
      rotacaoAtual !== 0 && desejada !== 0 ? DWELL_OPOSTO_MS : DWELL_MS;
    if (agora - pendenteDesde >= dwell) {
      rotacaoAtual = desejada;
      rotacaoPendente = null;
      ultimoGiroEm = agora;
    }
  }

  const paisagem = viewportDeitada || rotacaoAtual !== 0;
  const estado = `${paisagem ? 1 : 0}|${rotacaoAtual}|${largura}x${altura}`;
  if (estado === ultimoEstado) return;
  ultimoEstado = estado;
  const raiz = document.documentElement;
  raiz.classList.toggle("vale-paisagem", paisagem);
  raiz.classList.toggle("vale-girado", rotacaoAtual !== 0);
  raiz.style.setProperty("--vale-vw", `${largura}px`);
  raiz.style.setProperty("--vale-vh", `${altura}px`);
  raiz.style.setProperty("--vale-rotacao", `${rotacaoAtual}deg`);
}

/* Sensor lido como gravidade no aparelho, não como gamma
   solto. Com beta (inclinação frente/trás) e gamma
   (inclinação lateral):
     gx = sin(gamma)·cos(beta)   gravidade para a lateral
     gy = -cos(gamma)·cos(beta)  gravidade para baixo (-1 em pé)
   Em pé: gy perto de -1. Deitado: |gx| perto de 1 (positivo =
   lateral direita para baixo, topo para a direita, palco
   -90deg; negativo = o contrário, palco +90deg). Plano na
   mesa/mão: cos(beta) perto de 0, gx e gy perto de 0 — é aí
   que o gamma sozinho saltava de sinal e girava a tela sem
   parar; aqui a leitura cai na zona morta e o estado fica.
   A leitura ainda é suavizada (média móvel) para tremida da
   mão não trocar a direção indicada. */
let gravidadeX = 0;
let gravidadeY = -1;
let sensorJaLeu = false;

function aoSensor(evento: DeviceOrientationEvent) {
  if (evento.beta === null || evento.gamma === null) return;
  const beta = (evento.beta * Math.PI) / 180;
  const gamma = (evento.gamma * Math.PI) / 180;
  const gx = Math.sin(gamma) * Math.cos(beta);
  const gy = -Math.cos(gamma) * Math.cos(beta);
  if (!sensorJaLeu) {
    sensorJaLeu = true;
    gravidadeX = gx;
    gravidadeY = gy;
  } else {
    gravidadeX += (gx - gravidadeX) * 0.35;
    gravidadeY += (gy - gravidadeY) * 0.35;
  }
  const ax = Math.abs(gravidadeX);
  let nova = direcaoSensor;
  /* deitado: gravidade lateral forte E dominante sobre a de
     baixo (retrato torto a 40° não entra; deitado reclinado
     entra, porque gy some) */
  if (ax >= 0.62 && ax >= Math.abs(gravidadeY) + 0.22) {
    nova = gravidadeX > 0 ? -90 : 90;
  } else if (
    /* em pé de volta: gravidade para baixo, lateral fraca */
    (gravidadeY <= -0.6 && ax <= 0.5) ||
    (gravidadeY <= -0.45 && ax <= 0.32 && gravidadeY < -ax - 0.18)
  ) {
    nova = 0;
  }
  /* fora disso (meio do giro, plano, de cabeça para baixo):
     mantém a direção indicada, sem trocar — mas se há um giro
     esperando confirmação e a leitura voltou para o meio
     (nem deitado, nem em pé), o giro pendente é cancelado:
     é o sinal de que o aparelho está balançando de um lado
     para o outro, não deitando de verdade. Giro já aplicado
     não é desfeito por leitura no meio (plano na mesa mantém
     como estava). */
  if (
    nova === direcaoSensor &&
    rotacaoPendente !== null &&
    ax <= 0.4 &&
    gravidadeY > -0.45
  ) {
    nova = rotacaoAtual;
  }
  if (nova !== direcaoSensor) {
    direcaoSensor = nova;
    aplicarRotacao();
  }
}

type DeviceOrientationComPermissao = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<string>;
};

let sensorLigado = false;
let permissaoPedida = false;

function ligarSensor() {
  if (sensorLigado) return;
  sensorLigado = true;
  window.addEventListener("deviceorientation", aoSensor);
}

/* iPhone: sem permissão o sensor fica mudo, e o pedido só
   vale dentro de um gesto do usuário — sai no primeiro toque
   no jogo. Negou, não pergunta de novo nesta sessão; erro
   (gesto não valeu), tenta no próximo toque. */
function pedirPermissaoSensor() {
  if (permissaoPedida) return;
  const construtor = window.DeviceOrientationEvent as
    | DeviceOrientationComPermissao
    | undefined;
  if (!construtor) return;
  if (typeof construtor.requestPermission !== "function") {
    permissaoPedida = true;
    ligarSensor();
    return;
  }
  permissaoPedida = true;
  construtor
    .requestPermission()
    .then((resposta) => {
      if (resposta === "granted") ligarSensor();
    })
    .catch(() => {
      permissaoPedida = false;
    });
}

export function iniciarRotacao() {
  aplicarRotacao();
  window.addEventListener("resize", aplicarRotacao);
  window.addEventListener("orientationchange", () => {
    aplicarRotacao();
    /* o iOS às vezes só acerta as medidas um instante depois */
    window.setTimeout(aplicarRotacao, 120);
    window.setTimeout(aplicarRotacao, 400);
  });
  window.visualViewport?.addEventListener("resize", aplicarRotacao);
  window.screen?.orientation?.addEventListener("change", aplicarRotacao);
  window
    .matchMedia("(orientation: landscape)")
    .addEventListener("change", aplicarRotacao);
  /* com a tela travada em pé nem sempre chega evento de
     rotação: conferir de tempos em tempos é barato (só mexe
     no DOM quando o estado muda) e garante que girar o
     aparelho gira o jogo — e que o dwell do giro pendente
     completa mesmo sem evento novo */
  window.setInterval(aplicarRotacao, 250);
  const construtor = window.DeviceOrientationEvent as
    | DeviceOrientationComPermissao
    | undefined;
  if (construtor && typeof construtor.requestPermission === "function") {
    window.addEventListener("pointerdown", pedirPermissaoSensor);
    window.addEventListener("click", pedirPermissaoSensor);
  } else {
    ligarSensor();
  }
}
