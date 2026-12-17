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

## Chaves

No app entram apenas `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` e
`EXPO_PUBLIC_MAPBOX_TOKEN`. As chaves secretas (`GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY`) ficam
somente nos secrets das Edge Functions do Supabase.
