import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mensajeDeError } from '@/lib/errores'
import { unidadesService } from '@/services/unidades.service'
import type { Unidad } from '@/types/unidades'

/**
 * Unidades del colegio y la unidad en la que se entró. Va en la dirección (?unidad=), así el botón "atrás"
 * y el menú regresan a la portada de unidades.
 */
export function useUnidades() {
  const route = useRoute()
  const router = useRouter()
  const unidades = ref<Unidad[]>([])
  const unidadesListas = ref(false)
  const errorUnidades = ref('')

  const unidadId = computed({
    get: () => unidades.value.find((u) => u.id === route.query.unidad)?.id ?? '',
    set: (id: string) => {
      router.push({ query: { ...route.query, unidad: id || undefined } })
    },
  })
  const unidad = computed(() => unidades.value.find((u) => u.id === unidadId.value) ?? null)
  /** Hay unidades y todavía no se ha entrado en ninguna. Sin fechas configuradas se muestra todo junto. */
  const enPortada = computed(() => unidades.value.length > 0 && !unidad.value)

  function usarLista(lista: Unidad[]) {
    unidades.value = lista
  }

  async function cargarUnidades() {
    errorUnidades.value = ''
    try {
      usarLista(await unidadesService.listar())
    } catch (e) {
      errorUnidades.value = mensajeDeError(e, 'No se pudieron cargar las unidades.')
    } finally {
      unidadesListas.value = true
    }
  }

  return { unidades, unidadesListas, unidadId, unidad, enPortada, errorUnidades, cargarUnidades, usarLista }
}
