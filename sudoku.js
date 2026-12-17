// =====================================================================
//  Sudoku resolvido por COLORAÇÃO DE GRAFOS
//  - Cada célula do tabuleiro é um VÉRTICE (81 vértices, numerados 0..80)
//  - Duas células da mesma linha, coluna ou bloco 3x3 são VIZINHAS (aresta)
//  - Os números de 1 a 9 são as CORES; 0 significa "sem cor" (célula vazia)
// =====================================================================


// ---------------------------------------------------------------------
// 1. MONTAGEM DO GRAFO
// ---------------------------------------------------------------------

// Posição de um vértice v no tabuleiro
function linhaDe(v)  { return Math.floor(v / 9); }
function colunaDe(v) { return v % 9; }
function blocoDe(v)  { return Math.floor(linhaDe(v) / 3) * 3 + Math.floor(colunaDe(v) / 3); }

// Regra de adjacência do Sudoku
function saoVizinhos(a, b) {
  if (a === b) return false;
  return linhaDe(a) === linhaDe(b) || colunaDe(a) === colunaDe(b) || blocoDe(a) === blocoDe(b);
}

// Lista de adjacência: vizinhos[v] = lista dos 20 vizinhos de v
const vizinhos = [];
for (let v = 0; v < 81; v++) {
  vizinhos[v] = [];
  for (let u = 0; u < 81; u++) {
    if (saoVizinhos(v, u)) vizinhos[v].push(u);
  }
}

// Lista de arestas (cada par aparece uma vez): 81 * 20 / 2 = 810 arestas
const arestas = [];
for (let v = 0; v < 81; v++) {
  for (const u of vizinhos[v]) {
    if (u > v) arestas.push([v, u]);
  }
}

// Cor de fundo e cor do texto usadas para desenhar cada número (índice = cor)
const COR_FUNDO = ['', '#e6194b', '#f58231', '#ffe119', '#3cb44b', '#42d4f4', '#4363d8', '#911eb4', '#f032e6', '#9a6324'];
const COR_TEXTO = ['', '#fff',    '#111',    '#111',    '#111',    '#111',    '#fff',    '#fff',    '#111',    '#fff'];


// ---------------------------------------------------------------------
// 2. FUNÇÕES AUXILIARES DE COLORAÇÃO
// ---------------------------------------------------------------------

// Conjunto das cores que já aparecem nos vizinhos de v (cores proibidas para v).
// O tamanho desse conjunto é a SATURAÇÃO de v.
function coresProibidas(cores, v) {
  const proibidas = new Set();
  for (const u of vizinhos[v]) {
    if (cores[u] !== 0) proibidas.add(cores[u]);
  }
  return proibidas;
}

// Quantos vizinhos de v ainda estão sem cor (grau no subgrafo não colorido)
function grauLivre(cores, v) {
  let total = 0;
  for (const u of vizinhos[v]) {
    if (cores[u] === 0) total++;
  }
  return total;
}

// Embaralha uma lista (algoritmo de Fisher-Yates)
function embaralhar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// Escolhe o próximo vértice sem cor. Devolve -1 se todos já têm cor.
//  - "ordem":  o primeiro vértice vazio (linha por linha)
//  - "dsatur": o vértice com MAIOR SATURAÇÃO; empate -> maior grau livre
function escolherVertice(cores, heuristica, ignorar) {
  let melhor = -1, melhorSaturacao = -1, melhorGrau = -1;

  for (let v = 0; v < 81; v++) {
    if (cores[v] !== 0) continue;               // já colorido
    if (ignorar && ignorar.has(v)) continue;    // usado só pelo guloso
    if (heuristica === 'ordem') return v;

    const saturacao = coresProibidas(cores, v).size;
    const grau = grauLivre(cores, v);
    if (saturacao > melhorSaturacao || (saturacao === melhorSaturacao && grau > melhorGrau)) {
      melhor = v;
      melhorSaturacao = saturacao;
      melhorGrau = grau;
    }
  }
  return melhor;
}


// ---------------------------------------------------------------------
// 3. COLORAÇÃO COM RETROCESSO (backtracking)
// ---------------------------------------------------------------------
// pistas: vetor de 81 posições (0 = vazio). As pistas nunca mudam de cor.
// opcoes:
//   maxSolucoes -> para depois de achar essa quantidade (2 = testar unicidade)
//   limite      -> número máximo de tentativas (evita travar)
//   aleatorio   -> tenta as cores em ordem aleatória (usado para gerar tabuleiros)
//   gravar      -> guarda cada passo para a animação
function colorir(pistas, heuristica, opcoes = {}) {
  const cores = pistas.slice();
  const maxSolucoes = opcoes.maxSolucoes || 1;
  const limite = opcoes.limite || 2000000;

  const resultado = {
    solucao: null,      // primeira coloração completa encontrada
    solucoes: 0,        // quantas colorações completas foram achadas
    tentativas: 0,      // quantas vezes uma cor foi atribuída a um vértice
    retrocessos: 0,     // quantas vezes uma cor precisou ser desfeita
    estourou: false,    // true se atingiu o limite de tentativas
    passos: []          // [vértice, cor] de cada passo (cor 0 = desfez)
  };

  function guardarPasso(v, cor) {
    if (opcoes.gravar && resultado.passos.length < 300000) resultado.passos.push([v, cor]);
  }

  // Função recursiva: devolve true quando a busca deve parar
  function tentar() {
    const v = escolherVertice(cores, heuristica);

    // Nenhum vértice sem cor: achamos uma coloração própria completa
    if (v === -1) {
      resultado.solucoes++;
      if (!resultado.solucao) resultado.solucao = cores.slice();
      return resultado.solucoes >= maxSolucoes;
    }

    if (resultado.tentativas >= limite) {
      resultado.estourou = true;
      return true;
    }

    const proibidas = coresProibidas(cores, v);
    let ordemDasCores = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    if (opcoes.aleatorio) embaralhar(ordemDasCores);

    for (const cor of ordemDasCores) {
      if (proibidas.has(cor)) continue;          // um vizinho já tem essa cor

      resultado.tentativas++;
      cores[v] = cor;                            // colore o vértice
      guardarPasso(v, cor);

      if (tentar()) return true;                 // continua com o próximo vértice

      cores[v] = 0;                              // não deu certo: desfaz (retrocesso)
      resultado.retrocessos++;
      guardarPasso(v, 0);
    }
    return false;                                // nenhuma cor serviu: volta um nível
  }

  tentar();
  return resultado;
}


// ---------------------------------------------------------------------
// 4. COLORAÇÃO GULOSA (sem retrocesso) — só para comparação
// ---------------------------------------------------------------------
// Usa a mesma escolha do DSATUR, mas dá a menor cor livre e nunca volta atrás.
// Se um vértice fica sem cor livre, ele é pulado e contado como falha.
function colorirGuloso(pistas) {
  const cores = pistas.slice();
  const semCor = new Set();
  let tentativas = 0;

  while (true) {
    const v = escolherVertice(cores, 'dsatur', semCor);
    if (v === -1) break;

    const proibidas = coresProibidas(cores, v);
    let cor = 1;
    while (cor <= 9 && proibidas.has(cor)) cor++;

    if (cor > 9) semCor.add(v);                  // ficou sem cor possível
    else { cores[v] = cor; tentativas++; }
  }

  return { solucao: cores, tentativas, retrocessos: 0, semCor: semCor.size };
}


// ---------------------------------------------------------------------
// 5. GERAÇÃO DE UM TABULEIRO ALEATÓRIO
// ---------------------------------------------------------------------
// 1) Colore o grafo vazio com cores em ordem aleatória -> grade completa válida.
// 2) Apaga células em ordem aleatória até sobrarem "quantidade" pistas.
// Como as pistas vêm de uma grade completa, sempre existe pelo menos uma solução.
// Se "unica" for true, só apaga uma célula se a solução continuar única.
function gerarTabuleiro(quantidade, unica) {
  const vazio = new Array(81).fill(0);
  const pistas = colorir(vazio, 'dsatur', { aleatorio: true }).solucao;

  const ordem = embaralhar([...Array(81).keys()]);
  let restantes = 81;

  for (const v of ordem) {
    if (restantes <= quantidade) break;

    const corGuardada = pistas[v];
    pistas[v] = 0;

    if (unica) {
      const teste = colorir(pistas, 'dsatur', { maxSolucoes: 2, limite: 100000 });
      if (teste.solucoes !== 1 || teste.estourou) {
        pistas[v] = corGuardada;                 // apagar criaria outra solução: devolve
        continue;
      }
    }
    restantes--;
  }
  return pistas;
}


// ---------------------------------------------------------------------
// 6. VALIDAÇÃO DA SOLUÇÃO
// ---------------------------------------------------------------------
// Uma coloração é válida se: nenhuma aresta liga duas cores iguais,
// nenhum vértice ficou sem cor e todas as pistas continuam iguais.
function validar(cores, pistas) {
  let conflitos = 0;
  for (const [a, b] of arestas) {
    if (cores[a] !== 0 && cores[a] === cores[b]) conflitos++;
  }
  const vazios = cores.filter(c => c === 0).length;
  const pistasMantidas = pistas.every((p, v) => p === 0 || cores[v] === p);

  return {
    valida: conflitos === 0 && vazios === 0 && pistasMantidas,
    texto: conflitos + ' conflitos nas 810 arestas, ' + vazios + ' vértices sem cor, pistas ' +
           (pistasMantidas ? 'preservadas' : 'alteradas')
  };
}

// Executa a função várias vezes (até somar ~15 ms) e devolve o tempo médio
function medirTempo(funcao) {
  const inicio = performance.now();
  let vezes = 0, resultado;
  do {
    resultado = funcao();
    vezes++;
  } while (performance.now() - inicio < 15 && vezes < 200);
  return { resultado, ms: (performance.now() - inicio) / vezes };
}

function formatarTempo(ms) {
  let texto;
  if (ms < 1) texto = Math.max(1, Math.round(ms * 1000)) + ' µs';
  else if (ms < 1000) texto = ms.toFixed(2) + ' ms';
  else texto = (ms / 1000).toFixed(2) + ' s';
  return texto.replace('.', ',');
}

function formatarNumero(n) { return n.toLocaleString('pt-BR'); }


// =====================================================================
// 7. INTERFACE
// =====================================================================

const el = id => document.getElementById(id);

// Estado da tela
let pistas = new Array(81).fill(0);   // cores fixas (pistas)
let cores = new Array(81).fill(0);    // cores mostradas no tabuleiro
let origem = new Array(81).fill('');  // 'pista' | 'algoritmo' | 'usuario' | ''
let selecionado = -1;                 // vértice escolhido (-1 = nenhum)
let atual = -1;                       // vértice destacado na animação
let animacao = null;                  // id do requestAnimationFrame
let disposicao = 'grade';             // desenho do grafo: 'grade' ou 'circulo'

const celulas = [];   // botões do tabuleiro
const circulos = [];  // círculos do grafo (SVG)
const rotulos = [];   // números dentro dos círculos


// ---- 7.1 Tabuleiro ---------------------------------------------------

// Cria 9 blocos 3x3 e coloca cada célula no seu bloco
function criarTabuleiro() {
  const tabuleiro = el('tabuleiro');
  for (let b = 0; b < 9; b++) {
    const bloco = document.createElement('div');
    bloco.className = 'bloco';
    tabuleiro.appendChild(bloco);
  }
  for (let v = 0; v < 81; v++) {
    const celula = document.createElement('button');
    celula.type = 'button';
    celula.className = 'celula';
    celula.addEventListener('click', () => selecionar(v));
    tabuleiro.children[blocoDe(v)].appendChild(celula);
    celulas[v] = celula;
  }

  // Teclado numérico (para celular)
  const teclado = el('teclado');
  for (let cor = 1; cor <= 9; cor++) {
    teclado.innerHTML += '<button type="button" data-cor="' + cor + '" style="--c:' + COR_FUNDO[cor] + '">' + cor + '</button>';
  }
  teclado.innerHTML += '<button type="button" data-cor="0">Apagar</button>';
  teclado.addEventListener('click', e => {
    const botao = e.target.closest('button');
    if (botao) escrever(Number(botao.dataset.cor));
  });
}

// Vértices que estão em conflito (vizinhos com a mesma cor)
function verticesEmConflito() {
  const emConflito = new Set();
  for (const [a, b] of arestas) {
    if (cores[a] !== 0 && cores[a] === cores[b]) { emConflito.add(a); emConflito.add(b); }
  }
  return emConflito;
}

// Atualiza a aparência de uma célula e do vértice correspondente no grafo
function desenharVertice(v, emConflito) {
  const cor = cores[v];
  const celula = celulas[v];

  let classes = 'celula';
  if (cor !== 0) classes += ' ' + origem[v];
  if (v === selecionado) classes += ' selecionada';
  if (selecionado >= 0 && vizinhos[selecionado].includes(v)) classes += ' vizinha';
  if (emConflito.has(v) && origem[v] !== 'pista') classes += ' conflito';
  if (v === atual) classes += ' atual';

  celula.className = classes;
  celula.textContent = cor || '';
  celula.style.setProperty('--c', COR_FUNDO[cor] || 'transparent');
  celula.style.setProperty('--t', COR_TEXTO[cor] || 'inherit');
  celula.setAttribute('aria-label', 'Linha ' + (linhaDe(v) + 1) + ', coluna ' + (colunaDe(v) + 1) + ': ' + (cor || 'vazia'));

  // Vértice no grafo
  const circulo = circulos[v];
  if (!circulo) return;
  circulo.setAttribute('fill', cor ? COR_FUNDO[cor] : 'var(--painel)');
  circulo.setAttribute('stroke', v === selecionado ? 'var(--destaque)' : origem[v] === 'pista' ? 'var(--tinta)' : 'var(--linha)');
  circulo.setAttribute('stroke-width', v === selecionado ? 4 : origem[v] === 'pista' ? 2.5 : 1.2);
  rotulos[v].textContent = disposicao === 'grade' && cor ? cor : '';
  rotulos[v].setAttribute('fill', cor ? COR_TEXTO[cor] : 'var(--tinta)');
}

// Redesenha tudo
function desenharTudo() {
  const emConflito = verticesEmConflito();
  for (let v = 0; v < 81; v++) desenharVertice(v, emConflito);
  desenharArestasDoSelecionado();
  mostrarDetalhes();
  el('qPistas').textContent = pistas.filter(c => c !== 0).length;
}

function selecionar(v) {
  selecionado = (selecionado === v) ? -1 : v;
  desenharTudo();
}

function mensagem(texto, erro) {
  el('mensagem').textContent = texto;
  el('mensagem').className = erro ? 'erro' : '';
}

// Resolução manual: o usuário coloca um número na célula selecionada
function escrever(cor) {
  if (animacao) return;
  if (selecionado < 0) return mensagem('Escolha uma célula vazia primeiro.');
  if (origem[selecionado] === 'pista') return mensagem('Pistas não podem ser alteradas.', true);

  cores[selecionado] = cor;
  origem[selecionado] = cor ? 'usuario' : '';
  desenharTudo();

  if (cores.every(c => c !== 0)) {
    const ok = validar(cores, pistas).valida;
    mensagem(ok ? 'Você resolveu! Nenhum par de vizinhos tem a mesma cor.' : 'Tabuleiro cheio, mas há conflitos (em vermelho).', !ok);
  }
}

// Teclado do computador: números, apagar e setas
document.addEventListener('keydown', e => {
  if (selecionado < 0 || e.target.closest('input, select')) return;
  if (e.key >= '1' && e.key <= '9') escrever(Number(e.key));
  if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') escrever(0);

  const passo = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (passo) {
    e.preventDefault();
    const novo = selecionado + passo;
    const saiuDaLinha = (passo === 1 && colunaDe(selecionado) === 8) || (passo === -1 && colunaDe(selecionado) === 0);
    if (novo >= 0 && novo < 81 && !saiuDaLinha) { selecionado = novo; desenharTudo(); celulas[novo].focus(); }
  }
});


// ---- 7.2 Desenho do grafo (SVG) --------------------------------------

// Posição (x, y) de um vértice no desenho
function posicao(v) {
  if (disposicao === 'grade') return [40 + colunaDe(v) * 65, 40 + linhaDe(v) * 65];
  const angulo = v / 81 * 2 * Math.PI - Math.PI / 2;
  return [300 + 268 * Math.cos(angulo), 300 + 268 * Math.sin(angulo)];
}

// Caminho de uma aresta: curva na grade (para não sobrepor), reta no círculo
function caminhoAresta(a, b) {
  const [x1, y1] = posicao(a), [x2, y2] = posicao(b);
  if (disposicao !== 'grade') return 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const curva = 0.22;
  return 'M' + x1 + ' ' + y1 + 'Q' + (mx - (y2 - y1) * curva) + ' ' + (my + (x2 - x1) * curva) + ' ' + x2 + ' ' + y2;
}

function desenharGrafo() {
  // Todas as 810 arestas, bem claras
  el('gArestas').innerHTML = arestas.map(([a, b]) => '<path d="' + caminhoAresta(a, b) + '"/>').join('');

  // Os 81 vértices
  const raio = disposicao === 'grade' ? 17 : 7.5;
  let svg = '';
  for (let v = 0; v < 81; v++) {
    const [x, y] = posicao(v);
    svg += '<circle cx="' + x + '" cy="' + y + '" r="' + raio + '" data-v="' + v + '"/>';
    svg += '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central"></text>';
  }
  el('gVertices').innerHTML = svg;
  el('gVertices').querySelectorAll('circle').forEach((c, v) => circulos[v] = c);
  el('gVertices').querySelectorAll('text').forEach((t, v) => rotulos[v] = t);

  el('bGrade').setAttribute('aria-pressed', disposicao === 'grade');
  el('bCirculo').setAttribute('aria-pressed', disposicao !== 'grade');
  desenharTudo();
}

// Destaca as 20 arestas do vértice selecionado
function desenharArestasDoSelecionado() {
  el('gDestaque').innerHTML = selecionado < 0 ? '' :
    vizinhos[selecionado].map(u => '<path d="' + caminhoAresta(selecionado, u) + '"/>').join('');
}

// Bolinhas com as cores 1..9 (apagadas as que não estão no conjunto)
function bolinhas(conjunto) {
  let html = '';
  for (let cor = 1; cor <= 9; cor++) {
    const apagada = conjunto && !conjunto.has(cor) ? ' apagada' : '';
    html += '<span class="bolinha' + apagada + '" style="background:' + COR_FUNDO[cor] + ';color:' + COR_TEXTO[cor] + '">' + cor + '</span>';
  }
  return html;
}

// Painel ao lado do grafo com as informações do vértice escolhido
function mostrarDetalhes() {
  const painel = el('detalhes');
  if (selecionado < 0) {
    painel.innerHTML = '<p><b>Nenhum vértice escolhido.</b></p>' +
      '<p>As cores dos vértices são os números do tabuleiro. Vértices com borda escura são pistas: já vêm coloridos e o algoritmo não pode mudá-los.</p>' +
      '<div class="bolinhas">' + bolinhas() + '</div>' +
      '<p class="nota">Na grade as arestas são curvas para não se sobreporem; no círculo aparecem as 810 de uma vez.</p>';
    return;
  }
  const v = selecionado;
  const proibidas = coresProibidas(cores, v);
  const livres = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => !proibidas.has(c));

  painel.innerHTML =
    '<p><b>Vértice v' + v + '</b>: linha ' + (linhaDe(v) + 1) + ', coluna ' + (colunaDe(v) + 1) + ', bloco ' + (blocoDe(v) + 1) +
    (origem[v] === 'pista' ? ' (pista)' : '') + '</p>' +
    '<p>Grau 20: 8 vizinhos na linha, 8 na coluna e 4 só no bloco.</p>' +
    '<p class="sem-margem">Cores já usadas pelos vizinhos (saturação <b>' + proibidas.size + '</b>):</p>' +
    '<div class="bolinhas">' + bolinhas(proibidas) + '</div>' +
    '<p class="sem-margem">Cores livres:</p>' +
    '<div class="bolinhas">' + (livres.length ? bolinhas(new Set(livres)) : '<span class="erro">nenhuma: aqui o algoritmo teria de retroceder</span>') + '</div>';
}


// ---- 7.3 Botões ------------------------------------------------------

function mostrarNumeros(tempo, tentativas, retrocessos) {
  el('qTempo').textContent = tempo;
  el('qTentativas').textContent = tentativas;
  el('qRetrocessos').textContent = retrocessos;
}

function travarBotoes(travar) {
  ['bGerar', 'bResolver', 'bAnimar', 'bUnicidade', 'bLimpar', 'bComparar'].forEach(id => el(id).disabled = travar);
  el('bParar').disabled = !animacao;
}

function mostrarSomentePistas() {
  cores = pistas.slice();
  origem = pistas.map(c => c ? 'pista' : '');
}

function botaoGerar() {
  pararAnimacao();
  const quantidade = Math.min(81, Math.max(17, Number(el('qtdPistas').value) || 30));
  const unica = el('unica').checked;
  mensagem('Gerando…');
  travarBotoes(true);

  // setTimeout deixa a tela mostrar "Gerando…" antes do cálculo
  setTimeout(() => {
    pistas = gerarTabuleiro(quantidade, unica);
    mostrarSomentePistas();
    selecionado = -1;
    mostrarNumeros('—', '—', '—');
    desenharTudo();
    travarBotoes(false);
    el('comparacao').innerHTML = '';

    const obtidas = pistas.filter(c => c !== 0).length;
    if (obtidas > quantidade) mensagem('Não deu para chegar a ' + quantidade + ' pistas com solução única; ficou com ' + obtidas + '.');
    else mensagem('Tabuleiro gerado com ' + obtidas + ' pistas' + (unica ? ' e solução única.' : '. Ele tem solução porque as pistas saíram de uma grade completa.'));
  }, 20);
}

function botaoResolver() {
  pararAnimacao();
  const heuristica = el('algoritmo').value;
  const medida = medirTempo(() => colorir(pistas, heuristica));
  const r = medida.resultado;
  mostrarNumeros(formatarTempo(medida.ms), formatarNumero(r.tentativas), formatarNumero(r.retrocessos));

  if (!r.solucao) return mensagem(r.estourou ? 'Limite de tentativas atingido sem solução.' : 'Este tabuleiro não tem solução.', true);

  mostrarSomentePistas();
  for (let v = 0; v < 81; v++) {
    if (pistas[v] === 0) { cores[v] = r.solucao[v]; origem[v] = 'algoritmo'; }
  }
  selecionado = -1;
  desenharTudo();

  const validacao = validar(cores, pistas);
  mensagem((validacao.valida ? 'Solução válida: ' : 'Solução inválida: ') + validacao.texto + '.', !validacao.valida);
}

// Mostra a coloração passo a passo, inclusive os retrocessos
function botaoAnimar() {
  pararAnimacao();
  const heuristica = el('algoritmo').value;
  const medida = medirTempo(() => colorir(pistas, heuristica));
  const r = colorir(pistas, heuristica, { gravar: true });
  if (!r.solucao) return mensagem('Sem solução para animar.', true);

  mostrarNumeros(formatarTempo(medida.ms), formatarNumero(r.tentativas), formatarNumero(r.retrocessos));
  mostrarSomentePistas();
  selecionado = -1;
  desenharTudo();

  let i = 0, acumulado = 0;
  const conflitos = new Set();

  function quadro() {
    // Velocidade: de 0,1 a 1000 passos por quadro
    acumulado += Math.pow(10, Number(el('velocidade').value) / 25 - 1);
    while (acumulado >= 1 && i < r.passos.length) {
      const [v, cor] = r.passos[i];
      cores[v] = cor;
      origem[v] = cor ? 'algoritmo' : '';
      const anterior = atual;
      atual = v;
      if (anterior >= 0) desenharVertice(anterior, conflitos);
      desenharVertice(v, conflitos);
      acumulado--;
      i++;
    }
    const [v, cor] = r.passos[i - 1] || [0, 0];
    mensagem('Passo ' + formatarNumero(i) + ' de ' + formatarNumero(r.passos.length) + ': ' + (cor ? 'colore' : 'desfaz') + ' v' + v + '.');

    if (i < r.passos.length) {
      animacao = requestAnimationFrame(quadro);
    } else {
      animacao = null;
      atual = -1;
      for (let u = 0; u < 81; u++) if (pistas[u] === 0) { cores[u] = r.solucao[u]; origem[u] = 'algoritmo'; }
      desenharTudo();
      travarBotoes(false);
      const validacao = validar(cores, pistas);
      mensagem('Animação concluída. ' + (validacao.valida ? 'Solução válida: ' : 'Solução inválida: ') + validacao.texto + '.', !validacao.valida);
    }
  }
  animacao = requestAnimationFrame(quadro);
  travarBotoes(true);
}

function pararAnimacao() {
  if (!animacao) return;
  cancelAnimationFrame(animacao);
  animacao = null;
  atual = -1;
  travarBotoes(false);
  desenharTudo();
  mensagem('Animação parada.');
}

// Procura até 2 soluções: se achar só 1 com a busca completa, a solução é única
function botaoUnicidade() {
  const inicio = performance.now();
  const r = colorir(pistas, 'dsatur', { maxSolucoes: 2, limite: 5000000 });
  const tempo = formatarTempo(performance.now() - inicio);
  if (r.estourou) mensagem('Verificação inconclusiva (limite de tentativas).', true);
  else if (r.solucoes >= 2) mensagem('Este tabuleiro tem mais de uma solução (achadas 2 em ' + tempo + ').');
  else if (r.solucoes === 1) mensagem('Solução única: a busca completa só encontrou uma coloração (' + tempo + ').');
  else mensagem('Sem solução.', true);
}

function botaoLimpar() {
  pararAnimacao();
  mostrarSomentePistas();
  mostrarNumeros('—', '—', '—');
  desenharTudo();
  mensagem('Solução apagada. Para resolver à mão, escolha uma célula e digite.');
}

// Roda 3 estratégias no mesmo tabuleiro e mostra barras (escala logarítmica)
function botaoComparar() {
  pararAnimacao();
  const estrategias = [
    { nome: 'DSATUR + retrocesso', descricao: 'vértice mais saturado primeiro', rodar: () => colorir(pistas, 'dsatur') },
    { nome: 'Ordem fixa + retrocesso', descricao: 'linha por linha, da esquerda para a direita', rodar: () => colorir(pistas, 'ordem') },
    { nome: 'DSATUR guloso', descricao: 'sem retrocesso', rodar: () => colorirGuloso(pistas) }
  ];

  const resultados = estrategias.map(e => {
    const medida = medirTempo(e.rodar);
    return { ...e, ms: medida.ms, r: medida.resultado };
  });

  const log = x => Math.log10(x + 1);
  const maiorTempo = Math.max(...resultados.map(x => log(x.ms * 1000)));
  const maiorTentativas = Math.max(...resultados.map(x => log(x.r.tentativas)));

  el('comparacao').innerHTML = resultados.map(x => {
    let situacao;
    if (x.r.semCor) situacao = '<span class="erro">' + x.r.semCor + ' vértices ficaram sem cor</span>';
    else if (x.r.estourou) situacao = '<span class="erro">limite atingido</span>';
    else situacao = '<span class="ok">resolveu</span>';

    const larguraTempo = Math.max(1, log(x.ms * 1000) / maiorTempo * 60);
    const larguraTentativas = Math.max(1, log(x.r.tentativas) / (maiorTentativas || 1) * 60);

    return '<div class="item"><div class="nome">' + x.nome + '<small>' + x.descricao + '</small></div><div>' +
      '<div class="barra"><i style="width:' + larguraTempo + '%"></i>' + formatarTempo(x.ms) + '</div>' +
      '<div class="barra azul"><i style="width:' + larguraTentativas + '%"></i>' + formatarNumero(x.r.tentativas) +
      ' tentativas · ' + formatarNumero(x.r.retrocessos) + ' retrocessos · ' + situacao + '</div></div></div>';
  }).join('') + '<p class="nota">Barras em escala logarítmica. Preto: tempo médio. Azul: tentativas de cor.</p>';
}


// ---- 7.4 Ligação dos botões e início --------------------------------

el('bGerar').onclick = botaoGerar;
el('bResolver').onclick = botaoResolver;
el('bAnimar').onclick = botaoAnimar;
el('bParar').onclick = pararAnimacao;
el('bUnicidade').onclick = botaoUnicidade;
el('bLimpar').onclick = botaoLimpar;
el('bComparar').onclick = botaoComparar;
el('bGrade').onclick = () => { disposicao = 'grade'; desenharGrafo(); };
el('bCirculo').onclick = () => { disposicao = 'circulo'; desenharGrafo(); };
el('gVertices').addEventListener('click', e => {
  const c = e.target.closest('circle');
  if (c) selecionar(Number(c.dataset.v));
});

// O controle deslizante e a caixa numérica de pistas andam juntos
el('qtdPistas').oninput = () => el('qtdPistasNum').value = el('qtdPistas').value;
el('qtdPistasNum').onchange = () => {
  const n = Math.min(81, Math.max(17, Number(el('qtdPistasNum').value) || 17));
  el('qtdPistasNum').value = n;
  el('qtdPistas').value = n;
};

criarTabuleiro();
desenharGrafo();
botaoGerar();
