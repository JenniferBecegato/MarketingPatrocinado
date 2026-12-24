import { createClient } from '@supabase/supabase-js';

/* CONFIGURAÇÕES DO SUPABASE */

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL;

const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/* VALIDAR CONFIGURAÇÕES */

if (!supabaseUrl || !supabaseKey) {

  throw new Error(
    'Verifique as configurações do arquivo .env.local.'
  );

}

/* EXPORTAR CLIENTE SUPABASE */

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);