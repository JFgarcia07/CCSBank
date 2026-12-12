<script setup lang="ts">
import { computed, reactive, ref, useId, watch } from 'vue'
import Alerta from '@/components/Alerta.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { mensajeDeError } from '@/lib/errores'
import { unidadesService } from '@/services/unidades.service'
import type { ResumenCierre, Unidad } from '@/types/unidades'

const abierto = defineModel<boolean>({ required: true })
const props = defineProps<{ unidades: Unidad[] }>()
/** Se emite al guardar fechas o cerrar una unidad, para que la pantalla se actualice. */
const emit = defineEmits<{ cambio: [lista: Unidad[]] }>()

const NOMBRES = ['First Quarter', 'Second Quarter', 'Third Quarter', 'Fourth Quarter']

const idTitulo = useId()
const dialogo = ref<HTMLDialogElement | null>(null)
const anio = ref(new Date().getFullYear())
const filas = reactive(NOMBRES.map((nombre, i) => ({ numero: i + 1, nombre, inicio: '', fin: '' })))
const guardando = ref(false)
const error = ref('')
const aviso = ref('')

const dinero = (v: string | number) =>
  `CCS$ ${Number(v).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const guardada = (numero: number) => props.unidades.find((u) => u.anio === anio.value && u.numero === numero)

/** Solo se cierra la unidad terminada más antigua que siga abierta. */
const porCerrar = computed(() => {
  const abiertas = props.unidades.filter((u) => !u.cerrada)
  return abiertas[0]?.estado === 'pasada' ? abiertas[0] : null
})

function llenar() {
  for (const f of filas) {
    const u = guardada(f.numero)
    f.inicio = u?.inicio ?? ''
    f.fin = u?.fin ?? ''
  }
}

watch(abierto, (v) => {
  if (v) {
    anio.value = props.unidades.find((u) => u.estado === 'actual')?.anio ?? props.unidades.at(-1)?.anio ?? new Date().getFullYear()
    error.value = ''
    aviso.value = ''
    llenar()
    if (!dialogo.value?.open) dialogo.value?.showModal()
  } else if (dialogo.value?.open) {
    dialogo.value.close()
  }
})

async function guardar() {
  error.value = ''
  aviso.value = ''
  const incompleta = filas.find((f) => !!f.inicio !== !!f.fin)
  if (incompleta) {
    error.value = `Pon las dos fechas de ${incompleta.nombre}, o deja las dos vacías.`
    return
  }
  const datos = filas.filter((f) => f.inicio).map(({ numero, inicio, fin }) => ({ numero, inicio, fin }))
  if (!datos.length) {
    error.value = 'Pon las fechas de al menos una unidad.'
    return
  }
  guardando.value = true
  try {
    emit('cambio', await unidadesService.guardar(anio.value, datos))
    aviso.value = 'Fechas guardadas.'
  } catch (e) {
    error.value = mensajeDeError(e)
  } finally {
    guardando.value = false
  }
}

// ───── Cerrar unidad ─────
const cerrarAbierto = ref(false)
const resumen = ref<ResumenCierre | null>(null)
const objetivo = ref<Unidad | null>(null)
const calculando = ref(false)
const cerrando = ref(false)
const errorCierre = ref('')

async function pedirCierre(u: Unidad) {
  error.value = ''
  aviso.value = ''
  errorCierre.value = ''
  calculando.value = true
  try {
    resumen.value = await unidadesService.vistaPreviaCierre(u.id)
    objetivo.value = u
    cerrarAbierto.value = true
  } catch (e) {
    error.value = mensajeDeError(e)
  } finally {
    calculando.value = false
  }
}

async function cerrar() {
  const u = objetivo.value
  if (!u) return
  cerrando.value = true
  errorCierre.value = ''
  try {
    await unidadesService.cerrar(u.id)
    cerrarAbierto.value = false
    aviso.value = `${u.nombre} quedó cerrada.`
    emit('cambio', await unidadesService.listar())
  } catch (e) {
    errorCierre.value = mensajeDeError(e)
  } finally {
    cerrando.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialogo"
    class="dialogo"
    :aria-labelledby="idTitulo"
    @close.self="abierto = false"
    @cancel.self="(guardando || cerrando) && $event.preventDefault()"
  >
    <form class="forma" novalidate @submit.prevent="guardar">
      <h2 :id="idTitulo" class="dialogo-titulo">Unidades del año</h2>
      <p class="dialogo-ayuda">Son las mismas para todo el colegio. Cada movimiento cae en la unidad según su fecha.</p>

      <div class="campo">
        <label :for="`${idTitulo}-anio`" class="etiqueta">Año</label>
        <input :id="`${idTitulo}-anio`" v-model.number="anio" type="number" min="2016" max="2100" class="entrada" @change="llenar" />
      </div>

      <fieldset v-for="f in filas" :key="f.numero" class="fila" :disabled="guardada(f.numero)?.cerrada">
        <legend>{{ f.nombre }}<template v-if="guardada(f.numero)?.cerrada"> · cerrada</template></legend>
        <label class="campo">
          <span class="etiqueta">Inicio</span>
          <input v-model="f.inicio" type="date" class="entrada" />
        </label>
        <label class="campo">
          <span class="etiqueta">Fin</span>
          <input v-model="f.fin" type="date" class="entrada" :min="f.inicio || undefined" />
        </label>
      </fieldset>

      <div v-if="porCerrar" class="cierre">
        <p>
          <strong>{{ porCerrar.nombre }}</strong> ya terminó. Al cerrarla, el dinero sobrante se pierde y no se puede deshacer.
        </p>
        <button type="button" class="btn peligro" :disabled="calculando" :aria-busy="calculando" @click="pedirCierre(porCerrar)">
          {{ calculando ? 'Calculando…' : `Cerrar ${porCerrar.nombre}` }}
        </button>
      </div>

      <Alerta v-if="aviso" tipo="ok">{{ aviso }}</Alerta>
      <Alerta v-if="error" tipo="error">{{ error }}</Alerta>

      <div class="acciones">
        <button type="button" class="btn secundario" :disabled="guardando" @click="abierto = false">Salir</button>
        <button type="submit" class="btn primario" :disabled="guardando" :aria-busy="guardando">
          {{ guardando ? 'Guardando…' : 'Guardar fechas' }}
        </button>
      </div>
    </form>

    <ConfirmDialog
      v-model="cerrarAbierto"
      :titulo="`¿Cerrar ${objetivo?.nombre}?`"
      boton="Cerrar la unidad"
      :ejecutando="cerrando"
      :error="errorCierre"
      @confirmar="cerrar"
    >
      <p>
        <strong>{{ dinero(resumen?.totalSaldo ?? 0) }}</strong> sin gastar de {{ resumen?.alumnos }}
        {{ resumen?.alumnos === 1 ? 'alumno' : 'alumnos' }} pasará a cero (todas las clases).
      </p>
      <p>
        Se anularán {{ resumen?.cobrosPendientes }} {{ resumen?.cobrosPendientes === 1 ? 'pago' : 'pagos' }} sin cobrar
        ({{ dinero(resumen?.totalPendiente ?? 0) }}). Las deudas pasan a la siguiente unidad.
      </p>
      <p><strong>No se puede deshacer.</strong> Antes, revisa que todos hayan cobrado y comprado.</p>
    </ConfirmDialog>
  </dialog>
</template>

<style scoped>
.fila {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 0;
  padding: 10px 12px 12px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-sm);
}

.fila legend {
  padding: 0 6px;
  font-weight: 600;
  color: var(--color-azul-2);
}

.cierre {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  background: var(--peligro-fondo);
  border: 1px solid var(--peligro-borde);
  border-radius: var(--radio-sm);
}

.cierre p {
  margin: 0;
}
</style>
