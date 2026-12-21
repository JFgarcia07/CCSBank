// La tienda de cada clase puede tener una ventana de apertura. Las fechas son días de Guatemala (AAAA-MM-DD).
// Sin ninguna fecha la tienda está siempre abierta, como antes de existir esta opción.

export type EstadoTienda = 'abierta' | 'programada' | 'cerrada';

export function estadoTienda(abre: string | null, cierra: string | null, hoy: string): EstadoTienda {
  if (abre && hoy < abre) return 'programada';
  if (cierra && hoy > cierra) return 'cerrada';
  return 'abierta';
}

const formato = new Intl.DateTimeFormat('es-GT', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const larga = (texto: string) => formato.format(new Date(`${texto}T00:00:00Z`));

/** Por qué no se puede comprar ahora; null si la tienda está abierta. */
export function motivoCerrada(estado: EstadoTienda, abre: string | null): string | null {
  if (estado === 'programada' && abre) return `La tienda todavía no abre: abre el ${larga(abre)}.`;
  if (estado === 'cerrada') return 'La tienda ya cerró. Tu maestro avisará cuándo vuelva a abrir.';
  return null;
}
