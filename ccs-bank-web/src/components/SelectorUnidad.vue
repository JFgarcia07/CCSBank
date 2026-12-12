<script setup lang="ts">
import { computed } from 'vue'
import { semanaCorta } from '@/lib/semana'
import type { Unidad } from '@/types/unidades'

const seleccion = defineModel<string>({ required: true })
const props = defineProps<{ unidades: Unidad[]; puedeAdministrar?: boolean; error?: string }>()
const emit = defineEmits<{ cambio: []; administrar: [] }>()

const anios = computed(() => [...new Set(props.unidades.map((u) => u.anio))])
const anio = computed(() => props.unidades.find((u) => u.id === seleccion.value)?.anio ?? anios.value.at(-1))
const delAnio = computed(() => props.unidades.filter((u) => u.anio === anio.value))

function elegir(id: string) {
  if (id === seleccion.value) return
  seleccion.value = id
  emit('cambio')
}

function cambiarAnio(valor: string) {
  const primera = props.unidades.find((u) => u.anio === Number(valor))
  if (primera) elegir(primera.id)
}

const etiqueta = (u: Unidad) =>
  u.cerrada ? 'Cerrada' : u.estado === 'actual' ? 'En curso' : u.estado === 'futura' ? 'Próxima' : 'Terminada'
</script>

<template>
  <section class="unidades" aria-label="Unidad">
    <p v-if="error" class="aviso" role="alert">{{ error }}</p>
    <p v-else-if="!unidades.length" class="aviso">
      Aún no hay unidades configuradas, así que se muestra todo junto.
      {{ puedeAdministrar ? 'Pon las fechas de cada quarter.' : 'El administrador debe poner sus fechas.' }}
    </p>
    <div v-else class="botones" role="group" aria-label="Elegir unidad">
      <button
        v-for="u in delAnio"
        :key="u.id"
        type="button"
        class="unidad"
        :class="[u.estado, { activa: u.id === seleccion }]"
        :aria-pressed="u.id === seleccion"
        @click="elegir(u.id)"
      >
        <strong>{{ u.nombre.replace(` ${u.anio}`, '') }}</strong>
        <small>{{ semanaCorta(u.inicio) }} – {{ semanaCorta(u.fin) }}</small>
        <span class="marca">{{ etiqueta(u) }}</span>
      </button>
    </div>

    <div class="extras">
      <select
        v-if="anios.length > 1"
        class="entrada anio"
        aria-label="Año"
        :value="anio"
        @change="cambiarAnio(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
      </select>
      <span v-else-if="anio" class="anio-unico">{{ anio }}</span>
      <button v-if="puedeAdministrar" type="button" class="btn secundario chico" @click="emit('administrar')">
        Fechas y cierre de unidades
      </button>
    </div>
  </section>
</template>

<style scoped>
.unidades {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.botones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}

.unidad {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 12px 14px;
  font: inherit;
  color: var(--color-azul-2);
  text-align: left;
  cursor: pointer;
  background: #fff;
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-md);
}

.unidad strong {
  font-family: var(--fuente-titulo);
}

.unidad small,
.marca {
  font-size: 0.78rem;
  color: var(--color-texto-suave);
}

.unidad.actual .marca {
  font-weight: 600;
  color: var(--ok-texto);
}

.unidad.activa {
  color: #fff;
  background: var(--color-azul-2);
  border-color: var(--color-azul-2);
}

.unidad.activa small,
.unidad.activa .marca {
  color: #fff;
}

.extras {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.anio {
  width: auto;
}

.anio-unico {
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.aviso {
  margin: 0;
  color: var(--color-texto-suave);
}
</style>
