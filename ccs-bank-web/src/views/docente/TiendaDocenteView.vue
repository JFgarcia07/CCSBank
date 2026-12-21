<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TarjetasNomina from '@/components/TarjetasNomina.vue'
import TiendaNomina from '@/components/TiendaNomina.vue'
import { mensajeDeError } from '@/lib/errores'
import { aulaService } from '@/services/aula.service'
import type { ClaseAula } from '@/types/aula'

const route = useRoute()
const router = useRouter()

const clases = ref<ClaseAula[]>([])
const claseId = ref('')
const cargando = ref(true)
const error = ref('')

// La pestaña va en la dirección (?ver=tarjetas), así se puede enlazar directo desde el Dashboard.
const pestana = ref<'productos' | 'tarjetas'>(route.query.ver === 'tarjetas' ? 'tarjetas' : 'productos')
function elegir(p: 'productos' | 'tarjetas') {
  pestana.value = p
  router.replace({ query: { ...route.query, ver: p === 'tarjetas' ? 'tarjetas' : undefined } })
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    clases.value = await aulaService.clases()
    claseId.value = clases.value[0]?.id ?? ''
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudieron cargar tus clases.')
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <div class="pagina">
    <header class="cabecera">
      <div>
        <h1 class="titulo">Tienda</h1>
        <p class="sub">Los premios de tu clase: productos, compras por entregar y tarjetas NFC.</p>
      </div>
      <div v-if="clases.length > 1" class="selector campo">
        <label for="clase" class="etiqueta">Clase</label>
        <select id="clase" v-model="claseId" class="entrada">
          <option v-for="c in clases" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.totalAlumnos }})</option>
        </select>
      </div>
      <p v-else-if="clases[0]" class="clase-unica">{{ clases[0].nombre }}</p>
    </header>

    <p v-if="cargando" class="estado" role="status">Cargando…</p>

    <div v-else-if="error" class="estado error" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn secundario" @click="cargar">Reintentar</button>
    </div>

    <div v-else-if="!clases.length" class="estado">
      <p><strong>Aún no tienes clases asignadas.</strong></p>
      <p>El administrador debe asignarte una clase para que puedas administrar su tienda.</p>
    </div>

    <template v-else>
      <div class="pestanas" role="tablist" aria-label="Secciones de la tienda">
        <button
          type="button"
          role="tab"
          class="pestana"
          :class="{ activa: pestana === 'productos' }"
          :aria-selected="pestana === 'productos'"
          @click="elegir('productos')"
        >
          Productos y compras
        </button>
        <button
          type="button"
          role="tab"
          class="pestana"
          :class="{ activa: pestana === 'tarjetas' }"
          :aria-selected="pestana === 'tarjetas'"
          @click="elegir('tarjetas')"
        >
          Tarjetas NFC
        </button>
      </div>

      <TiendaNomina v-if="pestana === 'productos'" :key="claseId" :clase-id="claseId" />
      <TarjetasNomina v-else :key="claseId" :clase-id="claseId" />
    </template>
  </div>
</template>

<style scoped>
.selector {
  min-width: 220px;
}

.clase-unica {
  margin: 0;
  padding: 6px 14px;
  font-weight: 600;
  color: var(--color-azul-2);
  background: #fff;
  border: 1px solid var(--color-borde);
  border-radius: 999px;
}
</style>
