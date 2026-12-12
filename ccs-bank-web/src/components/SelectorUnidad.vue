<script setup lang="ts">
import { computed } from 'vue'
import logo from '@/assets/logo-ccs-color-600.webp'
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
      <!-- Cada botón lleva una cuarta parte del logo: los cuatro juntos lo completan. -->
      <div class="marco">
        <div class="botones" :style="{ '--logo': `url(${logo})` }">
          <button
            v-for="u in g.lista"
            :key="u.id"
            type="button"
            class="unidad"
            :class="[`u${u.numero - 1}`, { actual: u.estado === 'actual' && !u.cerrada }]"
            :style="{ '--i': u.numero - 1, gridColumn: u.numero }"
            @click="seleccion = u.id"
          >
            <span class="trozo" aria-hidden="true"><span class="pieza"></span></span>
            <span class="texto">
              <strong>{{ nombreCorto(u) }}</strong>
              <span>{{ fechas(u) }}</span>
              <span class="marca">{{ etiqueta(u) }}</span>
            </span>
          </button>
        </div>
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
  padding: 16px 20px 20px;
  background: var(--color-azul-2);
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
  color: var(--color-acento);
}

/* Ocupa todo el alto libre; los botones se miden contra este marco. */
.marco {
  flex: 1;
  position: relative;
  min-height: 420px;
  container-type: inline-size;
}

.botones {
  --hueco: 8px;
  --texto: 170px;
  /* Cuarta parte del logo (cuadrado), lo más grande que quepa a lo ancho y a lo alto. */
  /* El alto libre es la pantalla menos la barra, los márgenes, el año y el texto. */
  --pieza: min((100cqw - 3 * var(--hueco)) / 4, max(56px, (100vh - 196px - var(--texto)) / 4));
  --pieza: min((100cqw - 3 * var(--hueco)) / 4, max(56px, (100dvh - 196px - var(--texto)) / 4));
  --lado: calc(4 * var(--pieza) + 3 * var(--hueco));
  display: grid;
  /* Las dos del centro miden lo que su pieza y las de los lados llenan el resto: el logo queda unido. */
  grid-template-columns: minmax(0, 1fr) var(--pieza) var(--pieza) minmax(0, 1fr);
  grid-template-rows: 100%;
  gap: var(--hueco);
  position: absolute;
  inset: 0;
}

.unidad {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: stretch;
  padding: 0;
  overflow: hidden;
  font: inherit;
  cursor: pointer;
  background: #fff;
  border: 0;
  border-radius: var(--radio-md);
  transition: box-shadow 0.15s ease;
}

.unidad:hover,
.unidad:focus-visible {
  outline: none;
  box-shadow: 0 0 0 4px var(--color-acento);
}

.trozo {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
}

.pieza {
  flex: none;
  width: var(--pieza);
  height: var(--lado);
  background-image: var(--logo);
  background-repeat: no-repeat;
  background-size: var(--lado) var(--lado);
  background-position: calc(var(--i) * -1 * (var(--pieza) + var(--hueco))) 0;
}

/* La primera y la última pegan su pieza al centro. */
.unidad.u0 .pieza {
  margin-left: auto;
}

.unidad.u3 .pieza {
  margin-right: auto;
}

.texto {
  display: flex;
  height: var(--texto);
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  gap: 6px;
  padding: 10px 0;
  font-size: 0.9rem;
  color: var(--color-texto-suave);
  white-space: nowrap;
  background: var(--color-crema);
  writing-mode: vertical-rl;
}

.texto strong {
  font-family: var(--fuente-titulo);
  font-size: 1.3rem;
  color: var(--color-azul-2);
}

.marca {
  font-size: 0.8rem;
}

.unidad.actual {
  box-shadow: 0 0 0 4px var(--color-acento);
}

.unidad.actual .texto {
  color: var(--color-azul-2);
  background: var(--color-acento);
}

.unidad.actual .marca {
  font-weight: 700;
}

.extras {
  position: absolute;
  top: 16px;
  right: 20px;
}

.aviso {
  margin: 0;
  color: var(--color-texto-suave);
}
</style>
