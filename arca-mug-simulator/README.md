# Arca Mug Simulator

Simulador privado de canecas em 3D — upload de arte, rotação livre, exportação de imagem e vídeo 360°, com login e projetos salvos só para você.

Stack: **Next.js + TypeScript**, **Three.js** (motor 3D), **Supabase** (login, banco e armazenamento das artes), hospedado na **Vercel**.

---

## 1. Rodar localmente

```bash
npm install
cp .env.local.example .env.local   # preencha depois do passo 2
npm run dev
```

Abre em `http://localhost:3000`.

---

## 2. Criar o projeto no Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e clique em **New project**.
2. Vá em **SQL Editor** → **New query**, cole o conteúdo de `supabase/schema.sql` e rode. Isso cria:
   - a tabela `projects` (um projeto por caneca);
   - as políticas de **Row Level Security**, que garantem que cada pessoa só vê e edita os próprios projetos.
3. Vá em **Storage** → **New bucket**, crie um bucket chamado `artworks`, com **Public bucket = OFF** (privado).
4. Volte ao **SQL Editor** e rode a segunda parte do `schema.sql` (as policies de `storage.objects`), se ainda não tiver rodado tudo junto.
5. Vá em **Project Settings → API** e copie:
   - `Project URL` → cole em `NEXT_PUBLIC_SUPABASE_URL` no `.env.local`
   - `anon public key` → cole em `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. Em **Authentication → Providers**, o login por **e-mail (magic link)** já vem habilitado por padrão — é o que este app usa. Não precisa senha.

---

## 3. Subir para o GitHub

```bash
git init
git add .
git commit -m "Arca Mug Simulator - V1"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/arca-mug-simulator.git
git push -u origin main
```

(Crie o repositório vazio no GitHub antes, sem README, para não dar conflito.)

---

## 4. Publicar na Vercel

1. Entre em [vercel.com](https://vercel.com) com sua conta GitHub.
2. **Add New → Project**, escolha o repositório `arca-mug-simulator`.
3. Em **Environment Variables**, adicione as mesmas duas variáveis do `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Clique em **Deploy**.

Pronto — o app fica em algo como `arca-mug-simulator.vercel.app`, só acessível por quem você convidar/logar por e-mail, com cada projeto isolado por usuário no banco.

---

## Como o app funciona

- **/login** — entrada por link mágico enviado ao e-mail (sem senha).
- **/** — painel com seus projetos (canecas) e botão para criar um novo.
- **/project/[id]** — editor: envia a arte, gira a caneca (arraste o mouse), ajusta zoom (roda do mouse), pula para ângulos fixos, exporta PNG, gera vídeo 360° (`.webm`) e salva o projeto (arte + nome) no Supabase.

Tudo o que é 3D (renderização, rotação, exportação de imagem/vídeo) acontece **no navegador** — não depende de servidor. O Supabase só guarda a arte enviada e os metadados do projeto, de forma privada por usuário.

---

## Próximos passos sugeridos (V2)

- Múltiplos modelos de caneca (325ml, 360ml, mágica, preta) com dimensões e área de sublimação próprias.
- Ajuste de posição/escala da arte dentro da área imprimível.
- Presets de iluminação e fundo de cena.
- Miniatura (thumbnail) do projeto no painel.
