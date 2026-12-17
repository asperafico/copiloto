# SPEC — Copiloto de Viagem IA (MVP de produção)

Referência viva: `docs/prototipo/copiloto-viagem.html`. Quando houver dúvida sobre um comportamento, siga o protótipo.

---

## 1. Telas

1. **Onboarding** (≤30 s): idade (crianças pequenas / 18–30 / 30–59 / 60+), com quem viaja (sozinho, casal, família, amigos, negócios), interesses, orçamento para comer ($–$$$$), restrição alimentar (nenhuma, vegetariano, vegano, sem glúten, halal). Consentimentos: localização, localização em 2º plano, aprender com meu uso, aprender minha rotina, narração por voz.
2. **Mapa (principal)**: mapa seguindo o carro (com o carro no terço de cima da tela), pinos por categoria, chips (velocidade, rua, narração on/off), botão centralizar, botão 🚗 modo direção, microfone grande no modo direção, **cartão de sugestão** na parte de baixo e **banner de navegação** no topo quando houver rota.
3. **Agora**: contexto ("Tarde · hora do almoço"), estudo da cidade, 3 opções para a refeição do horário, atrações e museus, hotéis, narrações recentes.
4. **Explorar**: filtros (Tudo, Comer, Atrações, Museus, Natureza, Hotéis, Compras) e lista ordenada pela pontuação.
5. **Roteiro**: lugares aprovados pelo usuário e o botão "✨ Montar roteiro do dia".
6. **Guia IA**: chat com perguntas rápidas, microfone, 👍/👎 em cada resposta.
7. **Você**: o que foi aprendido (culinárias, tipos de lugar, horários, hospedagem, estilo, rotina, avaliações, notas), interruptores de consentimento, perguntas rápidas, "Esquecer tudo", exportar dados.
8. **Ajustes**: perfil, avisos por categoria, raio (curto ×0,6 / médio ×1 / longo ×1,6), voz, "pedir confirmação antes de navegar" (sempre ligado no MVP).

## 2. Categorias

`food` (restaurante), `cafe` (café/padaria/sorveteria), `bar`, `museum`, `attraction`, `historic`, `viewpoint`, `park`, `hotel`, `shopping`.
Grupos para filtros e avisos: comer = food+cafe+bar; atrações = attraction+historic; museus; natureza = park+viewpoint; hotéis; compras.

## 3. Refeições por horário (hora local do aparelho)

| Período       | Janela padrão |
| ------------- | ------------- |
| Café da manhã | 06:00–10:59   |
| Almoço        | 11:00–14:59   |
| Café da tarde | 15:00–17:59   |
| Jantar        | 18:00–22:59   |
| Madrugada     | 23:00–05:59   |

- Cada lugar de comida tem `meals[]` (no Google Places: `servesBreakfast/Brunch/Lunch/Dinner`, `regularOpeningHours`, tipos; no OSM: cafe → café da manhã/tarde, restaurant → almoço/jantar, fast_food → todos, bar → jantar/madrugada, `opening_hours=24/7` → madrugada).
- **Só sugerir lugar aberto agora** quando houver horário de funcionamento.
- Quando o período muda, aparece um **cartão de refeição** com as 3 melhores opções (à frente na rota, se estiver dirigindo).
- **Horário aprendido**: se o usuário já tem mediana de horário para aquela refeição (≥2 registros), o cartão aparece **35 min antes da mediana**, e não no início da janela. Se ele respondeu que toma café no hotel ou pula o café da manhã, não sugerir café da manhã.

## 4. Narração "olhe para a sua direita"

- Posição relativa do lugar em relação ao carro (rumo `h` em graus):
  `dx = Δlon·cos(lat)·111320`, `dy = Δlat·110540`
  `frente = dx·sin(h) + dy·cos(h)`, `lateral = dx·cos(h) − dy·sin(h)` (positivo = direita).
- Lado: `lateral > 30 m` → direita; `< −30 m` → esquerda; senão à frente; `frente < −40` e `|lateral| < |frente|` → atrás.
- **Disparo em movimento** (>2 m/s): `−90 < frente < 110` e `|lateral| < raio(categoria)`. **Parado ou a pé**: distância < 0,5·raio.
- Raio base (m): attraction 450, museum 450, historic 300, viewpoint 900, park 650, shopping 350, hotel 220, food 240, cafe 240, bar 150 (× fator de raio).
- Comida só é narrada se servir a refeição do horário (ou se for ícone, ex.: tem página na Wikipedia).
- Escolhe o melhor candidato pela pontuação (mínimo −2); cada lugar é narrado **uma vez por viagem**; intervalo mínimo de 12 s entre avisos; **não narrar se houver manobra de navegação a menos de 200 m**.
- Texto: "Olhe para a sua {direita|esquerda}: você está passando pelo {nome}. {descrição curta}. {Boa opção para o almoço.} Quer incluir no roteiro? / Quer parar?"
- Cartão: foto, selo do lado (➡ direita / ⬅ esquerda / ⬆ frente), nome, categoria, preço, distância e os botões **✓ Quero ir · + Roteiro · ✨ Mais · Agora não**.

## 5. Pontuação de cada lugar

```
score = Σ interesses que batem (+2 cada; tags +1)
      + ícone (+2)
      + família: lugar infantil +2, bar −4 | 60+: museu/mirante +1, bar −2 | jovem: bar/mirante +1
      − 2 × (preço − orçamento) se o preço passar do orçamento
      + restrição alimentar atendida +3 (senão −0,5 em comida)
      + comida que serve a refeição do horário +3 (senão −3)
      + boostAprendido(lugar)                      // §6
      − distância_efetiva / 700
```

`distância_efetiva` = distância até o ponto mais próximo da rota **à frente** + 0,25 × quanto falta para chegar lá (quando há rota); senão, distância em linha reta.

## 6. Aprendizado contínuo

### 6.1 Eventos (tabela `events`, também em fila offline no app)

| tipo                                       | peso                                                        |
| ------------------------------------------ | ----------------------------------------------------------- |
| like 👍                                    | +4                                                          |
| dislike 👎                                 | −4                                                          |
| visit (ficou ≥15 min a <70 m do lugar)     | +3                                                          |
| nav (pediu rota no app)                    | +2,5                                                        |
| go (abriu Waze/Google/Apple Maps)          | +2                                                          |
| save (roteiro)                             | +1,5                                                        |
| more ("✨ Mais")                           | +0,6                                                        |
| dismiss ("Agora não" num aviso automático) | −0,5 (−0,2 para cada opção ignorada num cartão de refeição) |
| answer (resposta explícita)                | +3                                                          |

### 6.2 Características do lugar

`cat:<categoria>`, `cz:<culinária>` (italiana, japonesa, mexicana, brasileira, frutos_do_mar, churrasco, coreana, chinesa, francesa, mediterranea, indiana, tailandesa, vegetariana, street_food, cafe_padaria, doces), `price:<1-4>`, `hotel:<boutique|rede|luxo|economico|apartamento|resort>`, `tag:<tag>`, `style:<famoso|local>`.

### 6.3 Afinidade

- Cada evento soma o peso em cada característica do lugar. Antes de somar, aplica decaimento: `s = s·0,5^(dias/60) + peso`.
- `afinidade(f) = tanh(s/4)` ∈ [−1, 1].
- `boostAprendido = Σ afinidade(f) × pesoDoTipo` com pesos: cz 2,2 · hotel 1,6 · cat 1,2 · price 0,8 · style 0,8 · tag 0,6.
- No cartão, mostrar o selo "🧠 seu estilo" quando o boost passar de 0,8.

### 6.4 Horários e rotina

- Ao aceitar/navegar/visitar/curtir comida, registrar a hora na lista daquela refeição (últimas 15). O horário habitual é a mediana.
- **Stay points**: parado num raio de 80 m por ≥15 min → registrar (lat/lon arredondados a 4 casas, início, minutos, lugar mais próximo a <70 m). Se for restaurante ou atração: evento `visit` + cartão "Como foi no X?".
- **Lugares frequentes**: agrupar as paradas num raio de 150 m (DBSCAN no backend). Mostrar na aba Você: "X vezes · costuma ir às ~13h".
- Coordenadas exatas da rotina **ficam no aparelho**; o servidor recebe só os clusters.

### 6.5 Perguntas proativas

Uma por vez, só parado (≤1,5 m/s) e no máximo uma a cada 20 min; "Pular" sempre visível; não repetir uma pulada em menos de 3 dias.

1. Que tipos de culinária você mais gosta? (múltipla) → +3 em `cz:`
2. O que você mais gosta de fazer quando viaja? (múltipla: museus e arte, história, natureza e trilhas, praias, compras, vida noturna, shows e música, esportes, comer bem, fotografia, parques temáticos, arquitetura) → interesses + `tag:`
3. Que tipo de hospedagem você prefere? → +3 em `hotel:`
4. Lugares famosos ou onde os moradores vão? → `style:`
5. Qual o seu ritmo de viagem? (tranquilo, equilibrado, intenso) → densidade do roteiro
6. Como gosta do café da manhã em viagem? (rápido, brunch, no hotel, pulo)
7. Alguma culinária que prefere evitar? → −4 em `cz:`

Depois de um 👎 num lugar, mostrar os motivos: caro (−2 em `price:N` + estilo "mais barato"), comida (−1,5 nas culinárias), atendimento, demora/fila e lotado (−1 no estilo famoso/local do lugar), ambiente, fora de mão.

### 6.6 Aprender com a conversa

- Se a mensagem bater no regex de preferência (`gost|ador|amo|odei|detest|prefir|evito|não como|alérgic|sou vegetar|viajo com|meus filhos|não bebo…`), chamar a IA em modo extração. Ela devolve só um JSON: `{"gosta":[],"evita":[],"atividades":[],"hospedagem":"","nota":""}`. Aplicar ao perfil e mostrar o aviso "🧠 Anotei: …".
- 👎 numa resposta pergunta o motivo: mais curto, mais detalhes, mais barato, mais local, informação errada. O resultado vira o "ajuste de estilo" do prompt.
- Botão "✨ Resumir meu perfil": a IA escreve 3–4 frases, que ficam salvas e entram nos prompts.

## 7. Guia IA (Edge Function `ai`)

- Prompt em camadas: **regras fixas** → **ajuste de estilo** → **resumo do perfil aprendido** → **contexto** (cidade, hora, refeição, dirigindo a X km/h pela rua Y, 14 lugares próximos ranqueados com lado/distância/culinária/preço) → **últimas 6 mensagens** → pedido.
- Regras fixas: pt-BR caloroso e prático; até 4 frases (3 se dirigindo), exceto roteiro; recomendar só lugares vindos das ferramentas; nunca inventar endereço; sugestão é convite; se faltar algo importante do perfil, fazer no máximo 1 pergunta curta no fim.
- Ferramentas: `search_places(lat,lon,radius,category?,meal?,open_now?)`, `place_details(id)`, `route(place_id, mode)`, `save_preference(json)`, `get_profile()`, `add_to_trip(place_id)`.
- Usos: chat; "✨ Mais" sobre um lugar (3–4 frases + 1 dica prática, usando o resumo da Wikipedia quando houver); "Montar roteiro do dia" (lista com horários, tempo em cada lugar e dica de deslocamento; densidade conforme o ritmo); "📚 Estudar a cidade" (2–3 bairros que combinam, 5 lugares, 3 pratos/experiências, 1 dica de ouro + 1 pergunta), com cache por cidade e por perfil.
- **Cache** de narração por `place_id + idioma` (a narração base serve para todos; a personalização é uma frase curta por cima).
- Fallback sem IA: respostas por regras (perto de mim, onde comer agora, museus, hotéis, crianças, "o que é isso à direita").

## 8. Navegação "me leve lá"

- "✓ Quero ir" abre a confirmação: foto, distância e os botões **🧭 Me leve lá de carro · 🚶 A pé · Google Maps · Waze · Apple Maps · + Só salvar · Cancelar**.
- Rota no app com Mapbox Navigation: voz em pt-BR, recálculo, banner com seta, distância até a manobra, instrução, "para X · km · min" e ✕ para encerrar.
- Por voz, no modo direção: "sim / quero / me leva" com um cartão aberto inicia a rota; "não / depois" dispensa; "conta mais" chama ✨ Mais; "salva" adiciona ao roteiro.
- Na chegada: "Você chegou a X" + cartão com 👍/👎 (+ motivos). Se o usuário sair de lá depois de ≥8 min sem ter avaliado, vem um lembrete discreto: "Como foi no X?".

## 9. Dados (Supabase / Postgres + PostGIS, RLS por `user_id`)

```sql
profiles(user_id pk, age_band, travel_with, interests text[], budget int, diet text, consents jsonb, style_notes jsonb, summary text, updated_at)
answers(user_id, question_id, values text[], answered_at)
events(id, user_id, type, place_id, weight numeric, hour_local numeric, meal text, city text, speed_kmh numeric, side text, source text, created_at)
affinities(user_id, feature text, score numeric, n int, updated_at, primary key(user_id, feature))
meal_habits(user_id, meal, hours numeric[], primary key(user_id, meal))
visits(id, user_id, place_id, arrived_at, minutes int, rating smallint, reasons text[])
place_clusters(id, user_id, geom geography(point), visits int, typical_hour numeric, place_id)
places(id text pk, source text, name, category, cuisines text[], price int, rating numeric, geom geography(point), opening_hours jsonb, meals text[], photo_ref text, wiki text, updated_at)
chat_feedback(id, user_id, message_id, thumbs smallint, reason text, prompt_version text, created_at)
memories(id, user_id, text, embedding vector(1024), created_at)
narration_cache(place_id, lang, text, created_at, primary key(place_id, lang))
```

- O app mantém uma **cópia local** do perfil e das afinidades (MMKV), aplica o aprendizado na hora e sincroniza os eventos em lote quando tiver rede.
- A afinidade é recalculada no servidor como fonte da verdade (função SQL ou Edge Function `events`).

## 10. Fases (pare ao fim de cada uma para eu testar)

**Fase 0 — Base**: monorepo pnpm, Expo + TS estrito + Expo Router, Supabase local com migrations, lint/format, Jest, CI no GitHub Actions, EAS development build.
✅ App abre no celular com as abas vazias; `supabase db reset` cria todas as tabelas com RLS.

**Fase 1 — Mapa, lugares e horário**: GPS em 1º plano, mapa Mapbox seguindo o carro, Edge Function `places` (Google Places Nearby + fotos, com fallback Overpass; cache em `places`), pinos, abas Agora/Explorar, pontuação (§5) e cartão de refeição (§3) com foto.
✅ Em qualquer cidade, mostra lugares reais com foto e muda as sugestões entre café da manhã, almoço e jantar ao trocar a hora do aparelho. Testes de `score()` e `mealKey()`.

**Fase 2 — Narração e modo direção**: §4 completo, TTS pt-BR, modo direção (botões grandes, wake lock, microfone), localização em 2º plano, **simulador de rota** para testar sem sair de casa (porte a demo LAX → hotel do protótipo).
✅ No simulador, narra corretamente "direita/esquerda" para Petersen (direita), LACMA (esquerda), La Brea Tar Pits (esquerda) e The Wiltern (esquerda). Testes de `relative()`/`sideOf()`.

**Fase 3 — Navegação**: §8 completo (Mapbox Navigation + deep links + chegada + 👍/👎 + motivos).
✅ Escolho um restaurante, sou guiado por voz até ele e, ao chegar, o app pede a avaliação.

**Fase 4 — Aprendizado**: §6 completo (eventos com fila offline, afinidades com decaimento, horários, stay points, perguntas, aba Você com apagar e exportar). Inclua o botão "🧪 Simular 1 semana" **só em build de desenvolvimento**.
✅ Depois de curtir 3 restaurantes coreanos, eles sobem no ranking e ganham o selo "🧠 seu estilo"; a sugestão de almoço passa a chegar perto do meu horário habitual. Testes do motor de aprendizado.

**Fase 5 — Guia IA**: Edge Function `ai` (§7) com tools, extração de preferências, 👍/👎 com motivos, roteiro do dia, estudo da cidade, cache de narração, rate limit por usuário.
✅ "Onde almoçar?" responde com lugares reais próximos e coerentes com o meu perfil; "adoro japonesa" aparece na aba Você.

**Fase 6 — Polimento e lojas**: acessibilidade, modo escuro, erros e estados vazios, textos de permissão de localização "sempre" (Apple/Google), política de privacidade, analytics de assertividade (taxa de aceite, % visitas, nota média, % "agora não"), builds de produção no EAS.

## 11. Fora do MVP (próximas versões)

CarPlay/Android Auto, hotword "Ei, Copiloto", ranker treinado (LightGBM/learning-to-rank), bandit de exploração (~10%), recomendação colaborativa ("viajantes parecidos com você"), reservas/ingressos/hotéis com comissão, outros idiomas.
