<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { DESCRIPCIONES, itemsNavegacion } from '@/lib/navegacion'
import { useAuthStore } from '@/stores/auth'
import logo from '@/assets/logo-ccs-color-600.webp'

const auth = useAuthStore()

/** Atajos a cada sección, agrupados igual que el menú. */
const secciones = computed(() => {
  const grupos: { titulo: string; items: ReturnType<typeof itemsNavegacion> }[] = []
  for (const item of itemsNavegacion(auth.esStaff, auth.rol === 'ADMIN')) {
    if (item.id === 'inicio' || !item.ruta) continue
    const titulo = item.grupo ?? 'Resumen'
    const grupo = grupos.find((g) => g.titulo === titulo)
    if (grupo) grupo.items.push(item)
    else grupos.push({ titulo, items: [item] })
  }
  return grupos
})

const etiquetaRol = computed(
  () => ({ ALUMNO: 'Alumno', MAESTRO: 'Maestro', ADMIN: 'Administrador' })[auth.rol ?? 'ALUMNO'],
)

const pasos = computed(() =>
  auth.esStaff
    ? [
        { titulo: 'Revisa', ruta: 'nomina', texto: 'Aprueba o rechaza los reportes semanales en PDF de tus alumnos, en Nómina.' },
        { titulo: 'Paga', ruta: 'nomina', texto: 'Paga los salarios y emite bonus o fines, también en Nómina.' },
        { titulo: 'Autoriza', ruta: 'tienda-clase', texto: 'Aprueba las solicitudes de tarjeta NFC de tus alumnos, en Tienda.' },
        { titulo: 'Gestiona', ruta: 'tienda-clase', texto: 'Mantén los premios y existencias al día, en Tienda.' },
      ]
    : [
        { titulo: 'Trabaja', ruta: 'trabajo', texto: 'Cumple las tareas de tu trabajo; lo ves en Trabajo.' },
        { titulo: 'Reporta', ruta: 'trabajo', texto: 'Sube cada semana tu reporte en PDF, en Trabajo.' },
        { titulo: 'Cobra', ruta: 'cuenta', texto: 'Cuando tu maestro lo aprueba, cobra tu salario en Cuenta.' },
        { titulo: 'Compra', ruta: 'tienda', texto: 'Al final de la unidad canjea premios en la Tienda.' },
      ],
)

// ───── Vitrina: el logo queda fijo y gira mientras se hace scroll ─────
const INTRO = 0.12 // fracción inicial del recorrido que muestra la presentación
const BARRA = 84 // barra superior fija (68 px) más un margen, donde se detiene la tarjeta (px)

const sinMovimiento =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const vitrina = ref<HTMLElement | null>(null)
const escenario = ref<HTMLElement | null>(null)
const progreso = ref(0)
let cuadro = 0

function calcular() {
  cuadro = 0
  const v = vitrina.value
  const e = escenario.value
  if (!v || !e) return
  const recorrido = v.offsetHeight - e.offsetHeight
  const avance = BARRA - v.getBoundingClientRect().top
  progreso.value = recorrido > 0 ? Math.min(1, Math.max(0, avance / recorrido)) : 0
}

function alHacerScroll() {
  if (!cuadro) cuadro = requestAnimationFrame(calcular)
}

onMounted(() => {
  if (sinMovimiento) return
  window.addEventListener('scroll', alHacerScroll, { passive: true })
  window.addEventListener('resize', alHacerScroll)
  calcular()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', alHacerScroll)
  window.removeEventListener('resize', alHacerScroll)
  if (cuadro) cancelAnimationFrame(cuadro)
})

/** Paso resaltado: -1 durante la presentación, luego 0..3. */
const activo = computed(() => {
  if (sinMovimiento || progreso.value < INTRO) return -1
  const n = pasos.value.length
  return Math.min(n - 1, Math.floor(((progreso.value - INTRO) / (1 - INTRO)) * n))
})

const estiloLogo = computed(() =>
  sinMovimiento
    ? undefined
    : { transform: `rotateY(${-26 + progreso.value * 52}deg) scale(${0.94 + progreso.value * 0.1})` },
)
const estiloAro = computed(() =>
  sinMovimiento ? undefined : { transform: `rotate(${progreso.value * 240}deg)` },
)
const estiloIntro = computed(() =>
  sinMovimiento ? undefined : { opacity: Math.max(0, 1 - progreso.value / INTRO) },
)
</script>

<template>
  <div class="inicio">
    <!-- Cabecera: se saluda una sola vez -->
    <header class="cabecera-inicio">
      <p class="chip">{{ etiquetaRol }} · Carné {{ auth.usuario?.carne }}</p>
      <h1 class="saludo">Hola, {{ auth.usuario?.nombre }}</h1>
      <p class="lema">
        La economía del aula de Calvary School: trabajas, ganas y aprendes a administrar tu dinero.
      </p>
    </header>

    <!-- Atajos: todo lo que puedes hacer y dónde está -->
    <section class="atajos" aria-labelledby="atajos-titulo">
      <h2 id="atajos-titulo" class="atajos-titulo">¿Qué quieres hacer?</h2>
      <div v-for="g in secciones" :key="g.titulo" class="atajos-grupo">
        <h3 class="atajos-seccion">{{ g.titulo }}</h3>
        <div class="atajos-rejilla">
          <RouterLink v-for="i in g.items" :key="i.id" :to="{ name: i.ruta }" class="atajo">
            <svg viewBox="0 0 24 24" class="atajo-icono" aria-hidden="true"><path :d="i.icono" /></svg>
            <span class="atajo-texto">
              <strong>{{ i.etiqueta }}</strong>
              <small>{{ DESCRIPCIONES[i.id] }}</small>
            </span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Vitrina del producto (el logo): una tarjeta más, con el mismo estilo que los atajos -->
    <section ref="vitrina" class="vitrina" :class="{ estatica: sinMovimiento }" aria-labelledby="como-funciona">
      <h3 class="atajos-seccion rotulo">Así funciona</h3>
      <div ref="escenario" class="escenario">
        <div class="intro" :style="estiloIntro">
          <h2 id="como-funciona" class="intro-titulo">Del trabajo al premio</h2>
        </div>

        <div class="pieza">
          <span class="aro" :style="estiloAro" aria-hidden="true" />
          <div class="giro" :style="estiloLogo">
            <div class="flota">
              <img :src="logo" alt="Escudo de Calvary Christian School" class="logo" width="300" height="300" />
            </div>
          </div>
        </div>

        <div class="intro intro-pie" :style="estiloIntro">
          <p v-if="!sinMovimiento" class="pista" aria-hidden="true">Desliza para conocer más <span>↓</span></p>
        </div>

        <ol class="pasos">
          <li
            v-for="(paso, i) in pasos"
            :key="paso.titulo"
            class="paso"
            :class="[i % 2 === 0 ? 'izq' : 'der', `fila-${Math.floor(i / 2) + 1}`, { activo: activo === i }]"
          >
            <span class="numero">{{ i + 1 }}</span>
            <h2 class="paso-titulo">
              <RouterLink :to="{ name: paso.ruta }" class="paso-enlace" :tabindex="activo === i || sinMovimiento ? 0 : -1">
                {{ paso.titulo }} <span aria-hidden="true">→</span>
              </RouterLink>
            </h2>
            <p class="texto">{{ paso.texto }}</p>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>

<style scoped>
.inicio {
  display: flex;
  flex-direction: column;
  gap: 32px;
  max-width: 1100px;
  margin: 0 auto;
}

/* ───── Cabecera ───── */
.cabecera-inicio {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding-top: 8px;
}

.cabecera-inicio .chip {
  margin: 0 0 4px;
}

/* ───── Vitrina ───── */
.vitrina {
  /* Alto = la tarjeta + recorrido de scroll durante el que queda fija. */
  height: calc(100dvh - 100px + 200vh);
}

.rotulo {
  margin-bottom: 12px;
}

.escenario {
  position: sticky;
  top: 84px;
  display: grid;
  grid-template-columns: 1fr minmax(260px, 380px) 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  gap: 0 24px;
  height: calc(100dvh - 100px - 32px);
  min-height: 500px;
  padding: 0 24px;
  overflow: hidden;
  /* Misma tarjeta que los atajos (borde dorado arriba), con un resplandor detrás del escudo. */
  background:
    radial-gradient(ellipse at 50% 50%, #ffffff 0%, rgba(246, 241, 230, 0.85) 55%, var(--color-superficie-suave) 100%);
  border: 1px solid var(--color-borde);
  border-top: 3px solid var(--color-acento);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.pieza {
  position: relative;
  grid-column: 2;
  grid-row: 1 / 3;
  display: grid;
  place-items: center;
  perspective: 1100px;
}

.aro {
  position: absolute;
  width: min(118%, 440px);
  aspect-ratio: 1;
  border: 1.5px dashed rgba(201, 168, 119, 0.85);
  border-radius: 50%;
}

/* Las dos cajas ocupan todo el ancho y centran al logo: si no, quedaría pegado a un lado. */
.giro,
.flota {
  display: grid;
  place-items: center;
  width: 100%;
}

.giro {
  transform-style: preserve-3d;
  will-change: transform;
}

.flota {
  animation: flotar 6s ease-in-out infinite alternate;
  will-change: transform;
}

.logo {
  display: block;
  width: min(100%, clamp(200px, 26vw, 320px));
  height: auto;
  aspect-ratio: 1;
  animation: aparecer 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

@keyframes aparecer {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.85);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes flotar {
  from {
    transform: translateY(-7px);
  }
  to {
    transform: translateY(7px);
  }
}

/* Presentación (se desvanece al empezar a bajar) */
.intro {
  position: absolute;
  inset: 6% 0 auto;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  pointer-events: none;
}

.intro-pie {
  inset: auto 0 5%;
}

.chip {
  margin: 0 0 8px;
  padding: 5px 14px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-azul-2);
  background: var(--color-crema);
  border: 1px solid var(--color-acento);
  border-radius: 999px;
}

.saludo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: clamp(1.9rem, 4vw, 2.8rem);
  line-height: 1.1;
  color: var(--color-azul-2);
}

.intro-titulo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: clamp(1.3rem, 2.6vw, 1.8rem);
  color: var(--color-azul-2);
}

.lema {
  max-width: 52ch;
  margin: 0;
  font-size: 1rem;
  line-height: 1.55;
  color: var(--color-texto-suave);
}

.pista {
  margin: 12px 0 0;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-texto-suave);
}

.pista span {
  display: inline-block;
  animation: rebotar 1.4s ease-in-out infinite;
}

@keyframes rebotar {
  50% {
    transform: translateY(4px);
  }
}

/* Pasos alrededor del producto */
.pasos {
  display: contents;
  margin: 0;
  padding: 0;
  list-style: none;
}

.paso {
  position: relative;
  max-width: 300px;
  opacity: 0;
  transition: opacity 0.45s ease, transform 0.45s ease;
}

.paso.izq {
  grid-column: 1;
  justify-self: end;
  text-align: right;
  transform: translateX(-16px);
}

.paso.der {
  grid-column: 3;
  justify-self: start;
  transform: translateX(16px);
}

.fila-1 {
  grid-row: 1;
}

.fila-2 {
  grid-row: 2;
}

.paso.activo {
  opacity: 1;
  transform: none;
}

.paso::after {
  content: '';
  position: absolute;
  top: 16px;
  width: clamp(24px, 4vw, 56px);
  height: 1px;
  background: var(--color-acento);
}

.izq::after {
  left: 100%;
  margin-left: 14px;
}

.der::after {
  right: 100%;
  margin-right: 14px;
}

.numero {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-bottom: 8px;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-azul-2);
  background: var(--color-acento);
  border-radius: 50%;
}

.paso-titulo {
  margin: 0 0 4px;
  font-family: var(--fuente-titulo);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--color-azul-2);
}

.texto {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--color-texto-suave);
}

.paso {
  pointer-events: none;
}

.paso.activo {
  pointer-events: auto;
}

.paso-enlace {
  color: inherit;
  text-decoration: none;
}

.paso-enlace:hover,
.paso-enlace:focus-visible {
  color: var(--color-acento-texto);
}

/* ───── Atajos ───── */
.atajos {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-top: 8px;
}

.atajos-titulo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: 1.5rem;
  color: var(--color-azul-2);
}

.atajos-seccion {
  margin: 0 0 10px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-acento-texto);
}

.atajos-rejilla {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.atajo {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  color: var(--color-texto);
  text-decoration: none;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-top: 3px solid var(--color-acento);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.atajo:hover,
.atajo:focus-visible {
  box-shadow: var(--sombra-md);
  transform: translateY(-2px);
}

.atajo-icono {
  flex: none;
  width: 40px;
  height: 40px;
  padding: 9px;
  fill: none;
  stroke: var(--color-azul-2);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  background: var(--color-crema);
  border-radius: 12px;
}

.atajo-texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.atajo-texto small {
  font-size: 0.82rem;
  color: var(--color-texto-suave);
}

/* ───── Celulares ───── */
@media (max-width: 700px) {
  .escenario {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0;
    padding: 0 8px;
  }

  .pieza {
    margin-top: 40px;
  }

  .aro {
    width: min(92%, 340px);
  }

  .logo {
    width: clamp(170px, 56vw, 240px);
  }

  /* En celular solo se muestra el paso activo, debajo del logo. */
  .pasos {
    display: block;
  }

  .paso,
  .paso.izq,
  .paso.der {
    position: absolute;
    right: 8px;
    bottom: 3%;
    left: 8px;
    max-width: none;
    text-align: center;
    transform: translateY(10px);
  }

  .paso.activo {
    transform: none;
  }

  .paso::after {
    display: none;
  }
}

/* ───── Sin animaciones: todo visible, sin escenario fijo ───── */
.estatica {
  height: auto;
}

.estatica .intro-titulo {
  margin-bottom: 8px;
}

.estatica .escenario {
  position: static;
  height: auto;
  min-height: 0;
  padding: 24px 0;
  row-gap: 24px;
}

.estatica .intro {
  position: static;
  grid-column: 1 / -1;
  grid-row: auto;
}

.estatica .intro-pie {
  order: 3;
}

.estatica .pasos {
  display: contents;
}

.estatica .paso {
  pointer-events: auto;
  position: static;
  opacity: 1;
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .flota,
  .logo,
  .pista span {
    animation: none;
  }
}
</style>
