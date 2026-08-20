-- Rode este script no Supabase: Project > SQL Editor > New query

create extension if not exists "pgcrypto";

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null default 'Novo projeto',
  artwork_path text,          -- caminho do arquivo dentro do bucket "artworks"
  mug_model text not null default 'classic-325',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Mantém updated_at sempre atualizado
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_set_updated_at on projects;
create trigger projects_set_updated_at
  before update on projects
  for each row execute procedure set_updated_at();

-- Row Level Security: cada usuário só acessa os próprios projetos
alter table projects enable row level security;

drop policy if exists "select_own_projects" on projects;
create policy "select_own_projects"
  on projects for select
  using (auth.uid() = user_id);

drop policy if exists "insert_own_projects" on projects;
create policy "insert_own_projects"
  on projects for insert
  with check (auth.uid() = user_id);

drop policy if exists "update_own_projects" on projects;
create policy "update_own_projects"
  on projects for update
  using (auth.uid() = user_id);

drop policy if exists "delete_own_projects" on projects;
create policy "delete_own_projects"
  on projects for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------
-- Storage: crie um bucket chamado "artworks" pelo painel do Supabase
-- (Storage > New bucket > nome: artworks > Public: OFF)
-- e então rode as policies abaixo para manter o acesso privado por usuário.
-- ---------------------------------------------------------------

drop policy if exists "artworks_select_own" on storage.objects;
create policy "artworks_select_own"
  on storage.objects for select
  using (bucket_id = 'artworks' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "artworks_insert_own" on storage.objects;
create policy "artworks_insert_own"
  on storage.objects for insert
  with check (bucket_id = 'artworks' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "artworks_delete_own" on storage.objects;
create policy "artworks_delete_own"
  on storage.objects for delete
  using (bucket_id = 'artworks' and auth.uid()::text = (storage.foldername(name))[1]);

-- Convenção de caminho no upload: `${user_id}/${project_id}/arte.png`
-- Assim as policies acima (baseadas na primeira "pasta" do caminho) isolam cada usuário.
