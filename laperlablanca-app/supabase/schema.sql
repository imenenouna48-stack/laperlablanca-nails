-- La Perla Blanca Nails — schema de base de données Supabase
-- A coller dans Supabase > SQL Editor > New query > Run

create extension if not exists "uuid-ossp";

-- ---------- Clientes ----------
create table clients (
  id uuid primary key default uuid_generate_v4(),
  phone text unique not null,
  full_name text,
  address text,
  wilaya text,
  commune text,
  completed_orders int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Mesures d'ongles (réutilisables d'une commande à l'autre) ----------
create table measurements (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id) on delete cascade,
  photo_url text not null,
  label text, -- ex: '4 doigts', 'pouce'
  created_at timestamptz not null default now()
);

-- ---------- Commandes ----------
create sequence order_number_seq start 1;

create table orders (
  id uuid primary key default uuid_generate_v4(),
  order_number text unique not null default ('PN-' || lpad(nextval('order_number_seq')::text, 4, '0')),
  client_id uuid references clients(id) on delete cascade,
  status text not null default 'En attente' check (status in ('En attente','En fabrication','Expédiée','Livrée','Terminée')),
  style text not null,
  size text not null,
  quantity int not null default 1,
  unit_price int not null,
  subtotal int not null,
  discount_pct int not null default 0,
  total int not null,
  loyalty_order_position int not null, -- 1,2,3,4 dans le cycle
  delivery_method text,
  desired_date date,
  notes text,
  promo_code text,
  created_at timestamptz not null default now()
);

-- Photos liées à une commande (mesures utilisées + inspiration envoyée)
create table order_photos (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references orders(id) on delete cascade,
  photo_url text not null,
  kind text not null check (kind in ('mesure','inspiration')),
  created_at timestamptz not null default now()
);

-- Suivi de commande (historique des statuts, pour l'affichage cliente)
create table order_status_history (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references orders(id) on delete cascade,
  status text not null,
  changed_at timestamptz not null default now()
);

-- ---------- Avis clients ----------
create table reviews (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  comment text,
  photo_url text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Codes promotionnels ----------
create table promo_codes (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  discount_pct int not null,
  active boolean not null default true,
  expires_at date,
  created_at timestamptz not null default now()
);

-- ---------- Sécurité (RLS) ----------
-- Le site public utilise la clé "anon" : elle peut uniquement insérer une commande
-- et lire/écrire ses propres données de mesures. L'admin utilise la clé "service role"
-- (jamais exposée au navigateur) qui contourne RLS et voit tout.

alter table clients enable row level security;
alter table measurements enable row level security;
alter table orders enable row level security;
alter table order_photos enable row level security;
alter table order_status_history enable row level security;
alter table reviews enable row level security;
alter table promo_codes enable row level security;

create policy "public can insert their own client record" on clients for insert with check (true);
create policy "public can insert an order" on orders for insert with check (true);
create policy "public can insert order photos" on order_photos for insert with check (true);
create policy "public can insert measurements" on measurements for insert with check (true);
create policy "public can insert a review" on reviews for insert with check (true);
create policy "public can read active promo codes" on promo_codes for select using (active = true);

-- Toutes les autres opérations (lecture des commandes, modification de statut,
-- consultation des fiches clientes) passent exclusivement par l'API admin,
-- authentifiée avec la clé service_role — jamais exposée côté navigateur.
