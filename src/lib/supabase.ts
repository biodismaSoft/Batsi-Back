import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;

// Diagnóstico claro: dice exactamente cuál variable falta (útil en Railway).
const faltantes: string[] = [];
if (!url) faltantes.push("SUPABASE_URL");
if (!key) faltantes.push("SUPABASE_SERVICE_KEY");

if (faltantes.length > 0) {
    throw new Error(
        `Faltan variables de entorno: ${faltantes.join(", ")}. ` +
        `Configúralas en Railway (pestaña Variables).`
    );
}

export const supabase = createClient(url!, key!);
