<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Alerta from '@/components/Alerta.vue'
import { mensajeDeError } from '@/lib/errores'
import { leerUid, nfcDisponible, normalizarUid } from '@/lib/nfc'
import { aulaService } from '@/services/aula.service'
import { asistenciaService } from '@/services/asistencia.service'
import type { AsistenciaDelDia, EstadoAsistencia } from '@/types/asistencia'
import type { ClaseAula } from '@/types/aula'

const OPCIONES: { valor: EstadoAsistencia; etiqueta: string; corta: string }[] = [
  { valor: 'ASISTIO', etiqueta: 'Asistió', corta: 'Asistió' },
  { valor: 'AUSENCIA_JUSTIFICADA', etiqueta: 'Ausencia justificada', corta: 'Justificada' },
  { valor: 'AUSENCIA_INJUSTIFICADA', etiqueta: 'Ausencia injustificada', corta: 'Injustificada' },
]

const clases = ref<ClaseAula[]>([])
const claseId = ref('')
const fecha = ref('')
const dia = ref<AsistenciaDelDia | null>(null)
const cargandoClases = ref(true)
const cargando = ref(false)
const error = ref('')
const errorClases = ref('')
const guardando = ref<string | null>(null)

const esHoy = computed(() => !!dia.value && dia.value.fecha === dia.value.hoy)
const fechaLarga = computed(() =>
  dia.value
    ? new Date(`${dia.value.fecha}T00:00:00Z`).toLocaleDateString('es-GT', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '',
)

async function cargarClases() {
  cargandoClases.value = true
  errorClases.value = ''
  try {
    clases.value = await aulaService.clases()
    claseId.value = clases.value[0]?.id ?? ''
    if (claseId.value) await cargar()
  } catch (e) {
    errorClases.value = mensajeDeError(e, 'No se pudieron cargar tus clases.')
  } finally {
    cargandoClases.value = false
  }
}

async function cargar(silencioso = false) {
  const id = claseId.value
  const pedida = fecha.value || undefined
  if (!silencioso) cargando.value = true
  error.value = ''
  try {
    const d = await asistenciaService.dia(id, pedida)
    // Ignora respuestas de otra clase o de otro día.
    if (id === claseId.value && (pedida ?? undefined) === (fecha.value || undefined)) {
      dia.value = d
      if (!fecha.value) fecha.value = d.fecha
    }
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudo cargar la asistencia.')
  } finally {
    cargando.value = false
  }
}

function cambiarClase() {
  dia.value = null
  resultado.value = null
  detener()
  cargar()
}

watch(fecha, (nueva, vieja) => {
  // El primer valor lo pone la propia carga; después, cambiar el día recarga.
  if (vieja && nueva && nueva !== dia.value?.fecha) {
    detener()
    resultado.value = null
    cargar()
  }
})

onMounted(cargarClases)

// ───── Marcar a mano ─────
async function marcar(alumnoId: string, estado: EstadoAsistencia) {
  if (!dia.value) return
  const fila = dia.value.alumnos.find((a) => a.alumnoId === alumnoId)
  // Tocar otra vez la opción elegida quita la marca.
  const nuevo = fila?.estado === estado ? null : estado
  guardando.value = alumnoId
  error.value = ''
  try {
    await asistenciaService.marcar(claseId.value, alumnoId, dia.value.fecha, nuevo)
    await cargar(true)
  } catch (e) {
    error.value = mensajeDeError(e)
  } finally {
    guardando.value = null
  }
}

// ───── Con la tarjeta ─────
const resultado = ref<{ tipo: 'ok' | 'aviso' | 'error'; texto: string } | null>(null)
const escuchando = ref(false)
const codigo = ref('')
let cancelar: AbortController | null = null

function mostrar(r: Awaited<ReturnType<typeof asistenciaService.conTarjeta>>) {
  resultado.value = r.yaMarcada
    ? { tipo: 'aviso', texto: `${r.alumno} ya estaba marcado como "Asistió".` }
    : {
        tipo: 'ok',
        texto: `${r.alumno}: asistió.${r.antes ? ' (Antes tenía ausencia; se corrigió.)' : ''}`,
      }
}

async function registrar(uid: string) {
  try {
    mostrar(await asistenciaService.conTarjeta(claseId.value, normalizarUid(uid)))
    await cargar(true)
  } catch (e) {
    resultado.value = { tipo: 'error', texto: mensajeDeError(e) }
  }
}

/** Escucha tarjetas una tras otra hasta que el maestro la detenga. */
async function escuchar() {
  resultado.value = null
  cancelar = new AbortController()
  escuchando.value = true
  try {
    while (escuchando.value && !cancelar.signal.aborted) {
      let uid: string
      try {
        uid = await leerUid(cancelar.signal)
      } catch (e) {
        if (cancelar.signal.aborted) break
        resultado.value = { tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudo leer la tarjeta.' }
        // Si el NFC no se puede activar no tiene sentido reintentar sin parar.
        if (!(e instanceof Error) || !e.message.includes('No se pudo leer la tarjeta')) break
        continue
      }
      await registrar(uid)
      await new Promise((r) => setTimeout(r, 900)) // evita leer dos veces la misma tarjeta
    }
  } finally {
    escuchando.value = false
  }
}

function detener() {
  cancelar?.abort()
  escuchando.value = false
}

async function usarCodigo() {
  const uid = codigo.value.trim()
  if (!uid) return
  codigo.value = ''
  resultado.value = null
  await registrar(uid)
}

onBeforeUnmount(detener)
</script>

<template>
  <div class="pagina">
    <header class="cabecera">
      <div>
        <h1 class="titulo">Asistencia</h1>
        <p class="sub">Marca quién vino acercando su tarjeta, o a mano si hace falta.</p>
      </div>
      <div v-if="clases.length > 1" class="selector campo">
        <label for="clase" class="etiqueta">Clase</label>
        <select id="clase" v-model="claseId" class="entrada" @change="cambiarClase">
          <option v-for="c in clases" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.totalAlumnos }})</option>
        </select>
      </div>
      <p v-else-if="clases[0]" class="clase-unica">{{ clases[0].nombre }}</p>
    </header>

    <p v-if="cargandoClases" class="estado" role="status">Cargando…</p>

    <div v-else-if="errorClases" class="estado error" role="alert">
      <p>{{ errorClases }}</p>
      <button type="button" class="btn secundario" @click="cargarClases">Reintentar</button>
    </div>

    <div v-else-if="!clases.length" class="estado">
      <p><strong>Aún no tienes clases asignadas.</strong></p>
      <p>El administrador debe asignarte una clase para que puedas tomar asistencia.</p>
    </div>

    <template v-else>
      <Alerta v-if="error" tipo="error">{{ error }}</Alerta>

      <!-- Día -->
      <section class="panel dia">
        <div class="campo">
          <label for="fecha" class="etiqueta">Día</label>
          <input id="fecha" v-model="fecha" type="date" class="entrada" :max="dia?.hoy" />
        </div>
        <button v-if="dia && !esHoy" type="button" class="btn secundario" @click="fecha = dia.hoy">Ir a hoy</button>
        <p v-if="dia" class="fecha-larga">{{ fechaLarga }}</p>
      </section>

      <!-- Tarjeta -->
      <section v-if="dia" class="panel" aria-labelledby="tarjeta">
        <h2 id="tarjeta" class="panel-titulo">Con la tarjeta</h2>
        <template v-if="esHoy">
          <p class="nota">Cada alumno acerca su tarjeta y queda como "Asistió". Si ya tenía una ausencia, se corrige.</p>
          <div class="lector">
            <button v-if="!escuchando" type="button" class="btn primario" :disabled="!nfcDisponible()" @click="escuchar">
              Empezar a leer tarjetas
            </button>
            <button v-else type="button" class="btn secundario" @click="detener">Dejar de leer</button>
            <form class="codigo" @submit.prevent="usarCodigo">
              <label for="codigo" class="etiqueta">O escribe el código</label>
              <div class="codigo-fila">
                <input
                  id="codigo"
                  v-model="codigo"
                  class="entrada"
                  autocomplete="off"
                  placeholder="Código de la tarjeta o lector USB"
                />
                <button type="submit" class="btn secundario" :disabled="!codigo.trim()">Marcar</button>
              </div>
            </form>
          </div>
          <p v-if="!nfcDisponible()" class="nota">
            Este navegador no lee tarjetas. Usa Chrome en un teléfono Android, o un lector USB en el campo de código.
          </p>
          <p v-else-if="escuchando" class="escuchando" role="status">Leyendo… acerca una tarjeta al teléfono.</p>
          <Alerta v-if="resultado" :tipo="resultado.tipo">{{ resultado.texto }}</Alerta>
        </template>
        <p v-else class="nota">
          La tarjeta solo marca la asistencia de hoy. Para otro día, marca a mano en la lista.
        </p>
      </section>

      <p v-if="cargando && !dia" class="estado" role="status">Cargando la lista…</p>

      <template v-else-if="dia">
        <!-- Resumen del día -->
        <ul class="resumen-dia" aria-label="Resumen del día">
          <li class="r asistio"><strong>{{ dia.resumen.asistio }}</strong> Asistieron</li>
          <li class="r justificada"><strong>{{ dia.resumen.justificadas }}</strong> Justificadas</li>
          <li class="r injustificada"><strong>{{ dia.resumen.injustificadas }}</strong> Injustificadas</li>
          <li class="r"><strong>{{ dia.resumen.sinMarcar }}</strong> Sin marcar</li>
        </ul>

        <div v-if="!dia.alumnos.length" class="estado">
          <p><strong>Esta clase aún no tiene alumnos activos.</strong></p>
          <p>El administrador los agrega desde Cuentas, eligiendo esta clase.</p>
        </div>

        <ul v-else class="lista-alumnos">
          <li v-for="a in dia.alumnos" :key="a.alumnoId" class="alumno">
            <div class="alumno-info">
              <strong>{{ a.alumno }}</strong>
              <small v-if="a.porTarjeta" class="con-tarjeta">Marcó con su tarjeta</small>
              <small v-else-if="!a.tieneTarjeta" class="sin-tarjeta">Sin tarjeta registrada</small>
            </div>
            <div class="opciones" role="group" :aria-label="`Asistencia de ${a.alumno}`">
              <button
                v-for="o in OPCIONES"
                :key="o.valor"
                type="button"
                class="opcion"
                :class="[o.valor.toLowerCase(), { elegida: a.estado === o.valor }]"
                :aria-pressed="a.estado === o.valor"
                :disabled="guardando === a.alumnoId"
                :title="o.etiqueta"
                @click="marcar(a.alumnoId, o.valor)"
              >
                <span aria-hidden="true">{{ a.estado === o.valor ? '✓ ' : '' }}</span>{{ o.corta }}
              </button>
            </div>
          </li>
        </ul>
        <p v-if="dia.alumnos.length" class="nota pie">Toca otra vez una opción elegida para quitar la marca.</p>
      </template>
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

.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: #fff;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.panel.dia {
  flex-flow: row wrap;
  align-items: flex-end;
  gap: 14px;
}

.fecha-larga {
  margin: 0 0 10px;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  color: var(--color-azul-2);
}

.fecha-larga::first-letter {
  text-transform: uppercase;
}

.panel-titulo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  color: var(--color-azul-2);
}

.nota {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.lector {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
}

.codigo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 240px;
}

.codigo-fila {
  display: flex;
  gap: 8px;
}

.escuchando {
  margin: 0;
  font-weight: 600;
  color: var(--color-azul-1);
}

/* Resumen */
.resumen-dia {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.r {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 12px 14px;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
  background: #fff;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-sm);
}

.r strong {
  font-family: var(--fuente-titulo);
  font-size: 1.35rem;
  color: var(--color-azul-2);
}

/* Lista */
.lista-alumnos {
  display: flex;
  flex-direction: column;
  padding: 0;
  margin: 0;
  list-style: none;
  background: #fff;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.alumno {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 12px 18px;
  border-top: 1px solid var(--color-borde);
}

.alumno:first-child {
  border-top: 0;
}

.alumno-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.con-tarjeta,
.sin-tarjeta {
  font-size: 0.75rem;
  color: var(--color-texto-suave);
}

.opciones {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.opcion {
  padding: 8px 14px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-texto-suave);
  cursor: pointer;
  background: #fff;
  border: 1px solid var(--color-borde-fuerte);
  border-radius: 999px;
}

.opcion:hover:not(:disabled) {
  background: var(--color-crema);
}

.opcion:focus-visible {
  outline: 3px solid var(--color-acento);
  outline-offset: 1px;
}

.opcion.elegida.asistio {
  color: #05603a;
  background: #d1fadf;
  border-color: #12b76a;
}

.opcion.elegida.ausencia_justificada {
  color: #93370d;
  background: #fef0c7;
  border-color: #f79009;
}

.opcion.elegida.ausencia_injustificada {
  color: #b42318;
  background: #fee4e2;
  border-color: #f04438;
}

.pie {
  text-align: center;
}

@media (max-width: 600px) {
  .opciones {
    width: 100%;
  }

  .opcion {
    flex: 1;
    padding: 10px 8px;
  }
}
</style>
