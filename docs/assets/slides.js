// Cifr4 — navegación del deck de la defensa.
// ← → espacio, PageUp/PageDown, clic por tercios (izquierdo vuelve, derecho avanza, el del medio no cambia de slide) · F pantalla completa · #k salta a la slide k
// Diagramas isométricos (iso.js): → y ← recorren sus pasos antes de cambiar de slide
// T y P: cronómetro de ensayo (cronometro.js)
(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const total = slides.length;
  let current = 0;

  const corner = document.body.dataset.icon || 'assets/cifra-isotipo.svg';
  slides.forEach((s, i) => {
    if (!s.matches('.slide--title, .slide--demo') && !s.querySelector('.corner')) {
      const img = document.createElement('img');
      img.className = 'corner'; img.src = corner; img.alt = '';
      s.appendChild(img);
    }
    const n = document.createElement('div');
    n.className = 'slide-num'; n.textContent = s.classList.contains('anexo') ? 'Appendix' : `${i + 1} / ${slides.filter(x => !x.classList.contains('anexo')).length}`;
    s.appendChild(n);
    if (s.dataset.speaker) {
      const sp = document.createElement('div');
      sp.className = 'speaker'; sp.textContent = s.dataset.speaker;
      s.appendChild(sp);
    }
  });

  function scale() {
    const k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    slides.forEach(s => { s.style.transform = `translate(-50%, -50%) scale(${k})`; });
  }

  // atEnd: al volver hacia atrás, el diagrama isométrico de la slide queda en su último paso.
  function show(i, atEnd = false) {
    current = Math.max(0, Math.min(total - 1, i));
    slides.forEach((s, j) => s.classList.toggle('active', j === current));
    const pl = slides[current].querySelector('[data-pila]');
    if (pl) pl.dataset.pila = atEnd ? piezas(pl) : 1;
    window.IsoDiagrams?.enter(slides[current], atEnd);
    history.replaceState(null, '', `#${current + 1}`);
  }

  // Slide con piezas que se suman: capturas en cascada (.pila) o tarjetas que aparecen en su lugar (.sumar).
  // → agrega la siguiente y ← saca la última antes de cambiar de slide.
  const piezas = (p) => p.querySelectorAll('.pila-item, .sumar > *').length;
  const pila = (d) => {
    const p = slides[current].querySelector('[data-pila]'); if (!p) return false;
    const n = +p.dataset.pila + d; if (n < 1 || n > piezas(p)) return false;
    p.dataset.pila = n; return true;
  };
  // Los pasos de un diagrama isométrico se consumen antes de cambiar de slide.
  const forward = () => { if (!pila(1) && !window.IsoDiagrams?.next(slides[current]) && current < total - 1) show(current + 1); };
  const backward = () => { if (!pila(-1) && !window.IsoDiagrams?.prev(slides[current]) && current > 0) show(current - 1, true); };

  document.addEventListener('keydown', e => {
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); forward(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); backward(); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.filter(x => !x.classList.contains('anexo')).length - 1);
    else if (e.key.toLowerCase() === 'f') {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    }
  });
  document.addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    const tercio = Math.floor(e.clientX / (window.innerWidth / 3));
    if (tercio <= 0) backward();
    else if (tercio >= 2) forward();
    else window.IsoDiagrams?.salir?.(slides[current]); // al medio: solo sale del caso elegido, si hay uno
  });
  window.addEventListener('resize', scale);
  window.addEventListener('hashchange', () => show(parseInt(location.hash.slice(1), 10) - 1 || 0));

  current = (parseInt(location.hash.slice(1), 10) || 1) - 1;

  if (window.mermaid) {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      fontFamily: 'IBM Plex Sans, sans-serif',
      themeVariables: {
        fontSize: '26px', darkMode: true, background: '#111214',
        primaryColor: '#17181B', primaryTextColor: '#EDEDEF', primaryBorderColor: '#34373D',
        lineColor: '#71717A', secondaryColor: '#1E2024', tertiaryColor: '#111214',
        clusterBkg: '#111214', clusterBorder: '#26282D',
        actorBkg: '#17181B', actorBorder: '#34373D', actorTextColor: '#EDEDEF', signalColor: '#A1A1AA', signalTextColor: '#EDEDEF', noteBkgColor: '#1E2024', noteTextColor: '#EDEDEF',
      },
      // Etiquetas SVG, no HTML: las HTML se miden con el zoom del lienzo aplicado y salen cortadas.
      htmlLabels: false,
      flowchart: { curve: 'basis', padding: 24, htmlLabels: false },
      sequence: { actorFontSize: 24, messageFontSize: 22, noteFontSize: 22 },
    });
    // Mermaid mide mal dentro de slides ocultas: se renderiza con todas visibles un instante.
    slides.forEach(s => s.classList.add('active'));
    // Y después de que carguen las fuentes: si mide con la de reserva, corta los textos de las cajas.
    document.fonts.ready
      .then(() => mermaid.run({ querySelector: 'pre.mermaid' }))
      .finally(() => { scale(); show(current); });
  } else {
    scale();
    show(current, /[?&]final\b/.test(location.search));
  }
})();
