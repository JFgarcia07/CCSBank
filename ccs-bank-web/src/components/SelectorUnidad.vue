<script setup lang="ts">
import { computed } from 'vue'
import { semanaCorta } from '@/lib/semana'
import type { Unidad } from '@/types/unidades'

/** Vacío = portada con un botón por unidad; con valor = barra de la unidad en la que se está. */
const seleccion = defineModel<string>({ required: true })
const props = defineProps<{ unidades: Unidad[]; puedeAdministrar?: boolean; error?: string }>()
const emit = defineEmits<{ administrar: [] }>()

const elegida = computed(() => props.unidades.find((u) => u.id === seleccion.value) ?? null)
/** El año más reciente primero. */
const anios = computed(() =>
  [...new Set(props.unidades.map((u) => u.anio))]
    .sort((a, b) => b - a)
    .map((anio) => ({ anio, lista: props.unidades.filter((u) => u.anio === anio) })),
)

const nombreCorto = (u: Unidad) => u.nombre.replace(` ${u.anio}`, '')
const fechas = (u: Unidad) => `${semanaCorta(u.inicio)} – ${semanaCorta(u.fin)}`
const etiqueta = (u: Unidad) =>
  u.cerrada ? 'Cerrada' : u.estado === 'actual' ? 'En curso' : u.estado === 'futura' ? 'Próxima' : 'Terminada'

const DIA = 24 * 60 * 60 * 1000
/** Hoy en Guatemala (UTC-6), igual que el servidor. */
const hoy = Date.parse(new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10))

const enCurso = (u: Unidad) => u.estado === 'actual' && !u.cerrada

/** Cuánto va de la unidad, de 0 a 100. */
function avance(u: Unidad) {
  if (u.estado === 'pasada') return 100
  if (u.estado === 'futura') return 0
  const inicio = Date.parse(u.inicio)
  return Math.round(((hoy - inicio + DIA) / (Date.parse(u.fin) - inicio + DIA)) * 100)
}

function detalle(u: Unidad) {
  if (u.cerrada) return 'Solo consulta'
  if (u.estado === 'pasada') return props.puedeAdministrar ? 'Por cerrar' : 'Ya finalizó'
  if (u.estado === 'futura') {
    const faltan = Math.round((Date.parse(u.inicio) - hoy) / DIA)
    return faltan === 1 ? 'Empieza mañana' : `Empieza en ${faltan} días`
  }
  const quedan = Math.round((Date.parse(u.fin) - hoy) / DIA)
  return quedan === 0 ? 'Termina hoy' : quedan === 1 ? 'Queda 1 día' : `Quedan ${quedan} días`
}
</script>

<template>
  <section class="unidades" :class="{ portada: unidades.length && !elegida }" aria-label="Unidades">
    <p v-if="error" class="aviso" role="alert">{{ error }}</p>
    <p v-else-if="!unidades.length" class="aviso">
      Aún no hay unidades configuradas, así que se muestra todo junto.
      {{ puedeAdministrar ? 'Pon las fechas de cada quarter.' : 'El administrador debe poner sus fechas.' }}
    </p>

    <div v-else-if="elegida" class="barra-unidad">
      <button type="button" class="btn secundario chico" @click="seleccion = ''">← Unidades</button>
      <h2 class="nombre">{{ elegida.nombre }}</h2>
      <span class="detalle">{{ fechas(elegida) }} · {{ etiqueta(elegida) }}</span>
    </div>

    <div v-for="g in elegida ? [] : anios" :key="g.anio" class="anio">
      <h2 class="anio-titulo">{{ g.anio }}</h2>
      <div class="tarjetas">
        <button
          v-for="u in g.lista"
          :key="u.id"
          type="button"
          class="unidad"
          :class="{ actual: enCurso(u) }"
          @click="seleccion = u.id"
        >
          <span class="fila">
            <span class="numero" aria-hidden="true">{{ u.numero }}</span>
            <span class="estado-unidad">{{ etiqueta(u) }}</span>
          </span>
          <span class="cuerpo">
            <strong>{{ nombreCorto(u) }}</strong>
            <span class="fechas">{{ fechas(u) }}</span>
          </span>
          <span class="pie">
            <span class="barra" aria-hidden="true"><span :style="{ width: `${avance(u)}%` }"></span></span>
            <span class="fila">
              <span>{{ detalle(u) }}</span>
              <span class="entrar">Entrar →</span>
            </span>
          </span>
        </button>
      </div>
    </div>

    <div v-if="puedeAdministrar && !elegida" class="extras">
      <button type="button" class="btn secundario" @click="emit('administrar')">Fechas y cierre de unidades</button>
    </div>
  </section>
</template>

<style scoped>
.unidades {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.portada {
  position: relative;
  flex: 1;
  padding: 20px 28px 28px;
}

.barra-unidad {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
}

.nombre {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: 1.2rem;
  color: var(--color-azul-2);
}

.detalle {
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.anio {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
}

.anio-titulo {
  margin: 0;
  line-height: 38px;
  font-family: var(--fuente-titulo);
  font-size: 1.1rem;
  color: var(--color-azul-2);
}

.tarjetas {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  max-height: 460px;
}

.unidad {
  display: flex;
  min-width: 0;
  min-height: 300px;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  font: inherit;
  color: var(--color-texto-suave);
  text-align: left;
  cursor: pointer;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-top: 5px solid var(--color-acento);
  border-radius: 16px;
  box-shadow: var(--sombra-sm);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}

.unidad:hover,
.unidad:focus-visible {
  box-shadow: var(--sombra-md);
  transform: translateY(-4px);
}

.unidad:focus-visible {
  outline: 3px solid var(--color-acento);
  outline-offset: 2px;
}

.fila {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.numero {
  font-family: var(--fuente-titulo);
  font-size: clamp(3.5rem, 6vw, 5.5rem);
  font-weight: 700;
  line-height: 1;
  color: var(--color-acento);
}

.estado-unidad {
  align-self: flex-start;
  padding: 4px 12px;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--color-fondo);
  border: 1px solid var(--color-borde);
  border-radius: 999px;
}

.cuerpo,
.pie {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cuerpo strong {
  font-family: var(--fuente-titulo);
  font-size: clamp(1.15rem, 1.8vw, 1.6rem);
  line-height: 1.2;
  color: var(--color-azul-2);
}

.fechas {
  font-size: 0.95rem;
}

.pie {
  gap: 12px;
  font-size: 0.85rem;
}

.barra {
  display: block;
  height: 6px;
  overflow: hidden;
  background: var(--color-borde);
  border-radius: 999px;
}

.barra span {
  display: block;
  height: 100%;
  background: var(--color-acento);
}

.entrar {
  font-weight: 600;
  color: var(--color-azul-2);
}

/* La unidad en curso destaca en azul. */
.unidad.actual {
  color: #d5d9e4;
  background: linear-gradient(160deg, var(--color-azul-1), var(--color-azul-2) 70%);
  border-color: var(--color-azul-2);
  border-top-color: var(--color-acento);
  box-shadow: var(--sombra-md);
}

.actual .cuerpo strong,
.actual .entrar {
  color: #fff;
}

.actual .estado-unidad {
  color: var(--color-azul-2);
  background: var(--color-acento);
  border-color: var(--color-acento);
}

.actual .barra {
  background: rgba(255, 255, 255, 0.18);
}

@media (max-width: 1100px) {
  .tarjetas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-height: none;
  }

  .unidad {
    min-height: 230px;
  }
}

@media (max-width: 560px) {
  .tarjetas {
    grid-template-columns: 1fr;
  }

  .unidad {
    min-height: 0;
    gap: 12px;
    padding: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .unidad {
    transition: none;
  }
}

.extras {
  position: absolute;
  top: 20px;
  right: 28px;
}

.aviso {
  margin: 0;
  color: var(--color-texto-suave);
}
</style>
