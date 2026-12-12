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
      <div class="botones">
        <button
          v-for="u in g.lista"
          :key="u.id"
          type="button"
          class="unidad"
          :class="{ actual: u.estado === 'actual' && !u.cerrada }"
          @click="seleccion = u.id"
        >
          <strong>{{ nombreCorto(u) }}</strong>
          <span>{{ fechas(u) }}</span>
          <span class="marca">{{ etiqueta(u) }}</span>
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

.botones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}

.unidad {
  display: flex;
  min-height: 140px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 20px;
  font: inherit;
  color: var(--color-texto-suave);
  cursor: pointer;
  background: #fff;
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-md);
}

.unidad strong {
  font-family: var(--fuente-titulo);
  font-size: 1.35rem;
  color: var(--color-azul-2);
}

.unidad:hover,
.unidad:focus-visible {
  border-color: var(--color-azul-2);
}

.unidad.actual {
  border-color: var(--color-azul-2);
}

.unidad.actual .marca {
  font-weight: 700;
  color: var(--ok-texto);
}

.marca {
  font-size: 0.8rem;
}

.aviso {
  margin: 0;
  color: var(--color-texto-suave);
}
</style>
