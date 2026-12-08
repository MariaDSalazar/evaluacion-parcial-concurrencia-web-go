/* Revisar: ejecuta el código en el Go Playground y califica una solución. Lo usan app.js en el navegador y la
   verificación del examen en Node, así que la regla es una sola.
   Calificar = comprobaciones del código (las fichas del concepto, las líneas que deben quedar, nada calculado escrito
   a mano) y luego la salida real normalizada, comparada por huella con sal. */
(function (global) {
  'use strict';
  const te = new TextEncoder();
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const sha = async s => hex(await crypto.subtle.digest('SHA-256', te.encode(s)));
  const num = s => String(Number(s));

  // ───────── lectura del código: sin comentarios, literales aparte
  function partes(src) {
    let codigo = '', i = 0;
    const cadenas = [], etiquetas = [];
    while (i < src.length) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { const f = src.indexOf('*/', i + 2); i = f < 0 ? src.length : f + 2; codigo += ' '; continue; }
      if (c === '"' || c === "'") {
        let j = i + 1, v = '';
        while (j < src.length && src[j] !== c && src[j] !== '\n') {
          if (src[j] === '\\') { const e = src[j + 1]; v += e === 'n' ? '\n' : e === 't' ? '\t' : e; j += 2; } else v += src[j++];
        }
        if (c === '"') cadenas.push(v);
        codigo += c + c; i = j + 1; continue;
      }
      if (c === '`') {
        const f = src.indexOf('`', i + 1), v = src.slice(i + 1, f < 0 ? src.length : f);
        cadenas.push(v); etiquetas.push(v.replace(/\s+/g, ''));
        codigo += '``'; i = f < 0 ? src.length : f + 1; continue;
      }
      codigo += c; i++;
    }
    return { codigo, cadenas, etiquetas };
  }

  const canonNums = s => s.replace(/\d+(\.\d+)?/g, num);

  function fichas(src) {
    const { codigo, etiquetas } = partes(src), t = new Set();
    for (const m of codigo.matchAll(/[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g)) { t.add(m[0]); m[0].split('.').forEach(x => t.add(x)); }
    for (const m of codigo.matchAll(/func\s*\(\s*\w+\s+\*?(\w+)\s*\)\s*(\w+)/g)) t.add(m[1] + '.' + m[2]);
    for (const m of codigo.matchAll(/\bcase\s+([^:]+):/g)) m[1].split(',').forEach(x => t.add('case:' + x.trim()));
    for (const m of codigo.matchAll(/<-\s*([A-Za-z_]\w*)/g)) t.add('recibe:' + m[1]);
    for (const m of codigo.matchAll(/\bif\s+([^{\n]+)\{/g)) {
      const cond = m[1].split(';').pop();
      t.add('cond:' + canonNums(cond.replace(/\s+/g, '')));
    }
    for (const m of codigo.matchAll(/\{([^{}\n]*)\}/g)) t.add('fila:' + canonNums(m[1].replace(/\s+/g, '')));
    etiquetas.forEach(e => t.add('tag:' + e));
    return t;
  }

  // ───────── salida: lo que se compara (sin tiempos, sin rutas del servidor)
  function normalizar(j, prueba) {
    if (j.Errors) return { compila: false, texto: j.Errors.replace(/\.\/prog(_test)?\.go/g, 'main.go').trim() };
    const todo = (j.Events || []).map(e => e.Message).join('').replace(/\r/g, '');
    let ls = todo.split('\n').map(l => l.replace(/\s+$/, ''));
    if (prueba) {
      ls = ls.map(l => {
        let m = l.match(/^--- (PASS|FAIL): (\S+)/); if (m) return `--- ${m[1]}: ${m[2]}`;
        m = l.match(/^\s+\S+\.go:\d+: (.*)$/); if (m) return m[1];
        return /^(PASS|FAIL)$/.test(l) ? l : null;
      }).filter(l => l !== null);
      // go test local repite «FAIL» al final; el Playground no: cuenta solo el primero
      let visto = false;
      ls = ls.filter(l => !/^(PASS|FAIL)$/.test(l) || (!visto && (visto = true)));
    } else {
      const err = (j.Events || []).filter(e => e.Kind === 'stderr').map(e => e.Message).join('');
      const so = (j.Events || []).filter(e => e.Kind !== 'stderr').map(e => e.Message).join('').replace(/\r/g, '').replace(/\n+$/, '');
      ls = so ? so.split('\n').map(l => l.replace(/\s+$/, '')) : [];
      if (j.Status) ls.push(err.split('\n')[0] || ('terminó con código ' + j.Status));
    }
    while (ls.length && ls[ls.length - 1] === '') ls.pop();
    return { compila: true, texto: ls.join('\n') };
  }

  async function ejecutar(src, ms = 20000) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch('https://play.golang.org/compile', { method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ version: '2', body: src, withVet: 'false' }).toString() });
      if (!r.ok) return { red: 'ocupado', estado: r.status };
      return { j: await r.json() };
    } catch (e) {
      return { red: e.name === 'AbortError' ? 'lento' : 'sin conexión' };
    } finally { clearTimeout(t); }
  }

  // ───────── calificación
  const lineaNorm = l => l.trim().replace(/\s+/g, ' ');
  async function estatico(inc, src, sal) {
    const lineas = new Set(src.split('\n').map(lineaNorm));
    for (const c of inc.conservar) if (!lineas.has(lineaNorm(c))) return { ok: false, motivo: 'conservar' };
    const p = partes(src), cuerpoMain = p.codigo.split(/func\s+main\s*\(\s*\)/)[1] || '';
    for (const r of inc.enMain || []) if (new RegExp(r).test(cuerpoMain)) return { ok: false, motivo: 'main' };
    // nada calculado escrito a mano: ni líneas completas de la salida ni sus resultados
    const fijas = new Set(partes(inc.inicial).cadenas.flatMap(c => c.split('\n')).map(lineaNorm));
    const objetivo = inc.salida.split('\n').map(lineaNorm).filter(l => l.length >= 6 && !fijas.has(l));
    const textos = p.cadenas.flatMap(c => c.split('\n')).map(lineaNorm);
    if (textos.some(t => objetivo.some(o => t.includes(o)))) return { ok: false, motivo: 'mano' };
    const numeros = new Set([...p.cadenas.join(' ').matchAll(/\d+(?:\.\d+)?/g), ...p.codigo.matchAll(/\b\d+(?:\.\d+)?/g)].map(m => num(m[0])));
    if (inc.numeros.some(n => numeros.has(num(n)))) return { ok: false, motivo: 'mano' };
    // las fichas del concepto, comparadas por huella
    const mias = [...fichas(src)], usadas = [];
    for (let g = 0; g < inc.grupos.length; g++) {
      let hallada = null;
      for (const f of mias) if (inc.grupos[g].h.includes(await sha(`${sal}|${inc.id}|${f}`))) { hallada = f; break; }
      if (!hallada) return { ok: false, motivo: 'concepto' };
      usadas.push(hallada);
    }
    return { ok: true, usadas };
  }

  async function calificar(inc, src, sal) {
    const e = await estatico(inc, src, sal);
    if (!e.ok) return { listo: true, ok: false, motivo: e.motivo, h8: '' };
    const x = await ejecutar(src);
    if (x.red) return { listo: false, red: x.red };
    const n = normalizar(x.j, inc.test);
    const h = await sha(`${sal}|${inc.id}|${n.compila ? n.texto : 'no compila'}`);
    const ok = n.compila && h === inc.hs;
    return { listo: true, ok, motivo: ok ? '' : (n.compila ? 'salida' : 'compila'), h8: h.slice(0, 8), usadas: e.usadas, salida: n.texto };
  }

  global.Revisar = { partes, fichas, normalizar, ejecutar, estatico, calificar, sha };
})(typeof window !== 'undefined' ? window : globalThis);
