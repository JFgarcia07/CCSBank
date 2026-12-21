import { describe, expect, it } from 'vitest';
import { estadoTienda, motivoCerrada } from './apertura.js';

describe('apertura de la tienda', () => {
  it('sin fechas está siempre abierta', () => {
    expect(estadoTienda(null, null, '2027-03-01')).toBe('abierta');
  });

  it('antes de abrir está programada; después de cerrar, cerrada; los días límite cuentan', () => {
    expect(estadoTienda('2027-03-10', '2027-03-12', '2027-03-09')).toBe('programada');
    expect(estadoTienda('2027-03-10', '2027-03-12', '2027-03-10')).toBe('abierta');
    expect(estadoTienda('2027-03-10', '2027-03-12', '2027-03-12')).toBe('abierta');
    expect(estadoTienda('2027-03-10', '2027-03-12', '2027-03-13')).toBe('cerrada');
  });

  it('con una sola fecha', () => {
    expect(estadoTienda('2027-03-10', null, '2027-12-31')).toBe('abierta');
    expect(estadoTienda(null, '2027-03-12', '2027-03-13')).toBe('cerrada');
  });

  it('explica el motivo', () => {
    expect(motivoCerrada('abierta', null)).toBeNull();
    expect(motivoCerrada('programada', '2027-03-10')).toContain('10 de marzo');
    expect(motivoCerrada('cerrada', null)).toContain('cerró');
  });
});
