<h1 align="center">Social Network Backend</h1>

<p align="center">
  <b>A API de uma rede social de viagens, em que as pessoas contam como foi a experiência em cada lugar.</b><br>
  <sub>API REST · NestJS 11 · TypeScript · MongoDB · Sign in with Apple · Apple Developer Academy, 2026</sub>
</p>

<p align="center">
  <a href="#sobre">o projeto</a> ·
  <a href="#o-que-eu-fiz">o que eu fiz</a> ·
  <a href="#arquitetura">a arquitetura</a> ·
  <a href="#endpoints">os endpoints</a> ·
  <a href="#como-rodar">como rodar</a> ·
  <a href="#equipe">a equipe</a> ·
  <a href="#contato">contato</a>
</p>

<a id="sobre"></a>
<img src=".github/assets/div-01.svg" width="100%" alt="Divisor da seção 01">

## Sobre

Este é o backend de uma rede social de viagens, feito em um challenge da **Apple Developer Academy**.

Cada post fala de um lugar e tem um tipo: **dica**, **aviso**, **avaliação**, **dúvida** ou **experiência**. Quem lê pode comentar, curtir, descurtir ou denunciar.

Fiz a maior parte da API: o login, os módulos, os schemas e a segurança. A próxima seção explica cada parte e o motivo das escolhas.

<a id="o-que-eu-fiz"></a>
<img src=".github/assets/div-02.svg" width="100%" alt="Divisor da seção 02">

## O que eu fiz

Neste backend, fiquei com estas partes:

<p align="center">
  <img src=".github/assets/papel.svg" width="100%" alt="Quatro cartões. Autenticação: Sign in with Apple, JWT e os guards que protegem cada rota. Módulos: usuários, posts, comentários, reações e denúncias, com rotas e regras. Schemas: os dados do app em código, com tipos, campos obrigatórios e índices. Segurança e erros: limites por rota, validação dos dados e o filtro global de erros.">
</p>

### Login e controle de acesso

O app iOS envia o token que recebeu da Apple. O servidor confere se ele é válido e se foi emitido para este app, procura a conta e, se for o primeiro login, cria uma. Depois devolve um JWT, que identifica a pessoa nas próximas requisições.

Separei o acesso em dois níveis, cada um com o seu guard:

- **`JwtAuthGuard`:** exige login. A cada requisição, o usuário é buscado de novo no banco, então o token de uma conta apagada para de funcionar na hora.
- **`ProfileCompleteGuard`:** exige nickname, país e data de nascimento. A Apple não envia esses dados, então quem acabou de entrar precisa completar o perfil antes de publicar, comentar, reagir ou denunciar.

### Módulos e regras

Usuários, posts, comentários, reações e denúncias têm cada um o próprio módulo, com controller, service e DTOs. O controller recebe a requisição, e as regras ficam no service. As principais:

- **Reações:** a primeira curtida cria a reação, repetir desfaz e escolher a oposta troca uma pela outra. Os contadores do post acompanham cada caso.
- **Autoria:** só quem escreveu pode editar ou apagar um post, ou apagar um comentário.
- **Exclusão em cascata:** quando um post é apagado, os módulos de comentários, reações e denúncias removem os próprios dados. O módulo de posts não precisa saber como cada um guarda os seus.

### Schemas

Com a modelagem definida, escrevi os schemas em código, com o Mongoose integrado ao NestJS. São cinco principais: usuário, post, comentário, reação e denúncia. Partes do post, como localização, mídia e contadores, têm cada uma o próprio schema.

Cada schema diz o tipo de cada campo, o que é obrigatório e quais valores são aceitos. O tipo do post, por exemplo, só pode ser um dos cinco da rede. Os índices também ficam ali, como o que impede duas reações da mesma pessoa no mesmo post.

### Segurança e erros

- **Limite de requisições:** são 100 por minuto no geral, e menos nas rotas mais sujeitas a abuso: 5 no login, 5 em denúncias, 10 em posts e 20 em comentários.
- **Validação:** cada DTO define o que a rota aceita. Um campo a mais ou fora do formato recebe erro 400 e não chega ao service.
- **Erros:** um filtro global transforma erros do banco em respostas claras, como 409 para registro duplicado. Os inesperados viram um 500 sem detalhes internos, e o erro completo fica só no log.

<a id="arquitetura"></a>
<img src=".github/assets/div-03.svg" width="100%" alt="Divisor da seção 03">

## Arquitetura

Juntas, essas partes formam o caminho de uma requisição, da entrada até o banco:

<p align="center">
  <img src=".github/assets/arquitetura.svg" width="100%" alt="Quatro barreiras antes do código, em ordem, com a resposta de quem não passa. ThrottlerGuard, 429, em todas as rotas: passou do limite de requisições por minuto. JwtAuthGuard, 401, nas rotas com login: o token não veio ou não é válido. ProfileCompleteGuard, 403, nas rotas de perfil completo: o perfil ainda está incompleto. ValidationPipe, 400, em todas as rotas: os dados enviados não batem com o DTO. Depois delas, a requisição segue por Controller, Service, Mongoose e MongoDB. Embaixo, o GlobalExceptionFilter traduz cada erro em um status HTTP: 409 para registro duplicado, 400 para id malformado e 500 para erro inesperado.">
</p>

<details>
<summary><b>Estrutura de pastas</b></summary>
<br>

```
src/
  main.ts          # Inicia o servidor
  app.module.ts    # Módulo raiz
  auth/            # Sign in with Apple, JWT e guards
  users/           # Perfil e conta
  posts/           # Posts e score do feed
  comments/        # Comentários
  reactions/       # Curtir e descurtir
  reports/         # Denúncias
  schemas/         # Schemas do Mongoose
  common/          # Filtro de erros e paginação
  config/          # Validação das variáveis de ambiente
test/              # Teste de ponta a ponta
docs/              # Documento de arquitetura
```

</details>

<a id="endpoints"></a>
<img src=".github/assets/div-04.svg" width="100%" alt="Divisor da seção 04">

## Endpoints

São 19 endpoints, em três níveis de acesso: **aberta** não pede login, **login** pede o token JWT e **perfil** pede o token e o perfil completo.

<details>
<summary><b>Ver todos os endpoints</b></summary>
<br>

| Método | Rota | Acesso | O que faz |
|---|---|---|---|
| `POST` | `/auth/apple` | Aberta | Entra com a conta da Apple e devolve o JWT |
| `GET` | `/users/me` | Login | Mostra o próprio usuário |
| `PATCH` | `/users/me/complete-profile` | Login | Completa o perfil |
| `PATCH` | `/users/me` | Perfil | Atualiza o perfil |
| `DELETE` | `/users/me` | Login | Apaga a conta |
| `GET` | `/users` | Login | Lista os usuários, com paginação |
| `GET` | `/users/:id` | Aberta | Mostra um usuário |
| `POST` | `/posts` | Perfil | Cria um post |
| `GET` | `/posts` | Aberta | Lista o feed por score, com paginação |
| `GET` | `/posts/:id` | Aberta | Mostra um post |
| `PATCH` | `/posts/:id` | Perfil | Edita um post, só o autor |
| `DELETE` | `/posts/:id` | Perfil | Apaga um post e tudo ligado a ele, só o autor |
| `POST` | `/posts/:postId/comments` | Perfil | Comenta em um post |
| `GET` | `/posts/:postId/comments` | Aberta | Lista os comentários, com paginação |
| `DELETE` | `/posts/:postId/comments/:id` | Perfil | Apaga um comentário, só o autor |
| `GET` | `/posts/:postId/reactions/me` | Login | Mostra a própria reação ao post |
| `POST` | `/posts/:postId/reactions` | Perfil | Curte ou descurte; repetir a reação desfaz |
| `POST` | `/posts/:postId/reports` | Perfil | Denuncia um post |
| `GET` | `/health` | Aberta | Diz se o servidor está no ar |

</details>

<a id="como-rodar"></a>
<img src=".github/assets/div-05.svg" width="100%" alt="Divisor da seção 05">

## Como rodar

Você precisa do Node.js e de um MongoDB.

```bash
git clone https://github.com/marlonribasoficial/internship-backend.git
cd internship-backend
npm install
cp .env.example .env
npm run start:dev
```

Antes do último comando, preencha o `.env`:

| Variável | O que é | Obrigatória |
|---|---|---|
| `MONGODB_URI` | Endereço de conexão do MongoDB | Sim |
| `JWT_SECRET` | Segredo que assina os tokens, com no mínimo 32 caracteres | Sim |
| `APPLE_CLIENT_ID` | Bundle ID do app iOS | Sim |
| `JWT_EXPIRES_IN` | Validade do token | Não, o padrão é `7d` |
| `PORT` | Porta do servidor | Não, o padrão é `3000` |
| `NODE_ENV` | `development`, `production` ou `test` | Não, o padrão é `development` |

Os testes não precisam de banco:

```bash
npm test
npm run test:e2e
```

<a id="numeros"></a>
<img src=".github/assets/div-06.svg" width="100%" alt="Divisor da seção 06">

## Em números

<table>
  <tr>
    <td align="center" width="25%"><b>6</b><br><sub>módulos de domínio</sub></td>
    <td align="center" width="25%"><b>19</b><br><sub>endpoints</sub></td>
    <td align="center" width="25%"><b>15</b><br><sub>índices no MongoDB</sub></td>
    <td align="center" width="25%"><b>21</b><br><sub>testes automatizados</sub></td>
  </tr>
</table>

<a id="equipe"></a>

### Equipe

- [**Marlon Ribas**](https://github.com/marlonribasoficial), autenticação, módulos, schemas e segurança
- [**Murilo**](https://github.com/jorasind), algoritmo do feed e paginação
- **João Victor Perosso Souza**, modelagem do banco, conexão e validação das variáveis de ambiente
<!-- TODO: link do perfil de João Victor -->

<details>
<summary><b>Stack completa</b></summary>
<br>

| Camada | Tecnologia |
|---|---|
| Servidor | Node.js · TypeScript · NestJS 11 |
| Banco de dados | MongoDB · Mongoose 9 |
| Autenticação | Sign in with Apple (`apple-signin-auth`) · JWT (`passport-jwt`) |
| Validação | class-validator · class-transformer · Joi |
| Limite de requisições | `@nestjs/throttler` |
| Tarefas agendadas | `@nestjs/schedule` |
| Testes e estilo | Jest · Supertest · ESLint · Prettier |

</details>

<a id="contato"></a>
<img src=".github/assets/div-07.svg" width="100%" alt="Divisor da seção 07">

## Contato

Quer conversar sobre este backend, sobre NestJS ou sobre um projeto seu? Me encontre aqui:

<p>
  <a href="https://github.com/marlonribasoficial"><b>GitHub</b></a> ·
  <a href="https://www.linkedin.com/in/marlon-ribas/"><b>LinkedIn</b></a>
</p>
