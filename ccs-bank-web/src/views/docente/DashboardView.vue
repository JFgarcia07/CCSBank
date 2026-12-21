<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import Alerta from '@/components/Alerta.vue'
import GraficaSemanas from '@/components/GraficaSemanas.vue'
import { mensajeDeError } from '@/lib/errores'
import { useUnidades } from '@/lib/unidades'
import { dashboardService } from '@/services/dashboard.service'
import type { ResumenDashboard } from '@/types/dashboard'

const { unidades, unidadesListas, errorUnidades, cargarUnidades } = useUnidades()

const resumen = ref<ResumenDashboard | null>(null)
const error = ref('')
const cargando = ref(true)

const dinero = (v: string | number) =>
  `CCS$ ${Number(v).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const suma = (a: string, b: string) => Number(a) + Number(b)

// Abre en la unidad en curso (o la última que terminó). Si ninguna ha empezado, en la vista general.
const seleccion = ref<string | null>(null)
const porDefecto = computed(
  () =>
    unidades.value.find((u) => u.estado === 'actual') ??
    [...unidades.value].reverse().find((u) => u.estado === 'pasada'),
)
/** Vacío = general. */
const elegida = computed(() => seleccion.value ?? porDefecto.value?.id ?? '')
const sinEmpezar = computed(() => unidades.value.find((u) => u.id === elegida.value)?.estado === 'futura')

async function cargar() {
  const pedida = elegida.value
  cargando.value = true
  error.value = ''
  try {
    const datos = await dashboardService.resumen(pedida)
    if (pedida === elegida.value) resumen.value = datos
  } catch (e) {
    if (pedida === elegida.value) error.value = mensajeDeError(e, 'No se pudo cargar el resumen.')
  } finally {
    if (pedida === elegida.value) cargando.value = false
  }
}

const pendientes = computed(() => {
  const a = resumen.value?.atencion
  if (!a) return []
  return [
    { etiqueta: 'Reportes por revisar', total: a.reportesPorRevisar, ruta: 'nomina' },
    { etiqueta: 'Salarios por pagar', total: a.salariosPorPagar, ruta: 'nomina' },
    { etiqueta: 'Premios por entregar', total: a.entregasPendientes, ruta: 'tienda-clase' },
    { etiqueta: 'Tarjetas solicitadas', total: a.tarjetasSolicitadas, ruta: 'tienda-clase', ver: 'tarjetas' },
  ]
})

onMounted(async () => {
  await cargarUnidades()
  await cargar()
  watch(elegida, cargar)
})
</script>

<template>
  <section class="pagina">
    <header class="cabecera">
      <div>
        <h1 class="titulo">Dashboard</h1>
        <p class="sub">
          Resumen de las cuentas de tus alumnos{{ elegida ? '.' : ': saldo actual y movimiento de las últimas 12 semanas.' }}
        </p>
      </div>
    </header>

    <nav v-if="unidades.length" class="pestanas" aria-label="Unidad">
      <button type="button" class="pestana" :class="{ activa: !elegida }" :aria-pressed="!elegida" @click="seleccion = ''">
        General
      </button>
      <button
        v-for="u in unidades"
        :key="u.id"
        type="button"
        class="pestana"
        :class="{ activa: elegida === u.id }"
        :aria-pressed="elegida === u.id"
        @click="seleccion = u.id"
      >
        {{ u.nombre }}
      </button>
    </nav>

    <Alerta v-if="errorUnidades" tipo="error">{{ errorUnidades }}</Alerta>
    <Alerta v-if="error" tipo="error">{{ error }}</Alerta>

    <p v-if="!unidadesListas || (cargando && !resumen)" class="estado">Cargando…</p>
    <p v-else-if="resumen && !resumen.clases.length" class="estado">Todavía no tienes clases asignadas.</p>

    <template v-else-if="resumen">
      <Alerta v-if="sinEmpezar" tipo="info">
        Esta unidad todavía no empieza. Si es la siguiente, ya incluye lo emitido desde que terminó la anterior.
      </Alerta>
      <div class="resumen">
        <div class="stat">
          <span class="stat-etiqueta">Dinero en cuentas</span>
          <strong class="stat-valor" :class="{ negativo: Number(resumen.totales.saldo) < 0 }">
            {{ dinero(resumen.totales.saldo) }}
          </strong>
          <span class="stat-nota">{{ resumen.totales.alumnos }} alumnos</span>
        </div>
        <div class="stat">
          <span class="stat-etiqueta">Ganado</span>
          <strong class="stat-valor">{{ dinero(suma(resumen.totales.salarios, resumen.totales.bonus)) }}</strong>
          <span class="stat-nota">
            Salarios {{ dinero(resumen.totales.salarios) }} · Bonus {{ dinero(resumen.totales.bonus) }}
          </span>
        </div>
        <div class="stat">
          <span class="stat-etiqueta">Gastado</span>
          <strong class="stat-valor">{{ dinero(suma(resumen.totales.compras, resumen.totales.fines)) }}</strong>
          <span class="stat-nota">
            Tienda {{ dinero(resumen.totales.compras) }} · Fines {{ dinero(resumen.totales.fines) }}
          </span>
        </div>
        <div class="stat">
          <span class="stat-etiqueta">Por cobrar</span>
          <strong class="stat-valor">{{ dinero(resumen.totales.porCobrar) }}</strong>
          <span class="stat-nota">{{ resumen.totales.pagosPorCobrar }} pagos sin cobrar</span>
        </div>
      </div>

      <section class="atencion" aria-label="Pendiente de atender">
        <RouterLink
          v-for="p in pendientes"
          :key="p.etiqueta"
          :to="{ name: p.ruta, query: p.ruta === 'nomina' ? { unidad: elegida || undefined } : p.ver ? { ver: p.ver } : {} }"
          class="pendiente"
          :class="{ hay: p.total > 0 }"
        >
          <strong>{{ p.total }}</strong>
          <span>{{ p.etiqueta }}</span>
        </RouterLink>
      </section>

      <GraficaSemanas :semanas="resumen.semanas" />

      <div class="columnas">
        <section class="panel">
          <h2>Mayores ahorradores</h2>
          <p v-if="!resumen.mayores.length" class="vacio">Nadie tiene saldo todavía.</p>
          <ol v-else class="ranking">
            <li v-for="(a, i) in resumen.mayores" :key="a.id">
              <span class="puesto">{{ i + 1 }}</span>
              <span class="quien">
                {{ a.nombre }} {{ a.apellidos }}
                <small>{{ a.clase }}</small>
              </span>
              <strong>{{ dinero(a.saldo) }}</strong>
            </li>
          </ol>
        </section>

        <section class="panel">
          <h2>Alumnos con deuda</h2>
          <p v-if="!resumen.deudores.length" class="vacio">Ningún alumno debe dinero.</p>
          <ul v-else class="ranking">
            <li v-for="a in resumen.deudores" :key="a.id">
              <span class="quien">
                {{ a.nombre }} {{ a.apellidos }}
                <small>{{ a.clase }}</small>
              </span>
              <strong class="deuda">{{ dinero(a.saldo) }}</strong>
            </li>
          </ul>
        </section>
      </div>

      <div class="tabla-caja">
        <table class="tabla">
          <thead>
            <tr>
              <th>Clase</th>
              <th class="num">Alumnos</th>
              <th class="num">En cuentas</th>
              <th class="num">Bonus</th>
              <th class="num">Fines</th>
              <th class="num">Reportes por revisar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in resumen.clases" :key="c.id">
              <td>{{ c.nombre }}</td>
              <td class="num">{{ c.alumnos }}</td>
              <td class="num">{{ dinero(c.saldo) }}</td>
              <td class="num">{{ dinero(c.bonus) }}</td>
              <td class="num">{{ dinero(c.fines) }}</td>
              <td class="num">{{ c.reportesPorRevisar }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.resumen {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.stat-etiqueta {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-texto-suave);
}

.stat-valor {
  font-family: var(--fuente-titulo);
  font-size: 1.45rem;
  color: var(--color-azul-2);
}

.stat-nota {
  font-size: 0.78rem;
  color: var(--color-texto-suave);
}

.pagina .resumen .stat:first-child .stat-nota {
  color: var(--color-inverso-suave);
}

.atencion {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.pendiente {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
  text-decoration: none;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-sm);
}

.pendiente strong {
  min-width: 36px;
  padding: 4px 8px;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  text-align: center;
  background: var(--color-fondo);
  border-radius: 8px;
}

.pendiente.hay {
  color: var(--color-texto);
  border-color: var(--color-acento);
}

.pendiente.hay strong {
  color: var(--color-azul-2);
  background: var(--color-acento);
}

.pendiente:hover {
  background: var(--color-superficie-suave);
}

.columnas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.panel {
  padding: 20px;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

h2 {
  margin: 0 0 8px;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  color: var(--color-azul-2);
}

.vacio {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.ranking {
  padding: 0;
  margin: 0;
  list-style: none;
}

.ranking li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--color-borde);
}

.ranking li:first-child {
  border-top: 0;
}

.puesto {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-acento-texto);
  background: var(--color-crema);
  border-radius: 50%;
  place-items: center;
}

.quien {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.quien small {
  color: var(--color-texto-suave);
}

.ranking strong {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.deuda {
  color: #b42318;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1000px) {
  .atencion {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .atencion {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
