# Copiloto de Viagem IA — instruções para o Claude Code

## O que é

Um app mobile (iOS/Android) que funciona como guia de viagem pessoal com IA: usa o GPS para mapear restaurantes, atrações, museus, hotéis e compras; narra por voz o que aparece à direita e à esquerda enquanto o usuário dirige; sugere onde comer conforme o horário (café da manhã, almoço, café da tarde, jantar); leva o usuário até o lugar escolhido com navegação curva a curva; e **aprende continuamente** os gostos, horários e a rotina do usuário para sugerir cada vez melhor.

- Especificação completa: `docs/SPEC.md` (leia antes de qualquer tarefa).
- Protótipo funcional de referência (HTML único, já validado): `docs/prototipo/copiloto-viagem.html`. Ele contém a lógica de narração por lado, horários de refeição, pontuação, aprendizado, perguntas e navegação. **Porte a lógica, não o HTML.**

## Stack (não troque sem perguntar)

- **App**: Expo (SDK estável mais recente) + React Native + TypeScript estrito, Expo Router, development build (não Expo Go, por causa dos módulos nativos).
- **Mapa e navegação**: Mapbox (`@rnmapbox/maps`) + Mapbox Navigation SDK via módulo nativo/config plugin. Deep links para Google Maps, Waze e Apple Maps como alternativa.
- **Backend**: Supabase (Postgres + PostGIS, Auth, Row Level Security, Edge Functions em Deno/TypeScript).
- **Dados de lugares e fotos**: Google Places API (New), **sempre via Edge Function** (a chave nunca vai para o app). OpenStreetMap/Overpass como fallback grátis. Wikipedia/Wikidata para história e fotos livres.
- **IA**: API da Anthropic (Claude) chamada **só pela Edge Function `ai`**, com ferramentas (tools). O modelo vem da variável `CLAUDE_MODEL`.
- **Voz**: `expo-speech` (TTS pt-BR) e reconhecimento de fala nativo (`expo-speech-recognition` ou equivalente).
- **Localização em 2º plano**: `expo-location` + `expo-task-manager`.
- **Estado**: Zustand + TanStack Query. **Armazenamento local**: MMKV.
- **Testes**: Jest + React Native Testing Library; Deno test nas Edge Functions. Lógica pura (pontuação, lado direita/esquerda, aprendizado) com testes unitários obrigatórios.

## Estrutura do repositório

```
apps/mobile/            app Expo
  app/                  telas (Expo Router)
  src/features/         narration/, meals/, ranking/, learning/, navigation/, guide-ai/, places/, profile/
  src/lib/              geo.ts, speech.ts, storage.ts, supabase.ts
supabase/
  migrations/           SQL (PostGIS, RLS)
  functions/            places/, ai/, events/, photos/
docs/                   SPEC.md, prototipo/
```

## Regras

- Interface e falas em **português do Brasil**. Código e nomes em inglês.
- **Nenhuma chave secreta no app** (Google Places, Anthropic). No app só entram as chaves públicas (Supabase anon, token público do Mapbox).
- **Sempre com autorização do usuário**: o app sugere; nunca muda a rota, reserva ou navega sem um toque/voz de confirmação.
- **Segurança ao dirigir**: acima de 10 km/h, só voz e botões grandes; sem texto longo e sem perguntas de perfil.
- **Privacidade (LGPD)**: consentimento separado para "aprender com meu uso" e "aprender minha rotina pela localização"; tela "Você" mostra tudo o que foi aprendido e permite apagar.
- Trabalhe **por fases** (ver SPEC §10). Ao terminar cada fase: rode lint + testes, faça commit, e **pare para eu testar** com um resumo do que mudou e como testar no celular.
- Antes de instalar uma lib nativa nova ou mudar a stack, pergunte.

## Comandos

- `pnpm i` · `pnpm --filter mobile start` · `pnpm --filter mobile test` · `pnpm lint`
- `npx expo prebuild` · `eas build --profile development`
- `supabase start` · `supabase db reset` · `supabase functions serve`

## Variáveis de ambiente

App (`apps/mobile/.env`): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_MAPBOX_TOKEN`
Build: `MAPBOX_DOWNLOAD_TOKEN`
Edge Functions (secrets do Supabase): `GOOGLE_PLACES_API_KEY`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`
