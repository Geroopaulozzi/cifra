// Minimalista: clic en un componente de un diagrama → se resalta con sus conexiones, el resto se apaga y aparece una
// tarjeta de detalle arriba a la izquierda. Otro clic en el mismo componente, en un lugar vacío del diagrama o cambiar de slide lo apaga.
// Necesita que assets/iso.js marque los grupos con data-nodo (componentes) y data-de / data-a (flechas y paquetes).
(() => {
  const specDe = new WeakMap()
  const spec = (fig) => {
    if (!specDe.has(fig)) specDe.set(fig, JSON.parse(fig.querySelector('script[type="application/json"]')?.textContent || '{}'))
    return specDe.get(fig)
  }

  function apagar(svg) {
    if (!svg) return
    svg.classList.remove('foco')
    svg.querySelectorAll('.encendido, .elegido').forEach((e) => e.classList.remove('encendido', 'elegido'))
    svg.closest('.iso-stage')?.querySelector('.iso-detalle')?.remove()
    delete svg.dataset.elegido
  }
  const apagarTodo = () => document.querySelectorAll('svg.iso-svg.foco').forEach(apagar)

  function encender(svg, id) {
    apagar(svg)
    svg.classList.add('foco')
    svg.dataset.elegido = id
    const vecinos = new Set([id])
    svg.querySelectorAll(`[data-de="${id}"], [data-a="${id}"]`).forEach((l) => {
      l.classList.add('encendido')
      vecinos.add(l.dataset.de); vecinos.add(l.dataset.a)
    })
    svg.querySelectorAll('[data-nodo]').forEach((n) => { if (vecinos.has(n.dataset.nodo)) n.classList.add('encendido') })
    svg.querySelectorAll(`[data-nodo="${id}"]`).forEach((n) => n.classList.add('elegido'))

    // Línea de detalle, debajo del componente (o arriba, si no entra).
    const fig = svg.closest('figure.iso')
    const n = (spec(fig).nodes || []).find((x) => x.id === id)
    if (!n?.desc) return
    // Tarjeta arriba a la izquierda del recuadro del diagrama, teñida con el color del componente.
    const d = document.createElement('div')
    d.className = 'iso-detalle'
    d.innerHTML = '<b></b><small></small><span></span>'
    d.querySelector('b').textContent = n.nombre || n.label || id
    // El mismo ícono que tiene el bloque, al lado del nombre.
    const icono = window.IsoDiagrams?.icons?.[n.icon || (n.kind === 'db' ? 'db' : n.kind === 'queue' ? '' : 'server')]
    if (icono) d.querySelector('b').insertAdjacentHTML('afterbegin', `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icono}"/></svg>`)
    d.querySelector('small').textContent = n.tech || ''
    d.querySelector('span').textContent = n.desc
    if (n.color) d.style.setProperty('--c', n.color)
    const stage = svg.closest('.iso-stage')
    stage.appendChild(d)
    // Si el componente queda en la mitad izquierda (el Usuario, el Frontend), la tarjeta va arriba a la derecha
    // para no taparlo.
    const bloque = svg.querySelector(`[data-nodo="${id}"]`)?.getBoundingClientRect()
    const caja = stage.getBoundingClientRect()
    if (bloque && bloque.left + bloque.width / 2 < caja.left + caja.width / 2) d.classList.add('derecha')
  }

  // En captura: el clic no tiene que llegar al de slides.js, que cambia de slide.
  window.addEventListener('click', (e) => {
    const svg = e.target.closest('figure.iso:not(.suelta) svg.iso-svg')
    if (!svg) { if (!e.target.closest('.iso-detalle')) apagarTodo(); return }
    const g = e.target.closest('[data-nodo]')
    if (g) {
      e.stopPropagation()
      svg.dataset.elegido === g.dataset.nodo ? apagar(svg) : encender(svg, g.dataset.nodo)
    } else if (svg.classList.contains('foco')) {
      e.stopPropagation()
      apagar(svg)
    }
  }, true)
  window.addEventListener('keydown', apagarTodo, true)
  window.addEventListener('hashchange', apagarTodo)
})()
