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

-- Área do restaurante: uma conta por restaurante.
create table if not exists restaurantes (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  email text not null unique,
  senha text not null,
  nome text not null,
  responsavel text not null,
  telefone text not null default '',
  cnpj text not null default '',
  endereco text not null default '',
  cidade text not null default '',
  horario text not null default '',
  cameras text not null default ''
);
create table if not exists mesas (
  restaurante_id bigint not null references restaurantes on delete cascade,
  numero int not null,
  setor text not null,
  lugares int not null,
  primary key (restaurante_id, numero)
);
-- Guarda só o resumo do código de sessão: ler o banco não permite entrar em contas.
create table if not exists sessoes (
  codigo text primary key,
  restaurante_id bigint not null references restaurantes on delete cascade,
  expira_em timestamptz not null
);
create table if not exists tentativas_login (
  email text not null,
  criado_em timestamptz not null default now()
);
create index if not exists tentativas_login_email on tentativas_login (email, criado_em);

-- Salão: a situação de cada mesa e o histórico das etapas concluídas.
alter table restaurantes add column if not exists limite int not null default 10;
alter table mesas add column if not exists estado text not null default 'livre';
alter table mesas add column if not exists desde timestamptz not null default now();
create table if not exists periodos (
  id bigint generated always as identity primary key,
  restaurante_id bigint not null references restaurantes on delete cascade,
  numero int not null,
  estado text not null,
  inicio timestamptz not null,
  fim timestamptz not null
);
create index if not exists periodos_restaurante on periodos (restaurante_id, fim);
create table if not exists recuperacoes (
  codigo text primary key,
  restaurante_id bigint not null references restaurantes on delete cascade,
  criado_em timestamptz not null default now()
);

-- Planta: a casa de cada mesa na grade do setor. Vazio: o site escolhe uma livre.
alter table mesas add column if not exists coluna int;
alter table mesas add column if not exists linha int;
create table if not exists salas (
  restaurante_id bigint not null references restaurantes on delete cascade,
  setor text not null,
  parte int not null,
  colunas int not null,
  linhas int not null,
  porta_lado text not null,
  porta_pos int not null,
  primary key (restaurante_id, setor, parte)
);

-- Quem marcou o fim da etapa: a equipe ou a câmera.
alter table periodos add column if not exists fonte text not null default 'equipe';
