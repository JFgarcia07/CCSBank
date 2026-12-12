import { http } from '@/lib/http'
import type { ResumenDashboard } from '@/types/dashboard'

export const dashboardService = {
  async resumen(unidadId?: string): Promise<ResumenDashboard> {
    const { data } = await http.get<ResumenDashboard>('/dashboard', { params: { unidadId: unidadId || undefined } })
    return data
  },
}
