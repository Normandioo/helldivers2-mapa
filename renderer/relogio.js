/* Relógio da exportação quadro a quadro. Só liga na janela de gravação (?gravar=1): até manual() o tempo é o de
   verdade; depois só anda quando quadro() é chamado, 1/60 s por vez. Precisa carregar antes do app.js. */
(() => {
  if (!location.search.includes('gravar')) return;
  const agoraReal = performance.now.bind(performance), dataReal = Date.now;
  const rafReal = window.requestAnimationFrame.bind(window), esperaReal = window.setTimeout.bind(window);
  const PASSO = 1000 / 60;
  let manual = false, t = 0, base = 0, baseData = 0, id = 0;
  const timers = new Map(), rafs = new Map(), css = new WeakMap();
  const agora = () => (manual ? t : agoraReal());
  performance.now = agora;
  Date.now = () => (manual ? Math.round(baseData + (t - base)) : dataReal());
  const marca = (fn, ms, args, cada) => { timers.set(++id, { fn, em: agora() + Math.max(0, +ms || 0), args, cada }); return id; };
  window.setTimeout = (fn, ms, ...a) => marca(fn, ms, a, 0);
  window.setInterval = (fn, ms, ...a) => marca(fn, ms, a, Math.max(1, +ms || 0));
  window.clearTimeout = window.clearInterval = (n) => { timers.delete(n); };
  window.requestAnimationFrame = (fn) => { rafs.set(++id, fn); return id; };
  window.cancelAnimationFrame = (n) => { rafs.delete(n); };
  const roda = (fn, ...a) => { try { fn(...a); } catch (e) { console.error(e); } };
  function anda() {
    const ate = agora();
    for (;;) {
      let n = null, v = null;
      for (const [k, x] of timers) if (x.em <= ate && (!v || x.em < v.em)) { n = k; v = x; }
      if (!v) break;
      if (v.cada) v.em += v.cada; else timers.delete(n);
      roda(v.fn, ...v.args);
    }
    const fila = [...rafs.values()]; rafs.clear();
    for (const fn of fila) roda(fn, ate);
  }
  function bomba() { if (!manual) { anda(); rafReal(bomba); } }
  bomba();
  // animações e transições do CSS não obedecem ao relógio: ficam pausadas e andam junto, quadro a quadro
  function animacoes() {
    for (const a of document.getAnimations()) {
      if (!css.has(a)) { a.pause(); css.set(a, a.currentTime || 0); } else css.set(a, css.get(a) + PASSO);
      a.currentTime = css.get(a);
    }
  }
  window.__relogio = {
    manual() {
      base = t = agoraReal(); baseData = dataReal(); manual = true;
      for (const a of document.getAnimations()) { a.pause(); css.set(a, a.currentTime || 0); }
    },
    async quadro() {
      t += PASSO; anda(); animacoes();
      // dois quadros de verdade para a tela mostrar o que acabou de ser desenhado, antes da foto
      await new Promise((ok) => rafReal(() => rafReal(ok)));
    },
    // depois do último quadro o tempo volta a andar sozinho: o codificador espera por temporizadores
    solta() { manual = false; bomba(); },
    espera: (ms) => new Promise((ok) => esperaReal(ok, ms)),
  };
})();
