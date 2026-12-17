# Copiloto de Viagem IA

Guia de viagem pessoal com IA para iOS e Android. Especificação em [`docs/SPEC.md`](docs/SPEC.md);
protótipo de referência em `docs/prototipo/copiloto-viagem.html`.

## Requisitos

- Node 20+ e pnpm 10 (`corepack enable`)
- Docker (para o Supabase local) e a [Supabase CLI](https://supabase.com/docs/guides/cli)
- Conta Expo e EAS CLI (`npm i -g eas-cli`)

## Primeiros passos

```bash
pnpm i
cp apps/mobile/.env.example apps/mobile/.env   # preencha só chaves públicas
supabase start && supabase db reset            # cria as tabelas com RLS
cd apps/mobile
eas build --profile development --platform android   # ou ios
pnpm start                                     # abra o development build no celular
```

## Comandos

| Comando          | O que faz                        |
| ---------------- | -------------------------------- |
| `pnpm lint`      | ESLint + verificação do Prettier |
| `pnpm typecheck` | TypeScript estrito               |
| `pnpm test`      | Jest (lógica pura e componentes) |
| `pnpm format`    | Formata o código                 |

## Edge Functions (Fase 1)

```bash
supabase secrets set GOOGLE_PLACES_API_KEY=...   # opcional: sem ela, usa OpenStreetMap
supabase db push                                 # aplica as migrations no projeto
supabase functions deploy places
supabase functions deploy photos
```

- `places`: lugares próximos (Google Places API New; fallback Overpass), com cache por região na
  tabela `places`. `PLACES_CACHE_HOURS` (padrão 24) controla a validade do cache.
- `photos`: redireciona para a foto do lugar sem expor a chave.

Para testar localmente: `supabase functions serve --env-file supabase/.env.local`.

## Chaves

No app entram apenas `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` e
`EXPO_PUBLIC_MAPBOX_TOKEN`. As chaves secretas (`GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY`) ficam
somente nos secrets das Edge Functions do Supabase.

## Narração e modo direção (Fase 2)

- Narração por lado (SPEC §4) em `apps/mobile/src/features/narration/`; o motor roda a cada
  atualização de GPS, fora do React, para funcionar também com a tela apagada.
- Modo direção (botão 🚗): mapa em tela cheia, botões grandes, tela sempre acesa, microfone e
  GPS em segundo plano (se o usuário consentiu).
- Simulador de rota em **Ajustes → Abrir o simulador (LAX → hotel)**.
- Passo a passo para testar no celular: [`docs/GUIA-DE-TESTE.md`](docs/GUIA-DE-TESTE.md).
- A configuração do app agora fica em `apps/mobile/app.json` (antes `app.config.ts`).
