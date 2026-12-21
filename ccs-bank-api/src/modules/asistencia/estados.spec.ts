import { describe, expect, it } from 'vitest';
import { resumirAsistencia } from './estados.js';

describe('resumen de asistencia', () => {
  it('cuenta cada estado y los alumnos sin marcar', () => {
    expect(resumirAsistencia(['ASISTIO', 'ASISTIO', 'AUSENCIA_JUSTIFICADA', 'AUSENCIA_INJUSTIFICADA', null])).toEqual({
      asistio: 2,
      justificadas: 1,
      injustificadas: 1,
      sinMarcar: 1,
    });
  });
});
