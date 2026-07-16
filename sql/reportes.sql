-- ============================================================
--  Batsi — Reportes de Vendedores
--  Reemplazo de los dos Excel: Visitas médicas y Ventas.
--  Correr en el SQL Editor de Supabase.
--
--  Diseño clave:
--   * Hospital y Medico son TEXTO LIBRE (igual que el Excel),
--     el vendedor los escribe; no dependen de catálogos.
--   * ClientId (uuid) lo genera el dispositivo ANTES de subir.
--     Es UNIQUE -> la sincronización usa upsert idempotente:
--     si el mismo registro se reintenta, no se duplica.
--   * Vendedor_Id = quién registró (FK a Usuarios).
-- ============================================================

-- ---------- 1) Visitas a hospitales / médicos ----------
CREATE TABLE IF NOT EXISTS public."ReportesVisitas" (
  "Id"              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "ClientId"        uuid NOT NULL UNIQUE,
  "Fecha"           date,
  "Medico"          text,
  "Hospital"        text,
  "NumConsultorio"  text,
  "Celular"         text,
  "Correo"          text,
  "HorarioAtencion" text,
  "Observaciones"   text,
  "Vendedor_Id"     bigint REFERENCES public."Usuarios"("Id"),
  "Creado"          timestamptz NOT NULL DEFAULT now()
);

-- ---------- 2) Reporte de ventas ----------
CREATE TABLE IF NOT EXISTS public."ReportesVentas" (
  "Id"                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "ClientId"          uuid NOT NULL UNIQUE,
  "Fecha"             date,
  "Hospital"          text,
  "Medico"            text,
  "CX"                text,      -- cirugía / tipo de CX
  "Paciente"          text,
  "Registro"          text,
  "Remision"          text,
  "Producto"          text,
  "Piezas"            integer,
  "Etiqueta"          text,
  "Vendedor"          text,      -- nombre tal cual en el Excel
  "Tecnico"           text,
  "Precio"            numeric,   -- monto
  "PorcentajePrecio"  smallint,  -- 50 o 100
  "Vendedor_Id"       bigint REFERENCES public."Usuarios"("Id"),
  "Creado"            timestamptz NOT NULL DEFAULT now()
);

-- Índices para filtrar rápido por vendedor y ordenar por fecha
CREATE INDEX IF NOT EXISTS idx_visitas_vendedor ON public."ReportesVisitas" ("Vendedor_Id");
CREATE INDEX IF NOT EXISTS idx_ventas_vendedor  ON public."ReportesVentas"  ("Vendedor_Id");
