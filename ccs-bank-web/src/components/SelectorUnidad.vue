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
  <section class="unidades" aria-label="Unidades">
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
            :class="{ actual: u.estado === 'actual' && !u.cerrada }"
            :style="{ '--i': u.numero - 1, gridColumn: u.numero }"
            @click="seleccion = u.id"
          >
            <span class="trozo" aria-hidden="true"></span>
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

.barra-unidad {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
}

.nombre,
.anio-titulo {
  margin: 0;
  font-family: var(--fuente-titulo);
  color: var(--color-azul-2);
}

.nombre {
  font-size: 1.2rem;
}

.anio-titulo {
  margin-bottom: 8px;
  font-size: 1rem;
}

.detalle {
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.marco {
  container-type: inline-size;
}

.botones {
  --hueco: 8px;
  --ancho: min(98px, 11vh, (100cqw - 3 * var(--hueco) - 4px) / 4);
  /* El logo es cuadrado: mide de alto lo mismo que los cuatro botones juntos de ancho. */
  --lado: calc(4 * var(--ancho) + 3 * var(--hueco));
  display: grid;
  grid-template-columns: repeat(4, var(--ancho));
  justify-content: center;
  gap: var(--hueco);
  padding: 6px 2px 2px;
}

.unidad {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 0;
  overflow: hidden;
  font: inherit;
  cursor: pointer;
  background: #fff;
  border: 0;
  border-radius: var(--radio-md);
  box-shadow: 0 0 0 1px var(--color-borde);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}

.unidad:hover,
.unidad:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--color-azul-2),
    0 8px 18px rgba(27, 38, 68, 0.18);
  transform: translateY(-4px);
}

.trozo {
  display: block;
  height: var(--lado);
  background-image: var(--logo);
  background-repeat: no-repeat;
  background-size: var(--lado) var(--lado);
  background-position: calc(var(--i) * -1 * (var(--ancho) + var(--hueco))) 0;
}

.texto {
  display: flex;
  height: 170px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  gap: 6px;
  padding: 12px 0;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
  white-space: nowrap;
  border-top: 1px solid var(--color-borde);
  writing-mode: vertical-rl;
}

.texto strong {
  font-family: var(--fuente-titulo);
  font-size: 1.25rem;
  color: var(--color-azul-2);
}

.marca {
  font-size: 0.75rem;
}

.unidad.actual {
  box-shadow: 0 0 0 3px var(--color-azul-2);
}

.unidad.actual .texto,
.unidad.actual .texto strong {
  color: #fff;
}

.unidad.actual .texto {
  background: var(--color-azul-2);
}

.unidad.actual .marca {
  font-weight: 700;
}

.aviso {
  margin: 0;
  color: var(--color-texto-suave);
}
</style>
