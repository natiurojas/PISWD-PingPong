// ============================================================
//  PONG - Clásico videojuego interactivo con P5.js
//  Controles:
//    Jugador 1:  W (arriba) / S (abajo)
//    Jugador 2:  ↑ (arriba) / ↓ (abajo)  — o CPU si está activo
//    P:  pausa / reanudar
//    C:  activar / desactivar modo CPU (un jugador)
//    Espacio:  iniciar / reiniciar después de Game Over
// ============================================================

// ---- Constantes ----
const ANCHO = 800;
const ALTO = 600;
const TAM_PALETA = { ancho: 14, alto: 90 };
const RADIO_PELOTA = 10;
const VEL_INICIAL = 4;
const ACELERACION = 0.5;
const VEL_MAX = 12;
const PUNTOS_LIMITE = 10;
const MARGEN_PALETA = 30;

// ---- Estados del juego ----
const ESTADO = {
  INICIO: 'INICIO',
  CUENTA_REGRESIVA: 'CUENTA_REGRESIVA',
  JUGANDO: 'JUGANDO',
  PAUSADO: 'PAUSADO',
  FIN: 'FIN'
};

// ---- Variables globales ----
let estado = ESTADO.INICIO;
let modoCPU = false;
let conteoRegresivo = 0;
let tiempoConteo = 0;

// ---- Paletas ----
let paleta1 = { x: 0, y: 0, vy: 0 };    // Jugador 1 (W/S)
let paleta2 = { x: 0, y: 0, vy: 0 };    // Jugador 2 (↑/↓) o CPU

// ---- Pelota ----
let pelota = { x: 0, y: 0, vx: 0, vy: 0 };
let historialPelota = [];

// ---- Puntaje ----
let puntosJ1 = 0;  // Jugador izquierdo
let puntosJ2 = 0;  // Jugador derecho

// ---- Sonido (Web Audio API) ----
let audioCtx = null;

// ---- Setup inicial ----
function setup() {
  createCanvas(ANCHO, ALTO);
  resetearPosiciones();
  textFont('Courier New');
  noStroke();
}

// ---- Draw principal ----
function draw() {
  dibujarFondo();

  switch (estado) {
    case ESTADO.INICIO:
      pantallaInicio();
      break;
    case ESTADO.CUENTA_REGRESIVA:
      actualizarCuentaRegresiva();
      break;
    case ESTADO.JUGANDO:
      jugar();
      break;
    case ESTADO.PAUSADO:
      pantallaPausa();
      break;
    case ESTADO.FIN:
      pantallaFin();
      break;
  }
}

// ============================================================
//  INICIALIZACIÓN Y RESET
// ============================================================

function resetearPosiciones() {
  // Paleta izquierda (Jugador 1)
  paleta1.x = MARGEN_PALETA;
  paleta1.y = ALTO / 2 - TAM_PALETA.alto / 2;

  // Paleta derecha (Jugador 2)
  paleta2.x = ANCHO - MARGEN_PALETA - TAM_PALETA.ancho;
  paleta2.y = ALTO / 2 - TAM_PALETA.alto / 2;

  resetearPelota();
}

function resetearPelota() {
  pelota.x = ANCHO / 2;
  pelota.y = ALTO / 2;
  historialPelota = [];

  // Dirección aleatoria (evitar vertical puro)
  let angulo = random(-PI / 4, PI / 4);
  let direccion = random() > 0.5 ? 1 : -1;
  pelota.vx = VEL_INICIAL * direccion * cos(angulo);
  pelota.vy = VEL_INICIAL * sin(angulo);
}

function resetearPuntaje() {
  puntosJ1 = 0;
  puntosJ2 = 0;
}

// ============================================================
//  DIBUJADO DE FONDO
// ============================================================

function dibujarFondo() {
  // Degradado vertical
  for (let i = 0; i <= ALTO; i++) {
    let inter = map(i, 0, ALTO, 0, 1);
    let c = lerpColor(
      color('#0a0a1a'),
      color('#1a1a2e'),
      inter
    );
    stroke(c);
    line(0, i, ANCHO, i);
  }

  // Línea central punteada
  noStroke();
  fill(255, 255, 255, 40);
  for (let y = 0; y < ALTO; y += 20) {
    rect(ANCHO / 2 - 2, y, 4, 10);
  }

  // Círculo central
  noFill();
  stroke(255, 255, 255, 30);
  strokeWeight(2);
  ellipse(ANCHO / 2, ALTO / 2, 100, 100);
  noStroke();
}

// ============================================================
//  PANTALLA DE INICIO
// ============================================================

function pantallaInicio() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(72);
  fill('#ff6b6b');
  text('PONG', ANCHO / 2, ALTO / 2 - 100);

  textSize(18);
  fill(200);
  text('Jugador 1:  W / S', ANCHO / 2, ALTO / 2);
  text('Jugador 2:  ↑ / ↓  (o pulsa C para CPU)', ANCHO / 2, ALTO / 2 + 35);
  text('P  →  Pausar    |    C  →  Modo CPU', ANCHO / 2, ALTO / 2 + 70);
  textSize(22);
  fill('#4ecdc4');
  text('Pulsa ESPACIO para comenzar', ANCHO / 2, ALTO / 2 + 130);

  // Pelota decorativa
  let t = frameCount * 0.03;
  let dx = sin(t) * 150;
  let dy = cos(t * 0.7) * 80;
  fill('#ff6b6b');
  ellipse(ANCHO / 2 + dx, ALTO / 2 - 100 + dy, RADIO_PELOTA * 2, RADIO_PELOTA * 2);
}

// ============================================================
//  CUENTA REGRESIVA
// ============================================================

function iniciarCuentaRegresiva() {
  estado = ESTADO.CUENTA_REGRESIVA;
  conteoRegresivo = 3;
  tiempoConteo = millis();
}

function actualizarCuentaRegresiva() {
  // Mostrar paletas y pelota quietas en el fondo
  dibujarPaletas();
  dibujarPelota();
  mostrarMarcador();

  let transcurrido = millis() - tiempoConteo;
  let numero = 3 - floor(transcurrido / 1000);

  if (numero <= 0) {
    // ¡A jugar!
    estado = ESTADO.JUGANDO;
    return;
  }

  textAlign(CENTER, CENTER);
  textSize(120);
  fill(255, 255, 255, 200);
  text(numero, ANCHO / 2, ALTO / 2);

  textSize(18);
  fill(200, 200, 200, 150);
  text('Preparados...', ANCHO / 2, ALTO / 2 + 80);
}

// ============================================================
//  JUEGO PRINCIPAL
// ============================================================

function jugar() {
  moverPaletas();
  moverPelota();
  detectarColisiones();
  dibujarPaletas();
  dibujarTrazoPelota();
  dibujarPelota();
  mostrarMarcador();
}

// ---- Mover paletas ----
function moverPaletas() {
  // Jugador 1 (W/S)
  paleta1.vy = 0;
  if (keyIsDown(87)) { // W
    paleta1.vy = -6;
  }
  if (keyIsDown(83)) { // S
    paleta1.vy = 6;
  }
  paleta1.y += paleta1.vy;
  paleta1.y = constrain(paleta1.y, 5, ALTO - TAM_PALETA.alto - 5);

  // Jugador 2 (↑/↓) o CPU
  if (modoCPU) {
    moverCPU();
  } else {
    paleta2.vy = 0;
    if (keyIsDown(UP_ARROW)) {
      paleta2.vy = -6;
    }
    if (keyIsDown(DOWN_ARROW)) {
      paleta2.vy = 6;
    }
    paleta2.y += paleta2.vy;
    paleta2.y = constrain(paleta2.y, 5, ALTO - TAM_PALETA.alto - 5);
  }
}

// ---- CPU ----
function moverCPU() {
  let centroPaleta = paleta2.y + TAM_PALETA.alto / 2;
  let error = 15; // margen de error para no ser perfecto
  let velocidadCPU = 4.5;

  if (pelota.x > ANCHO / 2) {
    // La pelota viene hacia la CPU
    if (centroPaleta < pelota.y - error) {
      paleta2.vy = velocidadCPU;
    } else if (centroPaleta > pelota.y + error) {
      paleta2.vy = -velocidadCPU;
    } else {
      paleta2.vy = 0;
    }
  } else {
    // La pelota va hacia el jugador, volver al centro lentamente
    if (centroPaleta < ALTO / 2 - 10) {
      paleta2.vy = velocidadCPU * 0.5;
    } else if (centroPaleta > ALTO / 2 + 10) {
      paleta2.vy = -velocidadCPU * 0.5;
    } else {
      paleta2.vy = 0;
    }
  }

  paleta2.y += paleta2.vy;
  paleta2.y = constrain(paleta2.y, 5, ALTO - TAM_PALETA.alto - 5);
}

// ---- Mover pelota ----
function moverPelota() {
  pelota.x += pelota.vx;
  pelota.y += pelota.vy;

  // Rebote en borde superior e inferior
  if (pelota.y - RADIO_PELOTA <= 0) {
    pelota.y = RADIO_PELOTA;
    pelota.vy = abs(pelota.vy);
    reproducirSonido(220, 0.08);
  }
  if (pelota.y + RADIO_PELOTA >= ALTO) {
    pelota.y = ALTO - RADIO_PELOTA;
    pelota.vy = -abs(pelota.vy);
    reproducirSonido(220, 0.08);
  }

  // Guardar posición para el trazo
  historialPelota.push({ x: pelota.x, y: pelota.y });
  if (historialPelota.length > 12) {
    historialPelota.shift();
  }
}

// ---- Detectar colisiones ----
function detectarColisiones() {
  // Colisión con paleta 1 (izquierda)
  if (colisionaPaleta(pelota, paleta1)) {
    pelota.vx = abs(pelota.vx);
    let impacto = (pelota.y - (paleta1.y + TAM_PALETA.alto / 2)) / (TAM_PALETA.alto / 2);
    pelota.vy = impacto * 5;
    acelerarPelota();
    reproducirSonido(440, 0.1);
  }

  // Colisión con paleta 2 (derecha)
  if (colisionaPaleta(pelota, paleta2)) {
    pelota.vx = -abs(pelota.vx);
    let impacto = (pelota.y - (paleta2.y + TAM_PALETA.alto / 2)) / (TAM_PALETA.alto / 2);
    pelota.vy = impacto * 5;
    acelerarPelota();
    reproducirSonido(440, 0.1);
  }

  // Gol: la pelota sale por los bordes izquierdo/derecho
  if (pelota.x + RADIO_PELOTA < 0) {
    // Punto para el jugador derecho (J2)
    puntosJ2++;
    reproducirSonido(330, 0.2);
    marcarPunto();
    return;
  }
  if (pelota.x - RADIO_PELOTA > ANCHO) {
    // Punto para el jugador izquierdo (J1)
    puntosJ1++;
    reproducirSonido(330, 0.2);
    marcarPunto();
    return;
  }
}

function colisionaPaleta(p, pal) {
  // Área de la paleta
  let palIzq = pal.x;
  let palDer = pal.x + TAM_PALETA.ancho;
  let palArr = pal.y;
  let palAba = pal.y + TAM_PALETA.alto;

  // Detección círculo vs rectángulo
  let cx = p.x;
  let cy = p.y;
  let r = RADIO_PELOTA;

  let cercaX = max(palIzq, min(cx, palDer));
  let cercaY = max(palArr, min(cy, palAba));
  let distX = cx - cercaX;
  let distY = cy - cercaY;

  return (distX * distX + distY * distY) < (r * r);
}

function acelerarPelota() {
  let velActual = mag(pelota.vx, pelota.vy);
  if (velActual < VEL_MAX) {
    let factor = (velActual + ACELERACION) / velActual;
    pelota.vx *= factor;
    pelota.vy *= factor;
  }
}

// ---- Gol / punto ----
function marcarPunto() {
  // Verificar si alguien ganó
  if (puntosJ1 >= PUNTOS_LIMITE || puntosJ2 >= PUNTOS_LIMITE) {
    estado = ESTADO.FIN;
    return;
  }
  resetearPelota();
  iniciarCuentaRegresiva();
}

// ============================================================
//  DIBUJADO DE ELEMENTOS
// ============================================================

function dibujarPaletas() {
  // Paleta 1 (izquierda) - efecto de brillo
  let c1 = color('#ff6b6b');
  dibujarPaletaConBrillo(paleta1.x, paleta1.y, c1);

  // Paleta 2 (derecha)
  let c2 = modoCPU ? color('#ffd93d') : color('#4ecdc4');
  dibujarPaletaConBrillo(paleta2.x, paleta2.y, c2);
}

function dibujarPaletaConBrillo(x, y, col) {
  // Brillo exterior
  let br = color(red(col), green(col), blue(col), 40);
  fill(br);
  rect(x - 3, y - 3, TAM_PALETA.ancho + 6, TAM_PALETA.alto + 6, 4);

  // Cuerpo
  fill(col);
  rect(x, y, TAM_PALETA.ancho, TAM_PALETA.alto, 3);

  // Reflejo
  fill(255, 255, 255, 30);
  rect(x + 3, y + 8, TAM_PALETA.ancho - 6, TAM_PALETA.alto - 16, 2);
}

function dibujarTrazoPelota() {
  noStroke();
  for (let i = 0; i < historialPelota.length; i++) {
    let alpha = map(i, 0, historialPelota.length - 1, 10, 180);
    let r = map(i, 0, historialPelota.length - 1, 3, RADIO_PELOTA);
    fill(255, 255, 255, alpha);
    ellipse(historialPelota[i].x, historialPelota[i].y, r * 2, r * 2);
  }
}

function dibujarPelota() {
  fill('#ffffff');
  ellipse(pelota.x, pelota.y, RADIO_PELOTA * 2, RADIO_PELOTA * 2);

  // Brillo interior
  fill(255, 255, 255, 60);
  ellipse(pelota.x - 2, pelota.y - 2, RADIO_PELOTA * 0.6, RADIO_PELOTA * 0.6);
}

function mostrarMarcador() {
  textAlign(CENTER, TOP);
  textSize(56);
  fill(255, 255, 255, 60);
  text(puntosJ1 + '    ' + puntosJ2, ANCHO / 2, 20);

  // Indicador de límite de puntos
  textSize(12);
  fill(255, 255, 255, 30);
  text('Primero en ' + PUNTOS_LIMITE, ANCHO / 2, 80);

  // Indicadores de pausa y CPU
  if (estado === ESTADO.JUGANDO) {
    textSize(12);
    fill(255, 255, 255, 60);
    textAlign(LEFT, TOP);
    text('[P] Pausar', 10, ALTO - 25);
    textAlign(RIGHT, TOP);
    let modoTexto = modoCPU ? 'CPU: ON [C]' : 'CPU: OFF [C]';
    text(modoTexto, ANCHO - 10, ALTO - 25);
  }
}

// ============================================================
//  PANTALLA DE PAUSA
// ============================================================

function pantallaPausa() {
  dibujarPaletas();
  dibujarTrazoPelota();
  dibujarPelota();
  mostrarMarcador();

  // Overlay
  fill(0, 0, 0, 150);
  rect(0, 0, ANCHO, ALTO);

  textAlign(CENTER, CENTER);
  textSize(50);
  fill('#ffd93d');
  text('PAUSA', ANCHO / 2, ALTO / 2 - 30);

  textSize(18);
  fill(200);
  text('Pulsa P para reanudar', ANCHO / 2, ALTO / 2 + 30);
}

// ============================================================
//  PANTALLA DE FIN
// ============================================================

function pantallaFin() {
  dibujarFondo();
  dibujarPaletas();

  textAlign(CENTER, CENTER);
  textSize(64);
  let ganador = puntosJ1 >= PUNTOS_LIMITE ? 'Jugador 1' : (modoCPU ? 'CPU' : 'Jugador 2');
  fill('#ff6b6b');
  text('¡' + ganador + ' gana!', ANCHO / 2, ALTO / 2 - 60);

  textSize(28);
  fill(255, 255, 255, 180);
  text(puntosJ1 + ' - ' + puntosJ2, ANCHO / 2, ALTO / 2 + 10);

  textSize(18);
  fill(200);
  text('Pulsa ESPACIO para jugar de nuevo', ANCHO / 2, ALTO / 2 + 70);
}

// ============================================================
//  SONIDO (Web Audio API)
// ============================================================

function reproducirSonido(frecuencia, duracion) {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  try {
    let osc = audioCtx.createOscillator();
    let gan = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = frecuencia;
    gan.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gan.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duracion);
    osc.connect(gan);
    gan.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duracion);
  } catch (e) {
    // Silenciar errores de audio
  }
}

// ============================================================
//  EVENTOS DE TECLADO
// ============================================================

function keyPressed() {
  // Espacio: iniciar o reiniciar
  if (key === ' ') {
    if (estado === ESTADO.INICIO || estado === ESTADO.FIN) {
      resetearPuntaje();
      resetearPosiciones();
      iniciarCuentaRegresiva();
      return;
    }
  }

  // P: pausa (solo mientras se juega)
  if (key === 'p' || key === 'P') {
    if (estado === ESTADO.JUGANDO) {
      estado = ESTADO.PAUSADO;
    } else if (estado === ESTADO.PAUSADO) {
      estado = ESTADO.JUGANDO;
    }
  }

  // C: toggle CPU
  if (key === 'c' || key === 'C') {
    if (estado === ESTADO.INICIO || estado === ESTADO.JUGANDO || estado === ESTADO.PAUSADO) {
      modoCPU = !modoCPU;
    }
  }
}
