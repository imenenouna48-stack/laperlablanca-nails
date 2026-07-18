import { createClient } from '@supabase/supabase-js';

// Utilisé dans le navigateur (site public) : peut seulement insérer, jamais lire les données des autres clientes
export const supabasePublic = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Utilisé UNIQUEMENT côté serveur (app/api, app/admin) : accès complet, contourne les règles de sécurité
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
