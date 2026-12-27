const raiz = document.documentElement;
const $ = (s, en = document) => en.querySelector(s);
const $$ = (s, en = document) => [...en.querySelectorAll(s)];
const guardar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch (e) { /* sin permiso: no pasa nada */ } };

/* ------------------------------------------------ la luz de la casa (claro / oscuro) */
const luz = $('#luz');
function rotularLuz() {
  const texto = raiz.dataset.theme === 'dark' ? 'Encender la luz (modo claro)' : 'Apagar la luz (modo oscuro)';
  luz.setAttribute('aria-label', texto);
  luz.title = texto;
}
luz.addEventListener('click', () => {
  raiz.dataset.theme = raiz.dataset.theme === 'dark' ? 'light' : 'dark';
  guardar('michi-ovillo-theme', raiz.dataset.theme);
  rotularLuz();
});
rotularLuz();

/* ------------------------------------------------ letra de píxeles o letra simple para leer */
const botonesLetra = $$('.letra');
function rotularLetra() {
  for (const boton of botonesLetra) {
    boton.textContent = raiz.dataset.letra === 'simple' ? 'Usar letra de píxeles' : 'Usar letra simple';
    boton.hidden = false;
  }
}
for (const boton of botonesLetra) {
  boton.addEventListener('click', () => {
    const antes = boton.getBoundingClientRect().top;
    if (raiz.dataset.letra === 'simple') delete raiz.dataset.letra; else raiz.dataset.letra = 'simple';
    guardar('michi-ovillo-letra', raiz.dataset.letra || 'pixel');
    rotularLetra();
    // El texto de arriba cambia de largo: que el botón no se escape del dedo.
    scrollBy({ top: boton.getBoundingClientRect().top - antes, behavior: 'instant' });
  });
}
rotularLetra();

/* ------------------------------------------------ el índice: cerrado en el celular, abierto al lado en pantallas anchas */
const angosta = matchMedia('(max-width: 960px)');
const mapas = $$('.mapa');
const acomodarMapas = () => mapas.forEach((m) => { m.open = !angosta.matches; });
angosta.addEventListener('change', acomodarMapas);
acomodarMapas();
for (const mapa of mapas) {
  $('summary', mapa).addEventListener('click', (e) => { if (!angosta.matches) e.preventDefault(); });
  mapa.addEventListener('click', (e) => { if (angosta.matches && e.target.closest('a')) mapa.open = false; });
}

/* ------------------------------------------------ el ovillo rueda mientras se lee y cae en la canasta al final */
const recorrido = $('#recorrido');
const hilo = $('.recorrido-hilo');
const bola = $('.recorrido-ovillo');
const dibujoBola = $('.s', bola);
const DIAMETRO = 28;
const CUADRO = (Math.PI * DIAMETRO) / 8; // lo que avanza por cada cuadro del dibujo, sin patinar
const enlaces = $$('.barra nav a');
let pendiente = false;

function alMoverse() {
  pendiente = false;
  const alto = raiz.scrollHeight - innerHeight;
  const avance = alto > 0 ? Math.min(1, Math.max(0, scrollY / alto)) : 0;
  const x = Math.round(avance * (raiz.clientWidth - 14 - 40 + 6));
  bola.style.transform = `translateX(${x}px)`;
  hilo.style.transform = `scaleX(${(x + DIAMETRO / 2) / raiz.clientWidth})`;
  dibujoBola.style.backgroundPositionX = `${-DIAMETRO * (Math.floor(x / CUADRO) % 8)}px`;
  const llego = avance > 0.995;
  recorrido.classList.toggle('encestado', llego);
  document.body.classList.toggle('contentos', llego);

  // Dónde va la lectura: se marca en la barra y en el índice.
  const linea = innerHeight * 0.3;
  let cuarto = null;
  for (const a of enlaces) if ($(a.hash).getBoundingClientRect().top <= linea) cuarto = a;
  if (llego) cuarto = enlaces.at(-1);
  for (const a of enlaces) if (a === cuarto) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  for (const mapa of mapas) {
    let actual = null;
    for (const s of $$('.seccion', mapa.parentElement)) if (s.getBoundingClientRect().top <= linea) actual = s.id;
    const viejo = $('[aria-current]', mapa);
    const nuevo = actual && $(`a[href="#${actual}"]`, mapa);
    if (viejo === nuevo) continue;
    viejo?.removeAttribute('aria-current');
    if (!nuevo) continue;
    nuevo.setAttribute('aria-current', 'true');
    if (!angosta.matches) mapa.scrollTop = nuevo.offsetTop - mapa.clientHeight / 2;
  }
}
const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alMoverse); } };
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);
alMoverse();

/* ------------------------------------------------ detalles */
const michi = $('#michi-sala');
michi.addEventListener('click', () => {
  michi.classList.add('feliz');
  setTimeout(() => michi.classList.remove('feliz'), 1600);
});

const copiar = $('#copiar');
if (navigator.clipboard) {
  copiar.hidden = false;
  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('soporte.andsh@gmail.com');
      copiar.textContent = 'Correo copiado';
    } catch (e) {
      copiar.textContent = 'No se pudo copiar';
    }
    setTimeout(() => { copiar.textContent = 'Copiar correo'; }, 2400);
  });
}

/* ------------------------------------------------ los .md mandan: si alguno cambió después de armar la página, se muestra ese */
async function ponerAlDia(cuarto) {
  try {
    const respuesta = await fetch(cuarto.dataset.src, { cache: 'no-cache' });
    if (!respuesta.ok) return;
    const texto = await respuesta.text();
    if (Documentos.huella(texto) === cuarto.dataset.huella) return;
    const doc = Documentos.leer(texto, cuarto.dataset.doc);
    if (!doc.total) return;
    $('[data-fecha]', cuarto).textContent = doc.actualizado;
    $('[data-indice]', cuarto).innerHTML = doc.indice;
    $('[data-texto]', cuarto).innerHTML = doc.html;
  } catch (e) { /* sin red o abierto desde el disco: queda el texto que ya trae la página */ }
}

/* El juego abre #privacidad y #terminos: al terminar de cargar, asegurarse de estar en ese cuarto. */
const destino = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
let movio = false;
for (const gesto of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(gesto, () => { movio = true; }, { once: true, passive: true });
Promise.all([...$$('[data-src]').map(ponerAlDia), document.fonts?.ready]).then(() => {
  if (destino && !movio) (document.getElementById(destino.id) || destino).scrollIntoView({ behavior: 'instant' });
  pedir();
});
