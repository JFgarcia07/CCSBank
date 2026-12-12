import { computed, ref } from 'vue'
import { mensajeDeError } from '@/lib/errores'
import { unidadesService } from '@/services/unidades.service'
import type { Unidad } from '@/types/unidades'

/** La unidad en curso; entre unidades, la última que terminó; si ninguna ha empezado, la primera. */
function porDefecto(lista: Unidad[]): Unidad | undefined {
  return lista.find((u) => u.estado === 'actual') ?? lista.filter((u) => u.estado === 'pasada').pop() ?? lista[0]
}

/** Unidades del colegio y la que se está viendo en la pantalla. Sin fechas configuradas, `unidadId` queda vacío. */
export function useUnidades() {
  const unidades = ref<Unidad[]>([])
  const unidadId = ref('')
  const errorUnidades = ref('')
  const unidad = computed(() => unidades.value.find((u) => u.id === unidadId.value) ?? null)

  function usarLista(lista: Unidad[]) {
    unidades.value = lista
    if (!lista.some((u) => u.id === unidadId.value)) unidadId.value = porDefecto(lista)?.id ?? ''
  }

  async function cargarUnidades() {
    errorUnidades.value = ''
    try {
      usarLista(await unidadesService.listar())
    } catch (e) {
      errorUnidades.value = mensajeDeError(e, 'No se pudieron cargar las unidades.')
    }
  }

  return { unidades, unidadId, unidad, errorUnidades, cargarUnidades, usarLista }
}
