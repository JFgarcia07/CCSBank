-- Unidades (quarters) del año escolar y cierre de unidad.
CREATE TABLE "Unidad" (
    "id" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "inicio" DATE NOT NULL,
    "fin" DATE NOT NULL,
    "cerradaEn" TIMESTAMP(3),
    "cerradaPorId" TEXT,

    CONSTRAINT "Unidad_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Unidad_anio_numero_key" ON "Unidad"("anio", "numero");

-- La seguridad vive en la API: sin políticas, la API pública de Supabase no puede leer la tabla.
ALTER TABLE "Unidad" ENABLE ROW LEVEL SECURITY;

ALTER TYPE "TipoMovimiento" ADD VALUE 'CIERRE';
ALTER TYPE "EstadoCobro" ADD VALUE 'ANULADO';
