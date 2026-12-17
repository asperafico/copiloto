# Guia de teste no celular (para quem nunca fez isso)

Este guia mostra **onde clicar e onde digitar** para ver o Copiloto funcionando num celular
Android. Reserve cerca de 1 hora na primeira vez. Os nomes dos botões nos sites podem mudar um
pouco com o tempo; procure pelo nome mais parecido.

> **iPhone:** o teste em iPhone exige uma conta Apple Developer paga (US$ 99/ano). Este guia usa
> Android.

## Visão geral

| Parte | O que você faz                    | Onde                 |
| ----- | --------------------------------- | -------------------- |
| A     | Instalar 2 programas              | No computador        |
| B     | Baixar as peças do projeto        | Terminal             |
| C     | Criar o banco de dados            | Site do Supabase     |
| D     | Pegar o token do mapa             | Site do Mapbox       |
| E     | Criar o arquivo `.env`            | Bloco de Notas       |
| F     | (Opcional) Chave do Google        | Site do Google Cloud |
| G     | Enviar o banco e as funções       | Terminal             |
| H     | Gerar o app e instalar no celular | Terminal + celular   |
| I     | Abrir o app                       | Terminal + celular   |

**O que é "o terminal"?** É a janela preta onde se digitam comandos. Para abri-la já na pasta
certa: no **GitHub Desktop**, com o repositório `copiloto` selecionado, clique no menu
**Repository → Open in Command Prompt** (ou "Open in PowerShell"). Para rodar um comando, digite-o
(ou cole com o botão direito do mouse) e aperte **Enter**. Espere terminar antes do próximo.

---

## Parte A — Instalar os programas (só na primeira vez)

1. **Node.js**: abra <https://nodejs.org>, clique no botão verde **LTS**, execute o arquivo baixado e
   avance com **Next** até o fim.
2. **Git**: abra <https://git-scm.com/downloads>, baixe a versão para Windows e instale com
   **Next** até o fim.
3. **Feche e abra de novo o terminal** (Repository → Open in Command Prompt).
4. Digite e aperte Enter:

   ```
   npm install -g pnpm eas-cli
   ```

   Quando o cursor voltar a piscar sem mensagem de erro em vermelho, terminou.

## Parte B — Baixar as peças do projeto

No terminal (aberto pelo GitHub Desktop, como explicado acima):

```
pnpm install
```

Leva alguns minutos. No fim aparece `Done`.

## Parte C — Criar o banco de dados (Supabase, gratuito)

1. Abra <https://supabase.com> e clique em **Start your project**.
2. Escolha **Continue with GitHub** e autorize.
3. Clique em **New project** e preencha:
   - **Name**: `copiloto`
   - **Database Password**: clique em **Generate a password** e **copie e guarde essa senha** num
     lugar seguro (você vai precisar dela na Parte G).
   - **Region**: `South America (São Paulo)`.
4. Clique em **Create new project** e espere uns 2 minutos.
5. **Ligar o login anônimo**: no menu da esquerda clique em **Authentication** → **Sign In /
   Providers** (ou "Providers"). Procure a opção **Allow anonymous sign-ins**, ligue a chave e
   clique em **Save**.
6. **Copiar os dois dados do projeto**: no menu da esquerda clique na engrenagem **Project
   Settings** → **API** (em versões novas: **Data API** e **API Keys**). Anote:
   - **Project URL** — parecido com `https://abcdefghijkl.supabase.co`
   - **anon public** (ou "Publishable key") — um texto bem comprido

   > Nunca copie a chave **service_role** / "secret" para o app. Ela não é usada neste guia.

7. O pedaço do meio da URL (`abcdefghijkl` no exemplo) é o **código do projeto**. Você vai usá-lo
   na Parte G.

## Parte D — Pegar o token do mapa (Mapbox)

1. Abra <https://account.mapbox.com/auth/signup> e crie a conta (o Mapbox pode pedir um cartão de
   crédito no cadastro; há uma faixa gratuita de uso).
2. Depois de entrar, na página inicial da conta (ou no menu **Tokens**) aparece o **Default public
   token**, que começa com `pk.`. Clique no ícone de copiar.

## Parte E — Criar o arquivo `.env`

Esse arquivo guarda os três dados que você acabou de copiar. No terminal, rode um comando por vez:

```
copy apps\mobile\.env.example apps\mobile\.env
notepad apps\mobile\.env
```

O Bloco de Notas abre com três linhas. Cole cada valor **logo depois do sinal de igual, sem
espaços e sem aspas**:

```
EXPO_PUBLIC_SUPABASE_URL=https://abcdefghijkl.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=cole_aqui_a_chave_anon
EXPO_PUBLIC_MAPBOX_TOKEN=pk.cole_aqui_o_token
```

Salve com **Ctrl+S** e feche o Bloco de Notas.

## Parte F — (Opcional) Chave do Google Places

**Pode pular na primeira vez.** Sem essa chave o app usa o OpenStreetMap, que é gratuito e já
mostra lugares reais (com menos fotos). A chave do Google exige cadastrar um cartão e pode gerar
cobrança conforme o uso.

1. Abra <https://console.cloud.google.com> e entre com uma conta Google.
2. No topo, clique no seletor de projeto → **Novo projeto** → nome `copiloto` → **Criar**.
3. O Google vai pedir para ativar o **faturamento** (cadastrar cartão). Siga as telas.
4. No menu ☰ → **APIs e serviços** → **Biblioteca**, pesquise **Places API (New)**, abra e clique
   em **Ativar**.
5. Menu ☰ → **APIs e serviços** → **Credenciais** → **Criar credenciais** → **Chave de API**.
   Copie a chave (começa com `AIza`).
6. Clique na chave criada → em **Restrições de API** escolha **Restringir chave** e marque só
   **Places API (New)** → **Salvar**.

> Essa chave é secreta: ela vai só para o Supabase (Parte G). Não a coloque no `.env` nem a envie
> a ninguém.

## Parte G — Enviar o banco e as funções para o Supabase

No terminal, um comando por vez:

1. Entrar na sua conta (abre o navegador; clique em autorizar):

   ```
   npx supabase login
   ```

   Na primeira vez ele pergunta se pode instalar o pacote `supabase`: digite `y` e Enter.

2. Ligar a pasta ao seu projeto (troque `abcdefghijkl` pelo **código do projeto** da Parte C):

   ```
   npx supabase link --project-ref abcdefghijkl
   ```

   Quando pedir a senha do banco, cole a senha que você guardou (não aparece nada na tela enquanto
   cola; é normal) e aperte Enter.

3. Criar as tabelas:

   ```
   npx supabase db push
   ```

   Ele lista 2 arquivos e pergunta se pode aplicar: digite `y` e Enter.

4. **Só se você fez a Parte F**, guardar a chave do Google (troque pelo valor real):

   ```
   npx supabase secrets set GOOGLE_PLACES_API_KEY=AIza_sua_chave
   ```

5. Publicar as duas funções:

   ```
   npx supabase functions deploy places
   npx supabase functions deploy photos
   ```

   Se aparecer um erro falando de **Docker**, repita os dois comandos acrescentando ` --use-api`
   no fim.

**Como conferir:** no site do Supabase, em **Table Editor**, devem aparecer tabelas como
`profiles`, `places` e `events`; em **Edge Functions**, devem aparecer `places` e `photos`.

## Parte H — Gerar o app e instalar no celular

1. Crie uma conta gratuita em <https://expo.dev/signup>.
2. No terminal, entre na pasta do app:

   ```
   cd apps\mobile
   ```

3. Entre na conta Expo (digite o e-mail/usuário e a senha quando pedir):

   ```
   eas login
   ```

4. Registre o projeto (responda `y` às perguntas):

   ```
   eas init
   ```

5. Gere o app de teste:

   ```
   eas build --profile development --platform android
   ```

   - Se perguntar sobre **Keystore** ("Generate a new Android Keystore?"), responda `y`.
   - A geração acontece nos servidores da Expo e leva de 15 a 30 minutos. Pode deixar a janela
     aberta.

6. No fim aparecem um **link** e um **QR code**. No celular Android, abra a câmera, aponte para o
   QR code, baixe o arquivo e toque em **Instalar**. O Android vai avisar sobre "fontes
   desconhecidas": permita a instalação.

> Sempre que eu avisar que uma fase "precisa de um build novo", repita só o passo 5 e o 6.

## Parte I — Abrir o app

1. O celular e o computador precisam estar **no mesmo Wi‑Fi**.
2. No terminal (ainda em `apps\mobile`):

   ```
   pnpm start
   ```

   Se o Windows mostrar um aviso do **Firewall**, clique em **Permitir acesso**.

3. Aparece um QR code no terminal. No celular, abra o app **Copiloto de Viagem** que você
   instalou e toque em **Scan QR code** (ou escolha o servidor que aparecer na lista).
4. Se não conectar, pare com **Ctrl+C** e rode:

   ```
   npx expo start --dev-client --tunnel
   ```

Deixe essa janela do terminal aberta enquanto usa o app.

---

## O que conferir no app

**Fase 1**

1. Responda as perguntas iniciais, deixe **Usar minha localização** ligado e toque em **Começar**.
   Autorize a localização quando o Android perguntar.
2. O mapa deve centralizar em você e mostrar bolinhas coloridas (lugares). As abas **Agora** e
   **Explorar** devem listar lugares reais.
3. Mude a hora do celular (Configurações → Data e hora → desligue "automático") para 08:00, 12:00
   e 19:30. A aba **Agora** e o cartão de sugestão devem mudar entre café da manhã, almoço e
   jantar.

**Fase 2**

1. Toque na engrenagem ⚙️ → **Abrir o simulador (LAX → hotel)**.
2. Toque em ▶. O carro percorre Los Angeles e o app deve falar, entre outros: Petersen Automotive
   Museum **à direita**; LACMA, La Brea Tar Pits e The Wiltern **à esquerda**.
3. Toque no 🚗 para o modo direção: botões grandes, tela sempre acesa e microfone 🎙️. Com um
   cartão aberto, diga "salva" ou "agora não".

## Se algo der errado

- **Mapa cinza com aviso de token**: confira a linha `EXPO_PUBLIC_MAPBOX_TOKEN` do `.env`, salve,
  pare o terminal (Ctrl+C) e rode `pnpm start` de novo.
- **"Falta configurar o Supabase"**: confira as duas primeiras linhas do `.env`.
- **"Não consegui carregar os lugares"**: confira se as funções `places` e `photos` aparecem no
  site do Supabase e se o login anônimo está ligado (Parte C, passo 5).
- **Qualquer mensagem em vermelho no terminal**: copie o texto (ou tire uma foto) e me envie.
