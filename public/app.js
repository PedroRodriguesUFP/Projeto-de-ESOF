import { ObraRepositoryMemoria } from '../src/dados/ObraRepositoryMemoria.js';
import { ProgressoRepositoryLocal } from '../src/dados/ProgressoRepositoryLocal.js';
import { RoteiroRepositoryLocal } from '../src/dados/RoteiroRepositoryLocal.js';
import { ArmazenamentoMemoria } from '../src/dados/ArmazenamentoMemoria.js';
import { RoteiroService } from '../src/servico/RoteiroService.js';
import { CacaTesouroService } from '../src/servico/CacaTesouroService.js';
import { SincronizacaoService } from '../src/servico/SincronizacaoService.js';
import { gerarIdAnonimo } from '../src/dominio/Visitante.js';

const $ = (selector) => document.querySelector(selector);
const IMG_FALLBACK = '/public/img/obras/sem-imagem.svg';
const imgObra = (o, cls) => `<img class="${cls}" src="/${escapeHTML(o.imagem ?? '')}" alt="${escapeHTML(o.titulo)}, ${escapeHTML(o.autor)}" loading="lazy" onerror="this.onerror=null;this.src='${IMG_FALLBACK}'">`;
const escapeHTML = (str) => String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let obrasRepo, roteiros, caca, sincronizacao, idAnonimo, minutos = 30;

// US-02 / RNF01: dados guardados no dispositivo; se o browser bloquear o localStorage, fica só em memória
function obterArmazenamento() {
  try {
    localStorage.setItem('mnsr.teste', '1');
    localStorage.removeItem('mnsr.teste');
    return localStorage;
  } catch {
    return new ArmazenamentoMemoria();
  }
}
const armazenamento = obterArmazenamento();
const roteiroLocal = new RoteiroRepositoryLocal(armazenamento);
const progressoRepo = new ProgressoRepositoryLocal(armazenamento);

// RNF03: identificador anónimo guardado no dispositivo (nunca nome ou email)
idAnonimo = armazenamento.getItem('mnsr.idAnonimo');
if (!idAnonimo) {
  idAnonimo = gerarIdAnonimo();
  armazenamento.setItem('mnsr.idAnonimo', idAnonimo);
}

// US-02: indicador «Modo Offline»
function atualizarEstadoRede() {
  $('#estadoRede').hidden = navigator.onLine;
}
addEventListener('online', () => { atualizarEstadoRede(); sincronizar(); });
addEventListener('offline', atualizarEstadoRede);
atualizarEstadoRede();

// ADR-0001: o Service Worker guarda a aplicação para abrir sem rede
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/public/sw.js', { scope: '/' }).catch(err => console.warn('Service Worker não registado:', err));
}

function pagina(nome) {
  document.querySelectorAll('.page').forEach(el => el.classList.toggle('active', el.id === `page-${nome}`));
  document.querySelectorAll('.nav').forEach(el => el.classList.toggle('active', el.dataset.page === nome));
  $('#sidebar').classList.remove('open');
  scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => pagina(b.dataset.page)));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => pagina(b.dataset.go)));
$('#menuToggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

// US-01 / US-02: roteiros
document.querySelectorAll('.duration').forEach(b => b.addEventListener('click', () => {
  minutos = Number(b.dataset.min);
  document.querySelectorAll('.duration').forEach(x => x.classList.toggle('active', x === b));
}));
function mostrarRoteiro(roteiro, titulo, nota = '') {
  const offline = navigator.onLine ? '' : '<span class="route-total offline-tag">Modo Offline</span>';
  $('#routeResult').innerHTML = `<div class="route-header"><h2>${escapeHTML(titulo)}</h2><span class="route-total">${roteiro.duracaoTotal()} de ${roteiro.minutosDisponiveis} min</span>${offline}</div>${nota ? `<p class="hint">${escapeHTML(nota)}</p>` : ''}${roteiro.paragens.map(p => `<button class="stop" data-ficha="${escapeHTML(p.obra.id)}"><div class="stop-number">${p.ordem}</div>${imgObra(p.obra,'stop-thumb')}<div><h3>${escapeHTML(p.obra.titulo)}</h3><p>${escapeHTML(p.obra.autor)} · Sala ${escapeHTML(p.obra.salaId)} · Piso ${escapeHTML(p.obra.piso)} · ${p.minutos} min · ver ficha</p></div></button>`).join('')}`;
}
async function mostrarRoteiroGuardado() {
  const inicio = performance.now();
  const guardado = await roteiroLocal.obterUltimo();
  if (!guardado) return false;
  const ms = (performance.now() - inicio).toFixed(1);
  const data = new Date(guardado.guardadoEm).toLocaleString('pt-PT');
  mostrarRoteiro(guardado.roteiro, 'O teu último roteiro', `Guardado no dispositivo em ${data} · carregado em ${ms} ms, mesmo sem rede.`);
  return true;
}
$('#generate').addEventListener('click', async () => {
  const result = $('#routeResult');
  if (!roteiros) { result.innerHTML = '<div class="feedback error">O catálogo ainda não foi carregado. É necessária ligação à rede para abrir a aplicação pela primeira vez.</div>'; return; }
  result.innerHTML = '<p class="muted">A gerar roteiro…</p>';
  try {
    const roteiro = await roteiros.gerarRoteiro(minutos, $('#tipoRoteiro').value);
    await roteiroLocal.guardar(roteiro);
    mostrarRoteiro(roteiro, 'O teu roteiro', 'Roteiro guardado no dispositivo: podes consultá-lo sem rede (ex.: piso -1).');
  } catch (err) { result.innerHTML = `<div class="feedback error">${escapeHTML(err.message)}</div>`; }
});

// US-03: ficha completa da obra (foto, autor, ano, técnica, sala, texto e áudio)
function renderWorks(obras, salas) {
  const q = $('#searchWorks').value.trim().toLocaleLowerCase('pt-PT');
  const filtered = obras.filter(o => (`${o.titulo} ${o.autor}`).toLocaleLowerCase('pt-PT').includes(q));
  $('#worksCount').textContent = `${filtered.length} obras`;
  $('#worksGrid').innerHTML = filtered.map(o => `<article class="work"><div class="work-art">${imgObra(o,'work-img')}</div><div class="work-body"><small>${escapeHTML(salas.find(s => s.id === o.salaId)?.nome ?? o.salaId)}</small><h3>${escapeHTML(o.titulo)}</h3><p>${escapeHTML(o.autor)}${o.ano ? ` · ${escapeHTML(o.ano)}` : ''} · ${escapeHTML(o.minutosVisita)} min</p>${o.tecnica ? `<p class="work-tech">${escapeHTML(o.tecnica)}</p>` : ''}<p>${escapeHTML(o.descricao)}</p><button class="outline" data-ficha="${escapeHTML(o.id)}">Ver ficha completa →</button></div></article>`).join('') || '<p>Nenhuma obra encontrada.</p>';
}
const audioDisponivel = () => 'speechSynthesis' in window && speechSynthesis.getVoices().some(v => v.lang?.toLowerCase().startsWith('pt'));
async function abrirFicha(id) {
  const ficha = await obrasRepo?.obterFicha(id);
  if (!ficha) return;
  const aviso = ficha.disponivel ? '' : '<div class="feedback error">Esta obra está numa sala temporariamente fechada.</div>';
  $('#fichaConteudo').innerHTML = `${imgObra(ficha, 'ficha-img')}<p class="eyebrow dark">FICHA DA OBRA</p><h2>${escapeHTML(ficha.titulo)}</h2>${aviso}<dl class="ficha-dados"><dt>Autor</dt><dd>${escapeHTML(ficha.autor)}</dd><dt>Ano</dt><dd>${escapeHTML(ficha.ano || '—')}</dd><dt>Técnica / material</dt><dd>${escapeHTML(ficha.tecnica || '—')}</dd><dt>Localização</dt><dd>${escapeHTML(ficha.sala)} · piso ${escapeHTML(ficha.piso)}</dd><dt>Tempo de visita</dt><dd>${escapeHTML(ficha.minutosVisita)} min</dd></dl><p>${escapeHTML(ficha.descricao)}</p><div class="ficha-audio"><button class="primary" id="ouvirFicha">▶ Ouvir descrição</button><div id="avisoAudio" class="hint"></div></div>`;
  $('#ouvirFicha').addEventListener('click', () => {
    if (!audioDisponivel()) {
      $('#avisoAudio').textContent = 'O áudio não está disponível neste dispositivo (sem voz em português). O resto da ficha continua acessível.';
      return;
    }
    speechSynthesis.cancel();
    const fala = new SpeechSynthesisUtterance(`${ficha.titulo}, de ${ficha.autor}. ${ficha.descricao}`);
    fala.lang = 'pt-PT';
    speechSynthesis.speak(fala);
  });
  $('#ficha').showModal();
}
$('#fecharFicha').addEventListener('click', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); $('#ficha').close(); });
document.addEventListener('click', e => {
  const alvo = e.target.closest('[data-ficha]');
  if (alvo) abrirFicha(alvo.dataset.ficha);
});

// US-04 / US-05: caça ao tesouro, com progresso guardado e sincronizado quando há rede
async function updateProgress() {
  const current = await progressoRepo.obter(idAnonimo);
  const total = await obrasRepo.totalPistas();
  const done = current?.pistasConcluidas ?? 0;
  $('#doneCount').textContent = done;
  $('#totalCount').textContent = `/ ${total} pistas`;
  $('#progressBar').style.width = `${total ? done / total * 100 : 0}%`;
  $('#progressText').textContent = done === total ? 'Fantástico! Completaste o desafio.' : `Faltam ${total - done} pistas para concluir.`;
  const premio = done === total ? await obrasRepo.obterPremio() : null;
  $('#reward').classList.toggle('unlocked', Boolean(premio));
  $('#reward').textContent = premio ? `✦ ${premio.descricao} (exemplo, não resgatável)` : '♧ Recompensa bloqueada';
  const pendente = current && !current.sincronizado;
  $('#syncEstado').textContent = pendente ? 'Progresso guardado no dispositivo · será enviado quando houver rede.' : current ? 'Progresso guardado e sincronizado.' : '';
}
async function sincronizar() {
  if (!sincronizacao || !navigator.onLine) return;
  await sincronizacao.sincronizar(); // se falhar, fica pendente e tenta mais tarde
  if (obrasRepo) await updateProgress();
}
$('#submitQR').addEventListener('click', async () => {
  const codigo = $('#qrCode').value.trim().toUpperCase();
  const out = $('#qrFeedback');
  if (!codigo) { out.innerHTML = '<div class="feedback error">Introduz um código QR.</div>'; return; }
  if (!caca) { out.innerHTML = '<div class="feedback error">O catálogo ainda não foi carregado.</div>'; return; }
  try {
    const r = await caca.lerQR(idAnonimo,codigo);
    out.innerHTML = `<div class="feedback">${r.novaPista ? 'Pista desbloqueada!' : 'Já tinhas encontrado esta pista.'} ${escapeHTML(r.enigma)}</div>`;
    $('#qrCode').value = '';
    await updateProgress();
    sincronizar();
  } catch(err) {out.innerHTML = `<div class="feedback error">${escapeHTML(err.message)}</div>`;}
});
$('#qrCode').addEventListener('keydown', e => {if(e.key === 'Enter') $('#submitQR').click();});
$('#resetHunt').addEventListener('click', async () => {
  await progressoRepo.apagar(idAnonimo);
  idAnonimo = gerarIdAnonimo();
  armazenamento.setItem('mnsr.idAnonimo', idAnonimo);
  $('#qrFeedback').innerHTML = '';
  await updateProgress();
});

// US-06: assistente — a pergunta vai ao servidor, que tem a chave da IA (nunca o browser)
function mensagemChat(classe, html) {
  const div = document.createElement('div');
  div.className = `msg ${classe}`;
  div.innerHTML = html;
  $('#chatLog').append(div);
  div.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return div;
}
function chips(perguntas) {
  return perguntas.map(p => `<button class="chip" data-pergunta="${escapeHTML(p)}">${escapeHTML(p)}</button>`).join('');
}
async function perguntarAssistente(texto) {
  const pergunta = texto.trim();
  if (!pergunta) return;
  mensagemChat('eu', escapeHTML(pergunta));
  const resposta = mensagemChat('bot', '<span class="muted">A pensar…</span>');
  $('#chatEnviar').disabled = true;
  try {
    const res = await fetch('/api/v1/assistente', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pergunta, idAnonimo }),
    });
    const dados = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(dados.erro || `Erro ${res.status} no assistente.`);
    const fontes = dados.obrasCitadas.length ? `<small class="fontes">Fontes no acervo: ${dados.obrasCitadas.map(o => `<button class="link" data-ficha="${escapeHTML(o.id)}">${escapeHTML(o.titulo)}</button>`).join(', ')}</small>` : '';
    const sugestoes = dados.sugestoes.length ? `<div class="chat-chips">${chips(dados.sugestoes)}</div>` : '';
    const modo = dados.dentroDoDominio ? `<small class="modo">${dados.geradaPorIA ? 'Resposta gerada por IA a partir das fichas' : 'Resposta tirada do catálogo (sem IA)'}</small>` : '';
    resposta.innerHTML = `<p>${escapeHTML(dados.texto).replace(/\n/g, '<br>')}</p>${sugestoes}${fontes}${modo}`;
  } catch (err) {
    const msg = err instanceof TypeError ? 'Sem ligação ao servidor: o assistente precisa de rede. As fichas das obras continuam disponíveis.' : err.message;
    resposta.innerHTML = `<span class="erro">${escapeHTML(msg)}</span>`;
  } finally {
    $('#chatEnviar').disabled = false;
  }
}
$('#chatForm').addEventListener('submit', e => {
  e.preventDefault();
  perguntarAssistente($('#chatInput').value);
  $('#chatInput').value = '';
});
$('#page-assistente').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (chip) perguntarAssistente(chip.dataset.pergunta);
});
fetch('/api/v1/assistente/estado').then(r => r.json()).then(e => {
  $('#iaEstado').textContent = e.iaAtiva ? `IA ativa · ${e.modelo}` : 'Modo catálogo (sem IA)';
  $('#iaEstado').classList.toggle('on', e.iaAtiva);
}).catch(() => { $('#iaEstado').textContent = 'Sem ligação ao servidor'; });

// Arranque: primeiro o roteiro guardado (funciona sem rede), depois o catálogo
const temRoteiroGuardado = await mostrarRoteiroGuardado();
try {
  const res = await fetch('/data/catalogo-exemplo.json');
  if (!res.ok) throw new Error('Catálogo indisponível');
  const catalogo = await res.json();
  obrasRepo = new ObraRepositoryMemoria(catalogo);
  roteiros = new RoteiroService(obrasRepo);
  caca = new CacaTesouroService({obraRepository:obrasRepo,progressoRepository:progressoRepo});
  sincronizacao = new SincronizacaoService({
    progressoRepository: progressoRepo,
    remoto: {
      async enviarProgresso(dados) {
        const r = await fetch('/api/v1/progresso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dados) });
        if (!r.ok) throw new Error(`Servidor respondeu ${r.status}`);
      },
    },
  });
  const disponiveis = catalogo.obras.filter(o => obrasRepo.salas.get(o.salaId)?.estaDisponivel());
  $('#searchWorks').addEventListener('input', () => renderWorks(disponiveis, catalogo.salas));
  renderWorks(disponiveis, catalogo.salas);
  await updateProgress();
  sincronizar();
} catch(err) {
  // US-02: sem rede e sem nada guardado, explica que a primeira visita precisa de ligação
  if (!temRoteiroGuardado) {
    $('#routeResult').innerHTML = '<div class="feedback error">Ainda não tens um roteiro guardado. É necessária ligação à rede para abrir a aplicação e gerar o primeiro roteiro.</div>';
  }
  console.error(err);
}
