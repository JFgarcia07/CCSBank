<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Alerta from '@/components/Alerta.vue'
import { mensajeDeError } from '@/lib/errores'
import { tiendaService } from '@/services/tienda.service'
import type { AperturaTienda } from '@/types/tienda'

const props = defineProps<{ claseId: string; apertura: AperturaTienda }>()
const emit = defineEmits<{ guardado: [AperturaTienda] }>()

const abre = ref(props.apertura.abreEn ?? '')
const cierra = ref(props.apertura.cierraEn ?? '')
const guardando = ref(false)
const error = ref('')
const aviso = ref('')

watch(
  () => props.apertura,
  (a) => {
    abre.value = a.abreEn ?? ''
    cierra.value = a.cierraEn ?? ''
  },
)

const fecha = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const resumen = computed(() => {
  const a = props.apertura
  if (a.estado === 'programada' && a.abreEn) return `Cerrada hasta el ${fecha(a.abreEn)}`
  if (a.estado === 'cerrada') return a.cierraEn ? `Cerró el ${fecha(a.cierraEn)}` : 'Cerrada'
  if (a.cierraEn) return `Abierta hasta el ${fecha(a.cierraEn)}`
  return a.abreEn ? 'Abierta' : 'Abierta, sin fechas programadas'
})

const sinCambios = computed(
  () => abre.value === (props.apertura.abreEn ?? '') && cierra.value === (props.apertura.cierraEn ?? ''),
)

async function guardar(nueva?: { abre: string; cierra: string }) {
  const [a, c] = nueva ? [nueva.abre, nueva.cierra] : [abre.value, cierra.value]
  error.value = ''
  aviso.value = ''
  if (a && c && a > c) {
    error.value = 'La tienda no puede cerrar antes de abrir.'
    return
  }
  guardando.value = true
  try {
    const r = await tiendaService.programarApertura(props.claseId, a || null, c || null)
    aviso.value = a || c ? 'Fechas guardadas.' : 'Quitaste las fechas: la tienda queda siempre abierta.'
    emit('guardado', r)
  } catch (e) {
    error.value = mensajeDeError(e)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <section class="panel" aria-labelledby="apertura">
    <div class="cab">
      <div>
        <h2 id="apertura" class="panel-titulo">Apertura de la tienda</h2>
        <p class="nota">
          Elige desde qué día y hasta qué día pueden comprar tus alumnos. Fuera de esas fechas la tienda aparece cerrada
          para ellos. Sin fechas, queda siempre abierta.
        </p>
      </div>
      <span class="estado-tienda" :class="apertura.estado">{{ resumen }}</span>
    </div>

    <Alerta v-if="aviso" tipo="ok">{{ aviso }}</Alerta>
    <Alerta v-if="error" tipo="error">{{ error }}</Alerta>

    <form class="fechas" @submit.prevent="guardar()">
      <div class="campo">
        <label for="abre" class="etiqueta">Abre el</label>
        <input id="abre" v-model="abre" type="date" class="entrada" />
      </div>
      <div class="campo">
        <label for="cierra" class="etiqueta">Cierra el</label>
        <input id="cierra" v-model="cierra" type="date" class="entrada" :min="abre || undefined" />
      </div>
      <button type="submit" class="btn primario" :disabled="guardando || sinCambios">Guardar fechas</button>
      <button
        v-if="apertura.abreEn || apertura.cierraEn"
        type="button"
        class="btn secundario"
        :disabled="guardando"
        @click="guardar({ abre: '', cierra: '' })"
      >
        Quitar fechas
      </button>
    </form>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  background: #fff;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.cab {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.panel-titulo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  color: var(--color-azul-2);
}

.nota {
  max-width: 560px;
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.estado-tienda {
  padding: 6px 14px;
  font-size: 0.82rem;
  font-weight: 600;
  border-radius: 999px;
}

.estado-tienda.abierta {
  color: #05603a;
  background: #ecfdf3;
}

.estado-tienda.programada {
  color: #93370d;
  background: #fffaeb;
}

.estado-tienda.cerrada {
  color: #b42318;
  background: #fef3f2;
}

.fechas {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
}
</style>
