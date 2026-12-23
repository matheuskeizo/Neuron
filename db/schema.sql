create table if not exists candidaturas (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  nome text not null,
  restaurante text not null,
  cidade text not null,
  email text not null,
  whatsapp text not null,
  mesas text not null,
  cameras text not null
);
alter table candidaturas
  add column if not exists origem text not null default 'site';
create unique index if not exists candidaturas_unica
  on candidaturas (email, lower(restaurante));
create index if not exists candidaturas_criado_em on candidaturas (criado_em);
