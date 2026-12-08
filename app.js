/* Gopher de Guardia: examen práctico del parcial. Cada incidente es un programa que se corrige o completa en el
   editor y se ejecuta con el Go Playground. Al aplicar la solución, revisar.js comprueba el código y la salida real.
   Al final: nota sobre 2, retroalimentación por área e informe con código de verificación para el docente.
   arte.js aporta gopher(), ICONO y otras globales: aquí todo va dentro de una función. */
(function () {
  'use strict';
  const CLAVE = 'gguardia-v3', DURACION = 60 * 60 * 1000, ESPERA = 3000;
  const AREAS = DATOS.areas, IDS = DATOS.ids;
  const app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let st = null, ex = null, reloj = null, latido = null, serie = [], panel = null, ultimaEj = 0, portapapeles = '', guardarTarde = null;

  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
  const guardar = () => localStorage.setItem(CLAVE, JSON.stringify(st));
  const fnv = s => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  const b64url = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const mmss = ms => { const t = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const MENORES = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
  const bonito = s => s.trim().toLowerCase().replace(/\s+/g, ' ').split(' ')
    .map((w, i) => i && MENORES.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const MOTIVO = {
    conservar: 'Se cambiaron o borraron líneas que debían quedar tal cual (los datos o la prueba).',
    main: 'main sigue usando directamente un dato privado.',
    mano: 'El código trae escrita a mano parte de la salida o un resultado que debía calcular el programa.',
    concepto: 'El código no usa lo que pide el requisito.',
    salida: 'La salida del programa no coincide con la esperada.',
    compila: 'El código no compila.',
  };

  // barajado con semilla de la sesión: el mismo orden al recargar, otro en cada sesión nueva
  function barajar(n, clave) {
    let a = 2166136261;
    for (const c of st.semilla + '|' + clave) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0;
    const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const p = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p;
  }

  function gopherGuardia(ojos = 'normal', clase = 'gopher-guardia', boca = 'dientes') {
    const k = 'stroke="#1b2a3a" stroke-width="3"';
    return `<svg viewBox="-4 -4 128 140" class="${clase}" role="img" aria-label="El gopher de guardia con audífonos">${gopher({ ojos, boca })}
      <path d="M20 52 C20 2 100 2 100 52" fill="none" stroke="#1b2a3a" stroke-width="8" stroke-linecap="round"/>
      <path d="M20 52 C20 2 100 2 100 52" fill="none" stroke="#3b5470" stroke-width="4" stroke-linecap="round"/>
      <rect x="10" y="44" width="17" height="27" rx="7" fill="#EAAA00" ${k}/><rect x="93" y="44" width="17" height="27" rx="7" fill="#EAAA00" ${k}/>
      <path d="M18 70 C22 88 34 93 47 91" fill="none" ${k}/><circle cx="49" cy="91" r="4.5" fill="#3b5470" ${k}/></svg>`;
  }

  // ───────── inicio
  function armar() {
    const orden = barajar(DATOS.incidentes.length, 'incidentes');
    ex = { nombre: st.nombre + ' ' + st.apellido, incidentes: orden.map(k => DATOS.incidentes[k]) };
  }

  function iniciar() {
    const g = leer();
    if (g && g.semilla) {
      st = g; armar();
      // se ocultó y no volvió en 3 s: salió de la página (una recarga normal vuelve antes)
      if (st.oculto && !st.fin) { if (Date.now() - st.oculto > 3000) st.sal++; st.oculto = null; guardar(); }
      return st.fin ? informe() : tablero();
    }
    portada();
  }

  function portada() {
    app.innerHTML = `<section class="portada">
      <div>
        <p class="sub">Programación Orientada a Objetos · Evaluación del parcial</p>
        <h1>Gopher de Guardia</h1>
        <p>Es la noche del lanzamiento de la nueva versión de <b>Billetera Gopher</b>, una billetera digital. Usted está de guardia:
        en el tablero de monitoreo hay <b>seis servicios caídos</b> y <b>18 incidentes</b> abiertos. Cada incidente trae el código real
        del servicio en un editor: corríjalo o complételo, ejecútelo con Go y, cuando dé la salida esperada, aplique la solución.</p>
        <ul class="reglas">
          <li>Tiene <b>60 minutos</b>. Al terminar el tiempo, el examen se cierra y se califica lo aplicado.</li>
          <li>Puede ejecutar el código las veces que quiera, pero cada incidente admite <b>una sola solución aplicada</b>.</li>
          <li>El editor no acepta texto pegado desde fuera del examen, y cada salida de esta pestaña queda registrada.</li>
          <li>Las seis áreas pesan lo mismo y la nota es sobre <b>2.00</b>. Al final verá su nota y en qué debe reforzar.</li>
        </ul>
      </div>
      <div>
        <div class="escena">${gopherGuardia('normal')}<div class="pantallas"><span></span><span></span><span></span></div></div>
        <form class="tarjeta" id="fInicio" autocomplete="off">
          <label for="nom">Nombres</label><input id="nom" class="txt" maxlength="40" spellcheck="false">
          <label for="ape">Apellidos</label><input id="ape" class="txt" maxlength="40" spellcheck="false">
          <button class="btn" id="empezar" type="submit">${ICONO.rayo} Empezar la guardia (60 minutos)</button>
          <p class="aviso" id="aviso" role="alert"></p>
        </form>
      </div>
    </section>`;
    ['nom', 'ape'].forEach(i => bloquearPegar(document.getElementById(i)));
    document.getElementById('fInicio').addEventListener('submit', e => {
      e.preventDefault();
      const n = bonito(document.getElementById('nom').value).replace(/[|~]/g, ''), a = bonito(document.getElementById('ape').value).replace(/[|~]/g, '');
      if (n.length < 2 || a.length < 2) { document.getElementById('aviso').textContent = 'Escriba sus nombres y sus apellidos tal como aparecen en Canvas.'; return; }
      const sem = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join('');
      st = { nombre: n, apellido: a, semilla: sem, inicio: Date.now(), r: {}, cod: {}, sal: 0, oculto: null, fin: null };
      guardar(); armar(); tablero();
    });
  }

  // ───────── tablero
  const porArea = a => ex.incidentes.filter(i => i.area === a);
  const aciertos = () => ex.incidentes.filter(i => st.r[i.id] && st.r[i.id].ok).length;
  const respondidos = () => ex.incidentes.filter(i => st.r[i.id]).length;
  const restante = () => DURACION - (Date.now() - st.inicio);
  function disponibilidad() {
    const pend = 18 - respondidos(), mal = respondidos() - aciertos();
    return (99.9 - 1.9 * pend - 1.2 * mal).toFixed(1);
  }

  function tablero() {
    if (restante() <= 0) return finalizar();
    app.innerHTML = `<header class="barra">
      <span class="marca">${gopherGuardia(aciertos() >= respondidos() - aciertos() ? 'normal' : 'triste', 'gopher-mini')} Billetera Gopher · Centro de operaciones</span>
      <span class="quien">De guardia: ${esc(ex.nombre)}</span><span class="esp"></span>
      <span class="metrica"><b id="disp">${disponibilidad()} %</b><small>Disponibilidad</small></span>
      <span class="metrica"><b id="resp">${respondidos()} / 18</b><small>Incidentes atendidos</small></span>
      <span class="metrica reloj" id="relojBox"><b id="reloj">${mmss(restante())}</b><small>Tiempo restante</small></span>
    </header>
    <div id="banda"></div>
    <section class="tablero">
      <div>
        <div class="servicios">${AREAS.map((a, k) => tarjetaServicio(a, k)).join('')}</div>
        <div class="grafico"><h3><span>Transacciones por segundo</span><span id="tps"></span></h3>
          <svg viewBox="0 0 400 130" preserveAspectRatio="none" aria-hidden="true"><polyline id="linea" fill="none" stroke="#6AD7E5" stroke-width="2.5"/>
          <polyline id="area" fill="rgba(106,215,229,.12)" stroke="none"/></svg></div>
        <div class="pie-tablero"><span>Toque un incidente de la cola para atenderlo.</span>
          <button class="btn sec" id="terminar">${ICONO.informe} Terminar la guardia</button></div>
        <div id="confTerm"></div>
      </div>
      <div class="cola"><h3><span>Cola de incidentes</span><span>${18 - respondidos()} abiertos</span></h3>
        <ol>${ex.incidentes.map(i => ticket(i)).join('')}</ol></div>
    </section>`;
    app.querySelectorAll('.tk').forEach(b => b.onclick = () => abrirIncidente(b.dataset.id));
    document.getElementById('terminar').onclick = () => {
      const c = document.getElementById('confTerm'), pend = 18 - respondidos();
      c.innerHTML = `<div class="confirma">${pend ? `Quedan <b>${pend}</b> incidentes sin solución aplicada y contarán como no resueltos. ` : ''}¿Cerrar la guardia y ver su informe?
        <div class="acciones"><button class="btn peligro" id="siTerm">Sí, terminar</button><button class="btn sec" id="noTerm">Seguir</button></div></div>`;
      document.getElementById('siTerm').onclick = finalizar;
      document.getElementById('noTerm').onclick = () => { c.innerHTML = ''; };
    };
    bandaSalidas();
    arrancarReloj();
  }

  function tarjetaServicio(a, k) {
    const r = porArea(k).map(i => st.r[i.id]);
    const todos = r.every(Boolean), bien = r.filter(x => x && x.ok).length;
    const cls = !todos ? '' : bien === 3 ? 'sano' : 'degradado';
    const est = !todos ? (r.some(Boolean) ? 'En atención' : 'Caído') : bien === 3 ? 'Operativo' : 'Degradado';
    return `<div class="serv ${cls}" id="serv${k}"><h3>${esc(a.servicio)}</h3><div class="tema">${esc(a.tema)} · semana ${esc(a.semanas)}</div>
      <div class="estado">${est}</div><div class="puntitos">${r.map(x => `<i class="${x ? (x.ok ? 'ok' : 'mal') : ''}"></i>`).join('')}</div></div>`;
  }

  function ticket(i) {
    const r = st.r[i.id], cls = r ? (r.ok ? 'ok' : 'mal') : '';
    const est = r ? (r.ok ? 'RESUELTO' : 'ESCALADO') : (st.cod[i.id] ? 'EN CURSO' : 'ABIERTO');
    return `<li><button class="tk ${cls}" data-id="${i.id}"><span class="id">${i.inc}</span>
      <span class="tt">${esc(i.titulo)}<span class="sv">${esc(AREAS[i.area].servicio)}</span></span><span class="est">${est}</span></button></li>`;
  }

  function arrancarReloj() {
    clearInterval(reloj); clearInterval(latido);
    reloj = setInterval(() => {
      const r = restante(), el = document.getElementById('reloj');
      if (el) { el.textContent = mmss(r); document.getElementById('relojBox').classList.toggle('poco', r < 5 * 60 * 1000); }
      const rp = document.getElementById('relojPanel'); if (rp) rp.textContent = mmss(r);
      if (r <= 0) finalizar();
    }, 1000);
    if (!serie.length) for (let k = 0; k < 40; k++) serie.push(base() * (0.9 + Math.random() * 0.2));
    pintarSerie();
    latido = setInterval(() => { serie.push(base() * (0.9 + Math.random() * 0.2)); serie.shift(); pintarSerie(); }, 1500);
  }
  const base = () => 60 + 520 * (aciertos() / 18) - 15 * (respondidos() - aciertos());
  function pintarSerie() {
    const l = document.getElementById('linea'); if (!l) return;
    const pts = serie.map((v, k) => `${(k / 39 * 400).toFixed(1)},${(125 - Math.max(5, v) / 620 * 115).toFixed(1)}`);
    l.setAttribute('points', pts.join(' '));
    document.getElementById('area').setAttribute('points', '0,130 ' + pts.join(' ') + ' 400,130');
    document.getElementById('tps').textContent = Math.round(serie[serie.length - 1]) + ' tps';
  }

  function bandaSalidas() {
    const b = document.getElementById('banda');
    if (b) b.innerHTML = st.sal ? `<p class="banda">Ha salido de esta pestaña ${st.sal} ${st.sal === 1 ? 'vez' : 'veces'}. Queda registrado en su informe.</p>` : '';
  }

  // ───────── incidente: requisito, editor, consola, salida esperada y aplicar
  function abrirIncidente(id) {
    const inc = ex.incidentes.find(i => i.id === id), r = st.r[id];
    panel = { inc };
    const velo = document.createElement('div');
    velo.className = 'velo'; velo.setAttribute('role', 'dialog'); velo.setAttribute('aria-modal', 'true'); velo.setAttribute('aria-labelledby', 'tInc');
    velo.innerHTML = `<article class="hoja">
      <div class="cab"><span class="id">${inc.inc}</span><span class="sev">PRIORIDAD ALTA</span><span class="quien">${esc(AREAS[inc.area].servicio)} · ${esc(AREAS[inc.area].tema)}</span>
        <span class="esp" style="flex:1"></span><span class="quien">Tiempo: <b id="relojPanel">${mmss(restante())}</b></span>
        <button class="btn sec" id="cerrarInc">${ICONO.cerrar} Volver al tablero</button></div>
      <h2 id="tInc">${esc(inc.titulo)}</h2><p class="hist">${esc(inc.historia)}</p>
      <div class="req"><b>Requisito</b><ul>${inc.requisito.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="dos">
        <div>
          <div class="pestanas"><button aria-selected="true">${esc(inc.archivo)}</button></div>
          <div class="editor"><pre class="gutter" id="gutter" aria-hidden="true"></pre>
            <textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Editor de ${esc(inc.archivo)}" ${r ? 'readonly' : ''}></textarea></div>
          <div class="acciones">
            <button class="btn" id="ejecutar" ${r ? 'disabled' : ''}>${ICONO.play} ${inc.test ? 'Ejecutar pruebas' : 'Ejecutar'}</button>
            <button class="btn sec" id="restablecer" ${r ? 'disabled' : ''}>Volver al código inicial</button>
            <span id="confRest"></span>
          </div>
          <p class="consola-t">Consola · ${inc.test ? 'go test' : 'go run'} en el Go Playground</p>
          <div class="consola" id="consola" aria-live="polite">${r ? 'Solución aplicada.' : 'Pulse ' + (inc.test ? '«Ejecutar pruebas»' : '«Ejecutar»') + ' para correr el código con Go.'}</div>
          <p class="coincide" id="coincide"></p>
        </div>
        <div>
          <p class="consola-t">Salida esperada${inc.test ? ' (go test -v, sin tiempos)' : ''}</p>
          <div class="consola">${esc(inc.salida)}</div>
          <div id="zonaAplicar"></div>
        </div>
      </div>
    </article>`;
    document.body.appendChild(velo);
    const ed = document.getElementById('ed');
    ed.value = st.cod[id] != null ? st.cod[id] : inc.inicial;
    prepararEditor(ed, id);
    document.getElementById('cerrarInc').onclick = cerrarIncidente;
    velo.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarIncidente(); });
    document.getElementById('ejecutar').onclick = () => ejecutarEditor(false);
    document.getElementById('restablecer').onclick = () => {
      const c = document.getElementById('confRest');
      c.innerHTML = ` ¿Borrar sus cambios? <button class="btn peligro" id="siRest">Sí</button>`;
      document.getElementById('siRest').onclick = () => { ed.value = inc.inicial; guardarCodigo(id, ed.value, true); numerar(ed); c.innerHTML = ''; };
    };
    pintarAplicar();
    document.getElementById('cerrarInc').focus();
  }

  function cerrarIncidente() {
    const ed = document.getElementById('ed');
    if (ed && panel && !st.r[panel.inc.id]) guardarCodigo(panel.inc.id, ed.value, true);
    document.querySelector('.velo')?.remove();
    panel = null;
    if (respondidos() === 18) return finalizar();
    tablero();
  }

  function guardarCodigo(id, txt, ya) {
    st.cod[id] = txt;
    clearTimeout(guardarTarde);
    if (ya) guardar(); else guardarTarde = setTimeout(guardar, 300);
  }

  function numerar(ed) {
    const n = ed.value.split('\n').length, g = document.getElementById('gutter');
    g.textContent = Array.from({ length: n }, (_, k) => k + 1).join('\n') + '\n';
    g.scrollTop = ed.scrollTop;
  }

  function insertar(ed, txt) {
    ed.focus();
    if (!document.execCommand('insertText', false, txt)) ed.setRangeText(txt, ed.selectionStart, ed.selectionEnd, 'end');
  }

  function prepararEditor(ed, id) {
    numerar(ed);
    ed.addEventListener('scroll', () => { document.getElementById('gutter').scrollTop = ed.scrollTop; });
    ed.addEventListener('input', () => { numerar(ed); guardarCodigo(id, ed.value); });
    ed.addEventListener('keydown', e => {
      if (ed.readOnly) return;
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) { e.preventDefault(); insertar(ed, '\t'); }
      else if (e.key === 'Enter' && !e.ctrlKey) {
        // la nueva línea conserva la sangría y suma una después de «{»
        e.preventDefault();
        const antes = ed.value.slice(0, ed.selectionStart), linea = antes.slice(antes.lastIndexOf('\n') + 1);
        insertar(ed, '\n' + (linea.match(/^\t*/)[0]) + (/\{\s*$/.test(linea) ? '\t' : ''));
      }
    });
    // copiar y pegar solo dentro del examen: lo copiado no sale al portapapeles y lo de fuera no entra
    ed.addEventListener('copy', e => { e.preventDefault(); portapapeles = ed.value.slice(ed.selectionStart, ed.selectionEnd); });
    ed.addEventListener('cut', e => { e.preventDefault(); if (ed.readOnly) return; portapapeles = ed.value.slice(ed.selectionStart, ed.selectionEnd); insertar(ed, ''); });
    ed.addEventListener('paste', e => { e.preventDefault(); if (!ed.readOnly && portapapeles) insertar(ed, portapapeles); });
    ed.addEventListener('drop', e => e.preventDefault());
  }

  // ───────── ejecutar en el Go Playground
  function esperaRestante() { return Math.max(0, ESPERA - (Date.now() - ultimaEj)); }
  function enfriar() {
    const bs = ['ejecutar', 'aplicar'].map(i => document.getElementById(i)).filter(Boolean);
    const tick = () => {
      const w = esperaRestante();
      bs.forEach(b => { if (!b.dataset.txt) b.dataset.txt = b.innerHTML; });
      bs.forEach(b => { if (document.body.contains(b) && !b.dataset.fijo) { b.disabled = w > 0; b.innerHTML = w > 0 ? `Espere ${Math.ceil(w / 1000)} s` : b.dataset.txt; } });
      if (w > 0) setTimeout(tick, 250);
    };
    tick();
  }
  const MSG_RED = {
    'sin conexión': 'No se pudo conectar con el servicio de Go (go.dev): revise la conexión a internet y vuelva a intentar.',
    ocupado: 'El servicio de Go está ocupado o no responde por ahora: espere unos segundos y vuelva a intentar.',
    lento: 'El servicio de Go tardó demasiado en responder: vuelva a intentar.',
  };

  async function ejecutarEditor() {
    const { inc } = panel, ed = document.getElementById('ed'), con = document.getElementById('consola'), co = document.getElementById('coincide');
    if (esperaRestante() > 0) return;
    guardarCodigo(inc.id, ed.value, true);
    ultimaEj = Date.now();
    const b = document.getElementById('ejecutar'); b.dataset.fijo = '1'; b.disabled = true;
    con.textContent = 'Compilando y ejecutando con Go…'; co.textContent = ''; co.className = 'coincide';
    const x = await Revisar.ejecutar(ed.value);
    if (!document.body.contains(con)) return;
    delete b.dataset.fijo; ultimaEj = Date.now();
    if (x.red) {
      con.innerHTML = `<span class="mal">${esc(MSG_RED[x.red])}</span>\nSu código está guardado: no se perdió nada.`;
    } else {
      pintarConsola(con, x.j, inc);
      const n = Revisar.normalizar(x.j, inc.test);
      const igual = n.compila && n.texto === inc.salida;
      co.textContent = igual ? 'La salida coincide con la esperada.' : (n.compila ? 'La salida todavía no coincide con la esperada.' : 'El código no compila.');
      co.className = 'coincide ' + (igual ? 'si' : 'no');
    }
    enfriar();
  }

  function pintarConsola(con, j, inc) {
    const ruta = s => s.replace(/(\.\/|\/tmp\/sandbox\d+\/src\/)prog(_test)?\.go/g, inc.archivo);
    if (j.Errors) { con.innerHTML = `<span class="mal">${esc(ruta(j.Errors.trim()))}</span>\n\nNo compiló: revise la línea indicada.`; return; }
    const h = (j.Events || []).map(e => e.Kind === 'stderr' ? `<span class="mal">${esc(ruta(e.Message))}</span>` : esc(ruta(e.Message))).join('');
    con.innerHTML = (h.replace(/\n$/, '') || '(sin salida)') + `\n\n<span class="fin">${j.IsTest ? (j.TestsFailed ? 'Pruebas con fallas' : 'Pruebas en verde') : 'Terminó con código de salida ' + j.Status} · Go en go.dev</span>`;
  }

  // ───────── aplicar la solución (una sola vez)
  function pintarAplicar(aviso) {
    const { inc } = panel, r = st.r[inc.id], z = document.getElementById('zonaAplicar');
    if (r) {
      z.innerHTML = `<div class="resultado ${r.ok ? 'ok' : 'mal'}" role="status">${gopherGuardia(r.ok ? 'feliz' : 'triste', 'gopher-mini')}
        <div><b>${r.ok ? 'Incidente resuelto.' : 'La solución no se aprobó.'}</b><br>${r.ok ? esc(AREAS[inc.area].servicio) + ' se recupera.' : esc(MOTIVO[r.m] || '') + ' El incidente queda escalado.'}</div></div>
        <div class="acciones"><button class="btn" id="seguir">${respondidos() === 18 ? ICONO.informe + ' Ver mi informe' : ICONO.sig + ' Volver al tablero'}</button></div>`;
      return;
    }
    z.innerHTML = `${aviso ? `<p class="aviso">${esc(aviso)}</p>` : ''}<p class="hist">Cuando su código cumpla el requisito y dé la salida esperada, aplíquelo. Solo hay una oportunidad por incidente.</p>
      <div class="acciones"><button class="btn" id="aplicar">${ICONO.bien} Aplicar solución</button></div><div id="conf"></div>`;
    document.getElementById('aplicar').onclick = () => {
      if (esperaRestante() > 0) return;
      document.getElementById('conf').innerHTML = `<div class="confirma">Se ejecutará su código y se calificará. Es su única oportunidad en este incidente. ¿Aplicar?
        <div class="acciones"><button class="btn" id="siAplicar">Sí, aplicar</button><button class="btn sec" id="noAplicar">Seguir revisando</button></div></div>`;
      document.getElementById('noAplicar').onclick = () => { document.getElementById('conf').innerHTML = ''; };
      document.getElementById('siAplicar').onclick = aplicar;
    };
    if (esperaRestante() > 0) enfriar();
  }

  async function aplicar() {
    const { inc } = panel, ed = document.getElementById('ed');
    if (st.r[inc.id] || st.fin) return;
    document.getElementById('siAplicar').disabled = true;
    document.querySelector('#zonaAplicar .aviso')?.remove();
    document.getElementById('conf').innerHTML = '<p class="hist">Calificando: ejecutando su código con Go…</p>';
    guardarCodigo(inc.id, ed.value, true);
    ultimaEj = Date.now();
    const c = await Revisar.calificar(inc, ed.value, DATOS.sal);
    ultimaEj = Date.now();
    if (!panel || panel.inc !== inc) return;
    if (!c.listo) { pintarAplicar(MSG_RED[c.red] + ' La solución todavía no se aplicó: su código está guardado.'); enfriar(); return; }
    if (st.fin) return;
    st.r[inc.id] = { ok: c.ok, h8: c.h8 || '', m: c.motivo || '', u: c.usadas || [] };
    guardar();
    ed.readOnly = true;
    document.getElementById('ejecutar').disabled = true; document.getElementById('restablecer').disabled = true;
    if (c.salida !== undefined) document.getElementById('consola').textContent = c.salida || '(sin salida)';
    pintarAplicar();
  }
  document.addEventListener('click', e => { if (e.target.closest('#seguir')) cerrarIncidente(); });

  // ───────── fin e informe
  function finalizar() {
    if (!st) return;
    clearInterval(reloj); clearInterval(latido);
    const ed = document.getElementById('ed');
    if (ed && panel && !st.r[panel.inc.id]) st.cod[panel.inc.id] = ed.value;
    document.querySelector('.velo')?.remove(); panel = null;
    if (!st.fin) { st.fin = Math.min(Date.now(), st.inicio + DURACION); guardar(); }
    informe();
  }

  function calculo() {
    const ac = aciertos(), notaCent = Math.round(ac * 200 / 18);
    const areas = AREAS.map((a, k) => ({ k, a, bien: porArea(k).filter(i => st.r[i.id] && st.r[i.id].ok).length }));
    const segs = Math.round((st.fin - st.inicio) / 1000);
    const payload = ['G3', ex.nombre, segs, st.sal, notaCent, IDS.map(id => (st.r[id] ? (st.r[id].ok ? '1' : '0') + st.r[id].h8 : '')).join('~')].join('|');
    return { ac, notaCent, areas, segs, codigo: b64url(payload) + '.' + fnv(payload) };
  }

  function informe() {
    const c = calculo(), nota = (c.notaCent / 100).toFixed(2);
    const orden = [...c.areas].sort((x, y) => x.bien - y.bien || x.k - y.k);
    const retro = orden.map(x => {
      const incs = porArea(x.k).sort((p, q) => (st.r[p.id]?.ok ? 1 : 0) - (st.r[q.id]?.ok ? 1 : 0));
      return `<h2>${esc(x.a.servicio)} · ${esc(x.a.tema)}: ${x.bien} de 3 incidentes</h2>${incs.map(i => {
        const r = st.r[i.id];
        if (r && r.ok) return `<article class="bien"><h3>${esc(i.titulo)} <small>${i.inc} · resuelto</small></h3>
          <dl><dt>Por qué funcionó</dt><dd data-x="${i.id}">…</dd></dl></article>`;
        return `<article><h3>${esc(i.titulo)} <small>${i.inc} · ${r ? 'no resuelto' : 'sin solución aplicada'}</small></h3>
          <dl><dt>Qué pedía</dt><dd>${esc(i.requisito.join(' '))}</dd>${r ? `<dt>Por qué no se aprobó</dt><dd>${esc(MOTIVO[r.m] || '')}</dd>` : ''}
          <dt>Dónde repasar</dt><dd>${esc(i.repaso)}</dd></dl></article>`;
      }).join('')}`;
    }).join('');
    app.innerHTML = `<section class="informe">
      <p class="sub" style="color:var(--celeste);font-weight:700;letter-spacing:.15em;text-transform:uppercase;font-size:.8rem">Informe posincidente · Billetera Gopher</p>
      <h1>${esc(ex.nombre)}</h1>
      <div class="nota"><b id="nota">${nota}</b><span>/ 2.00 · ${c.ac} de 18 incidentes resueltos</span></div>
      <div class="barras">${c.areas.map(x => `<div class="barra-area ${x.bien === 0 ? 'nula' : x.bien < 3 ? 'baja' : ''}"><span>${esc(x.a.servicio)} · ${esc(x.a.tema)}</span>
        <span class="pista"><i style="width:${x.bien / 3 * 100}%"></i></span><span>${x.bien} de 3 incidentes · ${(x.bien * 2 / 18).toFixed(2)}</span></div>`).join('')}</div>
      <div class="datos-inf"><span>Tiempo usado: <b>${mmss(c.segs * 1000)}</b></span><span>Salidas de la pestaña: <b>${st.sal}</b></span></div>
      <p class="consola-t">Código de verificación: cópielo y péguelo en Canvas junto con el informe en PNG</p>
      <div class="verif" id="verif">${c.codigo}</div>
      <div class="acciones"><button class="btn" id="copiar">${ICONO.copiar} Copiar el código</button>
        <a class="btn sec" id="png" download="Informe-Gopher-de-Guardia-${esc(ex.nombre.replace(/\s+/g, '-'))}.png">${ICONO.descargar} Descargar el informe (PNG)</a>
        <span id="copiado" class="quien" role="status"></span></div>
      <section class="retro">${c.ac === 18 ? '<p class="preg">Excelente: resolvió los 18 incidentes.</p>' : '<p class="preg">Retroalimentación: empieza por el área con menos puntaje.</p>'}${retro}</section>
      <div class="acciones" style="margin-top:2rem"><button class="btn sec" id="salir">Cerrar sesión en este equipo</button><span id="confSalir"></span></div>
    </section>`;
    document.getElementById('png').href = imagenInforme(c);
    document.getElementById('copiar').onclick = async () => {
      try { await navigator.clipboard.writeText(c.codigo); document.getElementById('copiado').textContent = 'Código copiado.'; }
      catch { const s = getSelection(), r = document.createRange(); r.selectNodeContents(document.getElementById('verif')); s.removeAllRanges(); s.addRange(r);
        document.getElementById('copiado').textContent = 'Código seleccionado: cópielo con Ctrl+C.'; }
    };
    document.getElementById('salir').onclick = () => {
      document.getElementById('confSalir').innerHTML = ' ¿Ya guardó su código y su informe? <button class="btn peligro" id="siSalir">Sí, cerrar</button>';
      document.getElementById('siSalir').onclick = () => { localStorage.removeItem(CLAVE); st = null; ex = null; serie = []; portada(); };
    };
    // la explicación solo se abre con las fichas del concepto que usó la solución aprobada
    document.querySelectorAll('dd[data-x]').forEach(async dd => {
      const i = ex.incidentes.find(x => x.id === dd.dataset.x), u = st.r[i.id].u;
      try {
        const sec = [];
        for (let g = 0; g < i.grupos.length; g++) {
          const k = i.grupos[g].h.indexOf(await Revisar.sha(`${DATOS.sal}|${i.id}|${u[g]}`));
          sec.push((await Cifra.abrir(i.grupos[g].w[k], DATOS.sal, i.id, g, u[g])).s);
        }
        dd.textContent = (await Cifra.abrir(i.x, DATOS.sal, i.id, 'exp', ...sec)).concepto;
      } catch { dd.textContent = 'No se pudo abrir la explicación.'; }
    });
  }

  function imagenInforme(c) {
    const cv = document.createElement('canvas'), W = 1000, lineasCod = c.codigo.match(/.{1,72}/g);
    cv.width = W; cv.height = 640 + lineasCod.length * 26;
    const g = cv.getContext('2d');
    g.fillStyle = '#071423'; g.fillRect(0, 0, W, cv.height);
    g.fillStyle = '#EAAA00'; g.fillRect(0, 0, W, 8);
    g.fillStyle = '#6AD7E5'; g.font = '700 18px Poppins, sans-serif'; g.fillText('GOPHER DE GUARDIA · INFORME POSINCIDENTE · POO', 40, 52);
    g.fillStyle = '#e6eef7'; g.font = '800 34px Poppins, sans-serif'; g.fillText(ex.nombre, 40, 100);
    g.fillStyle = '#9fb4c8'; g.font = '400 18px Poppins, sans-serif';
    g.fillText(`${new Date(st.fin).toLocaleString('es-EC')} · tiempo usado ${mmss(c.segs * 1000)} · salidas de la pestaña: ${st.sal}`, 40, 132);
    g.fillStyle = '#e6eef7'; g.font = '800 72px "JetBrains Mono", monospace'; g.fillText((c.notaCent / 100).toFixed(2), 40, 220);
    g.fillStyle = '#9fb4c8'; g.font = '400 26px Poppins, sans-serif'; g.fillText(`/ 2.00 · ${c.ac} de 18 incidentes resueltos`, 260, 218);
    c.areas.forEach((x, k) => {
      const y = 270 + k * 46;
      g.fillStyle = '#e6eef7'; g.font = '600 18px Poppins, sans-serif'; g.fillText(`${x.a.servicio} · ${x.a.tema}`, 40, y + 16);
      g.fillStyle = '#1b3550'; g.fillRect(420, y, 400, 18);
      g.fillStyle = x.bien === 3 ? '#3ddc97' : x.bien === 0 ? '#ff6b6b' : '#f5a524'; g.fillRect(420, y, 400 * x.bien / 3, 18);
      g.fillStyle = '#e6eef7'; g.font = '700 18px "JetBrains Mono", monospace'; g.fillText(`${x.bien} de 3 · ${(x.bien * 2 / 18).toFixed(2)}`, 835, y + 16);
    });
    g.fillStyle = '#9fb4c8'; g.font = '600 16px Poppins, sans-serif'; g.fillText('Código de verificación', 40, 560);
    g.fillStyle = '#e6eef7'; g.font = '400 18px "JetBrains Mono", monospace';
    lineasCod.forEach((l, k) => g.fillText(l, 40, 592 + k * 26));
    return cv.toDataURL('image/png');
  }

  // ───────── integridad: nada se copia hacia fuera ni se pega desde fuera, y se registran las salidas de la pestaña
  function bloquearPegar(el) { ['paste', 'drop'].forEach(t => el.addEventListener(t, e => e.preventDefault())); }
  ['copy', 'cut'].forEach(t => document.addEventListener(t, e => {
    const n = getSelection().anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement);
    if (!(el && el.closest('.verif'))) e.preventDefault();
  }));
  document.addEventListener('paste', e => { if (!e.target.closest || !e.target.closest('#ed')) e.preventDefault(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.editor, .consola, .req')) e.preventDefault(); });
  document.addEventListener('dragstart', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    if (!st || st.fin) return;
    if (document.hidden) {
      // solo se marca: al recargar también se oculta la página, y eso no es salir
      st.oculto = Date.now();
      const g = leer(), ed = document.getElementById('ed');
      if (ed && panel && !st.r[panel.inc.id]) st.cod[panel.inc.id] = ed.value;   // lo último escrito no se pierde al recargar
      if (g) { g.oculto = st.oculto; g.cod = Object.assign(g.cod || {}, st.cod); localStorage.setItem(CLAVE, JSON.stringify(g)); }
    } else if (st.oculto) { st.sal++; st.oculto = null; guardar(); bandaSalidas(); }
  });

  iniciar();
})();
