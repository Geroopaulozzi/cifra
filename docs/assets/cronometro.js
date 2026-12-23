// Cronómetro de ensayo. T lo muestra o lo esconde (arranca escondido y en pausa) · P inicia o pausa.
// Cada slide lleva su propio tiempo y el general es la suma: lo que se corrige en una slide se corrige en el general.
// Sigue contando con el panel escondido o en otra pestaña (durante las demos). Se guarda en el navegador: al recargar
// quedan los tiempos, en pausa.
(() => {
  const CLAVE = 'cifra-cronometro', LIMITE = 40 * 60, AVISO = 38 * 60
  const slides = [...document.querySelectorAll('.slide')], ids = slides.map((s, i) => s.dataset.id || `slide-${i}`)
  let tiempos = {}, corriendo = false, ultimo = 0, guardado = 0, confirmar = 0
  try { tiempos = JSON.parse(localStorage.getItem(CLAVE)) || {} } catch { /* sin datos guardados */ }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(tiempos)) } catch { /* sin permiso para guardar */ } }
  const activa = () => Math.max(0, slides.findIndex((s) => s.classList.contains('active')))
  const de = (i) => tiempos[ids[i]] || 0
  const general = () => ids.reduce((a, _, i) => a + de(i), 0)
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  const panel = document.createElement('div')
  panel.className = 'crono'
  panel.innerHTML = `<div class="cr-barra"><button data-a="marcha"></button>
    <span class="cr-total"><small>Total</small><b></b></span><span class="cr-slide"><small>Slide</small><b></b></span>
    <button data-a="menos" title="Restar 10 segundos a esta slide">−10</button><button data-a="mas" title="Sumar 10 segundos a esta slide">+10</button>
    <button data-a="slide" title="Poner en cero esta slide y restarla del total">↺ Slide</button><button data-a="lista" title="Ver el tiempo de cada slide">Tiempos</button></div>
    <div class="cr-lista" hidden><div class="cr-tablas"></div><button data-a="copiar">Copiar</button> <button data-a="cero">Nuevo ensayo</button></div>`
  document.body.append(panel)
  const $ = (c) => panel.querySelector(c), boton = (a) => $(`[data-a="${a}"]`), lista = $('.cr-lista')

  let vista = activa()
  // Suma lo que pasó desde la última vez a la slide que se estaba viendo.
  const sumar = () => {
    const ahora = Date.now()
    if (corriendo) tiempos[ids[vista]] = de(vista) + (ahora - ultimo) / 1000
    ultimo = ahora
  }
  const filas = () => ids.map((_, i) => ({ i, t: de(i), orador: slides[i].dataset.speaker || 'Appendix', titulo: slides[i].querySelector('h1, h2')?.textContent.trim() || `Slide ${i + 1}` })).filter((f) => f.t >= 1)
  const porOrador = () => Object.entries(filas().reduce((o, f) => ({ ...o, [f.orador]: (o[f.orador] || 0) + f.t }), {}))
  const pintar = () => {
    const t = general()
    $('.cr-total b').textContent = fmt(t); $('.cr-slide b').textContent = fmt(de(vista))
    $('.cr-slide small').textContent = `Slide ${vista + 1}`
    $('.cr-total').dataset.nivel = t >= LIMITE ? 'pasado' : t >= AVISO ? 'justo' : ''
    boton('marcha').textContent = corriendo ? '⏸ Pausa' : t ? '▶ Seguir' : '▶ Iniciar'
    panel.classList.toggle('corriendo', corriendo)
    if (lista.hidden) return
    const tabla = (xs) => `<table>${xs.map(([a, b]) => `<tr><td></td><td>${fmt(b)}</td></tr>`).join('')}</table>`
    const datos = [porOrador(), filas().map((f) => [`${f.i + 1} · ${f.titulo}`, f.t])]
    $('.cr-tablas').innerHTML = datos.map(tabla).join('')
    $('.cr-tablas').querySelectorAll('table').forEach((x, k) => x.querySelectorAll('tr').forEach((r, j) => { r.firstChild.textContent = datos[k][j][0] }))
  }
  const actualizar = () => { sumar(); vista = activa(); pintar(); if (Date.now() - guardado > 1000) { guardar(); guardado = Date.now() } }

  const acciones = {
    marcha: () => { corriendo = !corriendo },
    menos: () => { tiempos[ids[vista]] = Math.max(0, de(vista) - 10) },
    mas: () => { tiempos[ids[vista]] = de(vista) + 10 },
    slide: () => { tiempos[ids[vista]] = 0 },
    lista: () => { lista.hidden = !lista.hidden },
    copiar: () => {
      const texto = [`Total\t${fmt(general())}`, '', ...porOrador().map(([o, t]) => `${o}\t${fmt(t)}`), '', ...filas().map((f) => `${f.i + 1} · ${f.titulo}\t${f.orador}\t${fmt(f.t)}`)].join('\n')
      navigator.clipboard.writeText(texto).then(() => { boton('copiar').textContent = '✓ Copiado' }, () => { boton('copiar').textContent = 'No se pudo copiar' })
      setTimeout(() => { boton('copiar').textContent = 'Copiar' }, 2000)
    },
    // Borra todo, así que pide un segundo clic.
    cero: () => {
      if (Date.now() - confirmar < 3000) { tiempos = {}; corriendo = false; confirmar = 0; boton('cero').textContent = 'Nuevo ensayo'; return }
      confirmar = Date.now(); boton('cero').textContent = 'Clear everything?'
      setTimeout(() => { if (confirmar) { confirmar = 0; boton('cero').textContent = 'Nuevo ensayo' } }, 3000)
    },
  }
  const hacer = (a) => { sumar(); acciones[a](); pintar(); guardar() }
  panel.addEventListener('click', (e) => {
    e.stopPropagation()   // un clic en el panel no cambia de slide
    const b = e.target.closest('button'); if (!b) return
    b.blur(); hacer(b.dataset.a)   // sin foco: si no, la barra espaciadora volvería a apretarlo
  })
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    const k = e.key.toLowerCase()
    if (k === 't') panel.classList.toggle('on'); else if (k === 'p') hacer('marcha')
  })
  document.querySelector('.abrir-crono')?.addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); panel.classList.toggle('on') })
  const obs = new MutationObserver(actualizar)
  slides.forEach((s) => obs.observe(s, { attributes: true, attributeFilter: ['class'] }))
  addEventListener('pagehide', () => { sumar(); guardar() })
  setInterval(actualizar, 250); pintar()
})()
