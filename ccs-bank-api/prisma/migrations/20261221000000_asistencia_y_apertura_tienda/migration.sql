-- Asistencia diaria de los alumnos y ventana de apertura de la tienda por clase.
CREATE TYPE "EstadoAsistencia" AS ENUM ('ASISTIO', 'AUSENCIA_JUSTIFICADA', 'AUSENCIA_INJUSTIFICADA');

CREATE TABLE "Asistencia" (
    "id" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "gradoId" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "estado" "EstadoAsistencia" NOT NULL,
    "porTarjeta" BOOLEAN NOT NULL DEFAULT false,
    "registradoPorId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asistencia_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Asistencia_alumnoId_fecha_key" ON "Asistencia"("alumnoId", "fecha");
CREATE INDEX "Asistencia_gradoId_fecha_idx" ON "Asistencia"("gradoId", "fecha");

ALTER TABLE "Asistencia" ADD CONSTRAINT "Asistencia_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Asistencia" ADD CONSTRAINT "Asistencia_gradoId_fkey" FOREIGN KEY ("gradoId") REFERENCES "Grado"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Asistencia" ADD CONSTRAINT "Asistencia_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- La seguridad vive en la API: sin políticas, la API pública de Supabase no puede leer la tabla.
ALTER TABLE "Asistencia" ENABLE ROW LEVEL SECURITY;

-- Sin fechas la tienda sigue abierta como hasta ahora.
ALTER TABLE "Grado" ADD COLUMN "tiendaAbreEn" DATE,
ADD COLUMN "tiendaCierraEn" DATE;
