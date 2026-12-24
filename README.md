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

Cada post fala de um lugar e tem um tipo: **dica**, **aviso**, **avaliação**, **dúvida** ou **experiência**. Quem lê pode comentar, curtir, descurtir ou denunciar. O login é feito com a conta da Apple.

O feed não segue só a data nem só as curtidas. Um post recente com poucas curtidas pode passar na frente de um antigo com muitas:

<p align="center">
  <img src=".github/assets/trending.svg" width="100%" alt="A fórmula do feed: score é igual a curtidas dividido por horas mais 2, elevado a 1,8. Dois exemplos: um post com 10 curtidas, publicado há 1 hora, tem score 1,38 e aparece primeiro. Um post com 100 curtidas, publicado há 24 horas, tem score 0,28 e aparece depois.">
</p>

<a id="o-que-eu-fiz"></a>
<img src=".github/assets/div-02.svg" width="100%" alt="Divisor da seção 02">

## O que eu fiz

Neste backend, fiquei com estas partes:

<p align="center">
  <img src=".github/assets/papel.svg" width="100%" alt="Quatro cartões. Autenticação: Sign in with Apple, JWT e os guards que protegem cada rota. Módulos: usuários, posts, comentários, reações e denúncias, com rotas e regras. Banco de dados: os schemas do Mongoose, os índices e a exclusão em cascata. Segurança e erros: limites por rota, validação dos dados e o filtro global de erros.">
</p>

<a id="arquitetura"></a>
<img src=".github/assets/div-03.svg" width="100%" alt="Divisor da seção 03">

## Arquitetura

O caminho de uma requisição, da entrada até o banco:

<p align="center">
  <img src=".github/assets/arquitetura.svg" width="100%" alt="Quatro barreiras antes do código, em ordem, com a resposta de quem não passa. ThrottlerGuard, 429, em todas as rotas: passou do limite de requisições por minuto. JwtAuthGuard, 401, nas rotas com login: o token não veio ou não é válido. ProfileCompleteGuard, 403, nas rotas de perfil completo: o perfil ainda está incompleto. ValidationPipe, 400, em todas as rotas: os dados enviados não batem com o DTO. Depois delas, a requisição segue por Controller, Service, Mongoose e MongoDB. Embaixo, o GlobalExceptionFilter traduz cada erro em um status HTTP: 409 para registro duplicado, 400 para id malformado e 500 para erro inesperado.">
</p>

Quatro decisões técnicas:

1. **Perfil completo como regra de acesso:** quem acabou de entrar com a Apple ainda não tem nickname, país nem data de nascimento. O `ProfileCompleteGuard` só libera posts, comentários, reações e denúncias depois disso.
2. **Autor e contadores dentro do post:** nickname, foto, curtidas e comentários ficam no próprio documento. O feed sai de uma consulta só, sem buscar cada autor.
3. **Cada módulo limpa o que é seu:** ao apagar um post, comentários, reações e denúncias removem os próprios dados com `deleteByPostId()`.
4. **Scores em lote:** um cron recalcula o score dos posts lendo só curtidas e data, e grava tudo com um único `bulkWrite`.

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

**Aberta** não pede login. **Login** pede o token JWT. **Perfil** pede o token e o perfil completo.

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

O limite geral é de 100 requisições por minuto. Algumas rotas têm um limite menor: 5 no login, 10 ao criar posts, 20 ao comentar e 5 ao denunciar.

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

- [**Marlon Ribas**](https://github.com/marlonribasoficial), autenticação, módulos, banco de dados e segurança
- [**Murilo**](https://github.com/jorasind), algoritmo original do feed e primeira versão da paginação
- **João Victor Perosso Souza**, conexão com o banco e validação das variáveis de ambiente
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
