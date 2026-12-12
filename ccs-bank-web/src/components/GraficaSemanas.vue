<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SemanaResumen } from '@/types/dashboard'

const props = defineProps<{ semanas: SemanaResumen[] }>()

const verTabla = ref(false)
const activa = ref<number | null>(null)

const dinero = (v: number | string) =>
  `CCS$ ${Number(v).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const corta = new Intl.DateTimeFormat('es-GT', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fecha = (iso: string) => corta.format(new Date(`${iso}T00:00:00Z`)).replace('.', '')

/** Tope del eje: el siguiente número "redondo" por encima del mayor valor. */
const tope = computed(() => {
  const max = Math.max(0, ...props.semanas.flatMap((s) => [Number(s.ingresos), Number(s.gastos)]))
  if (!max) return 100
  const paso = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 4, 5, 10].map((n) => n * paso).find((n) => n >= max) ?? max
})
const marcas = computed(() => [1, 0.5, 0].map((f) => tope.value * f))
const alto = (v: string) => `${(Number(v) / tope.value) * 100}%`
const hayDatos = computed(() => props.semanas.some((s) => Number(s.ingresos) || Number(s.gastos)))
/** Con muchas semanas solo se rotulan algunas para que no se encimen. */
const cada = computed(() => Math.ceil(props.semanas.length / 7))
</script>

<template>
  <section class="panel">
    <header class="encabezado">
      <div>
        <h2>Movimiento por semana</h2>
        <p>Dinero que entra y sale de las cuentas de los alumnos.</p>
      </div>
      <button v-if="hayDatos" type="button" class="btn secundario chico" :aria-pressed="verTabla" @click="verTabla = !verTabla">
        {{ verTabla ? 'Ver gráfica' : 'Ver tabla' }}
      </button>
    </header>

    <p v-if="!hayDatos" class="vacio">Todavía no hay movimientos en estas semanas.</p>

    <div v-else-if="verTabla" class="tabla-caja">
      <table class="tabla">
        <thead>
          <tr>
            <th>Semana del</th>
            <th class="num">Ingresos</th>
            <th class="num">Gastos</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in semanas" :key="s.semana">
            <td>{{ fecha(s.semana) }}</td>
            <td class="num">{{ dinero(s.ingresos) }}</td>
            <td class="num">{{ dinero(s.gastos) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <template v-else>
      <ul class="leyenda">
        <li><span class="muestra ingresos" />Ingresos</li>
        <li><span class="muestra gastos" />Gastos (fines y tienda)</li>
      </ul>
      <div class="grafica">
        <div class="eje" aria-hidden="true">
          <span v-for="m in marcas" :key="m">{{ m.toLocaleString('es-GT') }}</span>
        </div>
        <div class="lienzo" @mouseleave="activa = null">
          <span v-for="(m, i) in marcas" :key="m" class="guia" :style="{ top: `${i * 50}%` }" />
          <div
            v-for="(s, i) in semanas"
            :key="s.semana"
            class="semana"
            :class="{ activa: activa === i }"
            tabindex="0"
            :aria-label="`Semana del ${fecha(s.semana)}: ingresos ${dinero(s.ingresos)}, gastos ${dinero(s.gastos)}`"
            @mouseenter="activa = i"
            @focus="activa = i"
            @blur="activa = null"
          >
            <span class="barra ingresos" :style="{ height: alto(s.ingresos) }" />
            <span class="barra gastos" :style="{ height: alto(s.gastos) }" />
            <span v-if="i % cada === 0" class="rotulo" aria-hidden="true">{{ fecha(s.semana) }}</span>
            <div
              v-if="activa === i"
              class="globo"
              :class="{ izquierda: i < semanas.length / 4, derecha: i >= (semanas.length * 3) / 4 }"
              aria-hidden="true"
            >
              <strong>Semana del {{ fecha(s.semana) }}</strong>
              <span><span class="muestra ingresos" />Ingresos <b>{{ dinero(s.ingresos) }}</b></span>
              <span><span class="muestra gastos" />Gastos <b>{{ dinero(s.gastos) }}</b></span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.panel {
  padding: 20px;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
}

.encabezado {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: 1.05rem;
  color: var(--color-azul-2);
}

.encabezado p,
.vacio {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: var(--color-texto-suave);
}

.vacio {
  padding: 40px 0;
  text-align: center;
}

.tabla-caja {
  margin-top: 14px;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.leyenda {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 0;
  margin: 14px 0;
  font-size: 0.8rem;
  color: var(--color-texto-suave);
  list-style: none;
}

.muestra {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border-radius: 3px;
}

.muestra.ingresos,
.barra.ingresos {
  background: var(--color-serie-1);
}

.muestra.gastos,
.barra.gastos {
  background: var(--color-serie-2);
}

.grafica {
  display: flex;
  gap: 8px;
  padding-top: 8px;
}

.eje {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 214px;
  margin-top: -7px;
  font-size: 0.7rem;
  line-height: 14px;
  text-align: right;
  color: var(--color-texto-suave);
  font-variant-numeric: tabular-nums;
}

.lienzo {
  position: relative;
  display: flex;
  flex: 1;
  height: 200px;
  margin-bottom: 28px;
}

.guia {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--color-borde);
}

.semana {
  position: relative;
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  min-width: 0;
}

.semana.activa {
  background: rgba(201, 168, 119, 0.14);
}

.semana:focus-visible {
  outline: 2px solid var(--color-azul-1);
  outline-offset: -2px;
}

.barra {
  position: relative;
  width: min(14px, 36%);
  border-radius: 4px 4px 0 0;
}

.rotulo {
  position: absolute;
  top: calc(100% + 8px);
  font-size: 0.7rem;
  white-space: nowrap;
  color: var(--color-texto-suave);
}

.globo {
  position: absolute;
  bottom: calc(100% - 40px);
  left: 50%;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  font-size: 0.78rem;
  white-space: nowrap;
  color: var(--color-texto);
  background: var(--color-superficie);
  border: 1px solid var(--color-borde-fuerte);
  border-radius: var(--radio-sm);
  box-shadow: var(--sombra-md);
  transform: translateX(-50%);
  pointer-events: none;
}

.globo.izquierda {
  left: 0;
  transform: none;
}

.globo.derecha {
  right: 0;
  left: auto;
  transform: none;
}
</style>
