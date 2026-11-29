#  Game List

Aplicativo mobile para organizar uma biblioteca pessoal de jogos, descobrir novos títulos e acompanhar o progresso e as conquistas de cada um.

##  Download do APK

📦 **[Baixar o APK do Game List](https://github.com/Demicouto/game-list-frontend/releases/latest)**

Para instalar, abra o arquivo `.apk` no celular Android e permita a instalação de fontes desconhecidas quando solicitado. Se uma versão anterior estiver instalada, desinstale-a antes.

> O back-end usa o plano gratuito do Render, que "adormece" quando fica sem uso: o primeiro acesso pode levar até um minuto.

##  Sobre o projeto

O Game List é um projeto acadêmico voltado a jogadores que utilizam uma ou mais plataformas. Ele busca resolver a dificuldade de organizar jogos distribuídos entre diferentes plataformas e identificar quais títulos estão em andamento, concluídos ou na lista para jogar.

Nesta terceira entrega, o aplicativo está integrado a um back-end próprio (NestJS + PostgreSQL), com:

- **Conta real**, com login por **JWT** e renovação automática da sessão (*refresh token*).
- **Biblioteca salva no servidor**, disponível em qualquer aparelho em que a pessoa entrar.
- **Catálogo de jogos** com busca na API externa **IGDB**, de onde vêm nome, gênero, desenvolvedora e capa.
- **Integração com a Steam**: vínculo da conta, importação da biblioteca e sincronização das conquistas.
- **Conquistas** de cada jogo, com marcação e progresso.
- **Nível de perfil** progressivo, calculado a partir das conquistas desbloqueadas.
- **Notificações locais** no celular ao subir de nível.

##  Objetivo

Reunir a biblioteca pessoal de jogos em uma interface simples, permitindo consultar e descobrir títulos, organizar seu status e acompanhar o progresso e as conquistas.

##  Funcionalidades

**Conta e sessão**
- Criar conta e entrar com e-mail ou nome de usuário e senha.
- Sessão guardada com segurança no aparelho (`expo-secure-store`) e renovada automaticamente.
- Sair da conta pela tela de Configurações.

**Biblioteca**
- Adicionar jogos manualmente (nome, plataforma, gênero, status e capa da galeria do celular).
- Editar e excluir jogos.
- Avaliar com nota de 1 a 5 estrelas (tocar na estrela atual remove a nota).
- Alterar o status: **Quero jogar**, **Jogando**, **Pausado**, **Concluído** ou **Sem status**.
- Marcar favoritos e filtrar a biblioteca por status, favoritos ou nome.

**Descobrir (catálogo)**
- Pesquisar jogos no catálogo e na IGDB, com filtros por gênero (RPG, Ação, Aventura, Indie).
- Destaques e recomendações com base no gênero mais jogado.
- Adicionar um jogo do catálogo à biblioteca: o jogo é importado da IGDB e o formulário abre já preenchido.

**Steam**
- Vincular a conta Steam em **Configurações**: o login é feito no site oficial da Steam e o app volta sozinho ao terminar.
- **Sincronizar jogos**: importa a biblioteca da Steam, com nome e capa de cada jogo.
- Sincronizar as conquistas de um jogo da Steam pela tela de conquistas.
- Desvincular a conta, com confirmação.

**Conquistas**
- Listar as conquistas de cada jogo, com filtros (todas, desbloqueadas, bloqueadas).
- Marcar e desmarcar conquistas, com confirmação ao desmarcar.
- Acompanhar o progresso (porcentagem, barra e última conquista desbloqueada).

**Perfil e nível**
- Nível da conta, somando as conquistas desbloqueadas em todos os jogos. Cada nível exige 10 conquistas a mais que o anterior:

  | Nível | Total de conquistas |
  | --- | --- |
  | 2 | 10 |
  | 3 | 30 |
  | 4 | 60 |
  | 5 | 100 |
  | 10 | 450 |
  | 20 | 1.900 |

- Títulos por nível: **Novato** (1–2), **Explorador** (3–5), **Veterano** (6–9), **Mestre dos Reinos** (10–14), **Triunfante** (15–19) e **Mítico** (20+).
- **Mais conquistas**: os 3 jogos com mais conquistas desbloqueadas.
- Estatísticas (jogos, concluídos e taxa de finalização, conquistas e favoritos), gênero mais jogado e plataformas.

**Configurações**
- Vínculo com a Steam, informações sobre o app e saída da conta, em janelas com as cores do app.

##  Funcionalidade do dispositivo

O aplicativo usa as **notificações locais** do celular (`expo-notifications`): ao subir de nível, o app mostra a notificação **"🎉 Você subiu de nível!"** com o novo nível e o título (por exemplo, *Nível 3 • Explorador*).

- A permissão de notificação é pedida na primeira subida de nível; se a pessoa negar, o app continua funcionando normalmente, sem notificar.
- No Android, o app cria o canal de notificação **"Nível"**; se o canal não puder ser criado (por exemplo, no Expo Go), a notificação usa o canal padrão.
- O app também usa a **galeria de fotos** (`expo-image-picker`) para escolher a capa dos jogos.

Permissões declaradas no Android (`app.json`): `CAMERA`, `READ_MEDIA_IMAGES` e `POST_NOTIFICATIONS`.

## Telas

| Tela | Arquivo |
| --- | --- |
| Boas-vindas | `src/app/index.tsx` e `src/components/WelcomeScreen.tsx` |
| Entrar (Login) | `src/app/(auth)/login.tsx` |
| Criar Conta | `src/app/(auth)/register.tsx` |
| Início | `src/app/(tabs)/home.tsx` |
| Biblioteca | `src/app/(tabs)/library.tsx` |
| Meus jogos | `src/app/(tabs)/games.tsx` |
| Descobrir | `src/app/(tabs)/search.tsx` |
| Meu Perfil | `src/app/(tabs)/profile.tsx` |
| Configurações | `src/app/(tabs)/settings.tsx` |
| Adicionar e editar jogo | `src/app/game/add.tsx` |
| Detalhes do jogo | `src/app/game/[gamesid].tsx` |
| Conquistas do jogo | `src/app/game/achievements.tsx` |

A navegação principal usa uma barra de abas no rodapé (Início, Biblioteca, Descobrir e Perfil), com o botão central **+** para adicionar um jogo. As Configurações abrem pela engrenagem no Início e no Perfil.

## Interface

As telas adotam um visual escuro (dark mode), com tons de preto e azul escuro e azul como cor de destaque. Cards, capas de jogos, ícones e cantos arredondados compõem uma interface moderna e minimalista.

Confira o design do Game List no [Figma](https://www.figma.com/design/XMQHI5KcPJlubiR7JIaJWS/Game-List-FIGMA?node-id=0-1&t=ki90OBrhoyWO1mQp-1).

##  Tecnologias

- **React Native 0.86 e React 19.2** — construção da interface.
- **Expo SDK 57** — ferramentas e módulos para execução do aplicativo.
- **TypeScript** — tipagem do código.
- **Expo Router** — navegação baseada em arquivos.
- **NativeWind 4 e Tailwind CSS 3** — estilização dos componentes.
- **React Context e hooks** — estado da sessão e da biblioteca.
- **Expo Secure Store** — armazenamento seguro dos tokens de login.
- **Expo Notifications** — notificações locais de subida de nível.
- **Expo Web Browser** — login da Steam no navegador do sistema.
- **Expo Image Picker, Document Picker e File System** — escolha e envio das capas.
- **Expo Image, Linear Gradient, Vector Icons e React Native SVG** — imagens e elementos visuais.
- **Expo System UI e React Native Safe Area Context** — cores do sistema e adaptação às áreas seguras da tela.
- **EAS Build** — geração do APK assinado.
- **React Native Web** — suporte à execução no navegador.

##  Como executar

Pré-requisitos: Git, npm e Node.js 22.13 ou superior, conforme a [documentação do Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/), e o app **Expo Go** (compatível com o SDK 57) no celular.

```bash
# 1. Clonar o repositório
git clone https://github.com/Demicouto/game-list-frontend.git

# 2. Entrar na pasta
cd game-list-frontend

# 3. Instalar as dependências do arquivo de lock
npm ci

# 4. Criar o arquivo de variáveis de ambiente a partir do exemplo
cp .env.example .env
```

No arquivo `.env`, informe em `EXPO_PUBLIC_API_URL` o endereço do back-end:

| Onde o back-end está | Valor |
| --- | --- |
| Servidor público (Render) | `https://game-list-backend-tmnh.onrender.com` |
| No seu computador, testando no celular | `http://SEU_IP_LOCAL:3000` (celular e computador na mesma rede Wi-Fi) |
| No seu computador, testando no navegador | `http://localhost:3000` |
| No seu computador, testando no emulador Android | `http://10.0.2.2:3000` |

> O arquivo `.env` é lido apenas quando o Expo inicia. Depois de alterá-lo, reinicie com `npx expo start -c`.

```bash
# 5. Iniciar o projeto
npm start
```

Com o servidor iniciado, abra o **Expo Go** no celular e escaneie o **QR code** exibido no terminal. Se a rede bloquear a conexão, use `npx expo start --tunnel`.

Para verificar a tipagem do projeto:

```bash
npm run typecheck
```

##  Como gerar o APK

O APK é gerado na nuvem pelo **EAS Build** e assinado com uma chave guardada nos servidores do Expo. A configuração fica em `eas.json` (perfil `preview` → `.apk`; perfil `production` → `.aab` para a Play Store).

```bash
# 1. Instalar o EAS CLI e entrar na conta do Expo
npm install -g eas-cli
eas login

# 2. (Uma vez) Cadastrar o endereço do back-end no ambiente "preview" do EAS
eas env:set --name EXPO_PUBLIC_API_URL --value https://game-list-backend-tmnh.onrender.com --environment preview --visibility plaintext

# 3. Gerar o APK
eas build -p android --profile preview
```

Ao final, o terminal mostra um link e um QR code para baixar e instalar o APK no celular. O `.env` local **não** é enviado ao EAS: o endereço do back-end usado pelo APK é o cadastrado no passo 2, e precisa usar **HTTPS**.

##  Back-end

- [Repositório do back-end](https://github.com/JucyaraFerreira/game-list-backend)
- API publicada: `https://game-list-backend-tmnh.onrender.com`

##  Casos de uso

Casos de uso da terceira entrega (os marcados com ✨ são novos):

1. Acessar boas-vindas.
2. Cadastrar-se.
3. Realizar login.
4. ✨ Renovar sessão (JWT e *refresh token*).
5. ✨ Acessar configurações e sair da conta.
6. Visualizar início.
7. Visualizar biblioteca.
8. Adicionar jogo manualmente.
9. Visualizar detalhes do jogo.
10. Editar jogo.
11. Excluir jogo.
12. Avaliar jogo (nota).
13. Alterar status.
14. Favoritar jogo.
15. ✨ Enviar capa do jogo (galeria do celular).
16. ✨ Buscar jogos no catálogo (IGDB).
17. ✨ Adicionar jogo do catálogo.
18. ✨ Importar jogo da IGDB.
19. ✨ Vincular conta Steam.
20. ✨ Sincronizar biblioteca da Steam.
21. ✨ Importar conquistas da Steam.
22. ✨ Listar conquistas do jogo.
23. ✨ Marcar e desmarcar conquista.
24. ✨ Ver progresso de conquistas.
25. ✨ Receber notificação de subida de nível.
26. ✨ Visualizar perfil e nível.

O [diagrama de casos de uso em PlantUML](docs/casosdeuso.puml) representa esse escopo. O diagrama de classes do back-end está no [repositório do back-end](https://github.com/JucyaraFerreira/game-list-backend).

##  Desenvolvedores

- Demétrio Ribeiro Coutinho da Silva Júnior
- Jucyara Ferreira de Santana

##  Disciplina

Projeto desenvolvido como atividade acadêmica da disciplina **Programação para Dispositivos Móveis**, referente à terceira entrega.
