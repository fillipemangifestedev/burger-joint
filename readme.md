# BURGUR

Site da hamburgueria **BURGUR**: página inicial, cardápio que lê os produtos de um banco de dados (Firebase Firestore), **carrinho de compras que envia o pedido pelo WhatsApp** e um painel de administração protegido por login para gerenciar produtos, categorias, **o conteúdo da página inicial (slides, frases do carrossel e cards)**, dados da loja (WhatsApp e formas de pagamento), a própria conta e outros administradores.

Feito só com HTML, CSS e JavaScript puro. **Não precisa de Node, npm ou instalação nenhuma** para rodar.

---

## Sumário

1. [Estrutura de pastas](#1-estrutura-de-pastas)
2. [Como o código funciona](#2-como-o-código-funciona)
3. [Configurar o Firebase, passo a passo](#3-configurar-o-firebase-passo-a-passo)
4. [Rodar no seu computador](#4-rodar-no-seu-computador)
5. [Usar o painel do administrador](#5-usar-o-painel-do-administrador)
6. [Carrinho, pedidos e pagamento](#6-carrinho-pedidos-e-pagamento)
7. [Segurança: o que já está protegido e o que fazer](#7-segurança)
8. [Publicar o site (opcional)](#8-publicar-o-site-opcional)
9. [Problemas comuns](#9-problemas-comuns)

---

## 1. Estrutura de pastas

```text
burgur/
├── index.html                  página inicial
├── html/
│   ├── menu.html               cardápio público
│   └── admin.html              painel do administrador (login)
├── assets/
│   ├── css/
│   │   ├── style.css           estilos do site
│   │   ├── responsive.css      ajustes para tablet e celular
│   │   └── admin.css           estilos do painel (independente do site)
│   ├── js/
│   │   ├── firebase-config.js  conexão com o Firebase (COLE SUA CONFIG AQUI)
│   │   ├── firebase-admin.js   login (Authentication), só usado no painel
│   │   ├── utils.js            funções compartilhadas (preço, slug, DOM seguro, foto)
│   │   ├── image.js            upload: corta a foto em quadrado e comprime no navegador
│   │   ├── menu.js             cardápio público
│   │   ├── home.js             página inicial: troca o conteúdo fixo pelo do banco
│   │   ├── carrinho.js         regras do carrinho (totais, validação, mensagem do WhatsApp)
│   │   ├── carrinho-ui.js      tela do carrinho (painel lateral, itens, formulário)
│   │   ├── admin.js            painel: login, abas e carga dos dados
│   │   ├── admin/              um arquivo por aba do painel
│   │   │   ├── produtos.js     cadastro, foto, ativar/desativar, excluir
│   │   │   ├── categorias.js   criar, renomear, reordenar, ativar/desativar, excluir
│   │   │   ├── home.js         slides, frases do carrossel e cards de destaque
│   │   │   ├── loja.js         WhatsApp, formas de pagamento e link de pagamento
│   │   │   ├── conta.js        trocar o próprio e-mail e senha
│   │   │   ├── admins.js       promover, editar o e-mail e remover administradores
│   │   │   └── ui.js           mensagens e peças comuns
│   │   └── seed-data.js        menu inicial (botão "Importar menu inicial")
│   ├── img/                    imagens do site (logo, vetores e as fotos dos 5 produtos iniciais)
│   └── fonts/                  suas fontes
├── firestore.rules             regras de segurança do banco
├── firebase.json               configuração de deploy (regras + hospedagem)
├── .gitignore
└── README.md
```

**Regra de ouro:** cada arquivo tem uma responsabilidade só. A conexão com o Firebase existe em **um único lugar** (`firebase-config.js`); o resto importa dele.

---

## 2. Como o código funciona

### Quem depende de quem

Gerado automaticamente a partir do código (imports, `<script>` e chamadas ao Firestore). Linha cheia = importa/carrega, linha pontilhada = acessa o banco.

```mermaid
flowchart LR
  subgraph pagina["Páginas"]
    index_html["index.html"]
    html_menu_html["html/menu.html"]
    html_admin_html["html/admin.html"]
  end
  subgraph js["Módulos (assets/js)"]
    assets_js_admin_js["admin.js"]
    assets_js_carrinho_ui_js["carrinho-ui.js"]
    assets_js_carrinho_js["carrinho.js"]
    assets_js_firebase_admin_js["firebase-admin.js"]
    assets_js_firebase_config_js["firebase-config.js"]
    assets_js_home_js["home.js"]
    assets_js_image_js["image.js"]
    assets_js_menu_js["menu.js"]
    assets_js_seed_data_js["seed-data.js"]
    assets_js_utils_js["utils.js"]
  end
  subgraph admin["Painel (assets/js/admin)"]
    assets_js_admin_admins_js["admin/admins.js"]
    assets_js_admin_categorias_js["admin/categorias.js"]
    assets_js_admin_conta_js["admin/conta.js"]
    assets_js_admin_home_js["admin/home.js"]
    assets_js_admin_loja_js["admin/loja.js"]
    assets_js_admin_produtos_js["admin/produtos.js"]
    assets_js_admin_ui_js["admin/ui.js"]
  end
  subgraph cdn["SDK do Firebase (CDN do Google)"]
    firebase_auth_js["firebase-auth.js"]
    firebase_app_js["firebase-app.js"]
    firebase_firestore_lite_js["firebase-firestore-lite.js"]
  end
  subgraph colecao["Firestore (coleções)"]
    col_admins["admins"]
    col_categorias["categorias"]
    col_slides["slides"]
    col_destaques["destaques"]
    col_configuracoes["configuracoes"]
    col_produtos["produtos"]
  end
  index_html -->|carrega| assets_js_home_js
  html_menu_html -->|carrega| assets_js_menu_js
  html_admin_html -->|carrega| assets_js_admin_js
  assets_js_admin_admins_js --> assets_js_firebase_admin_js
  assets_js_admin_admins_js -.->|lê e escreve| col_admins
  assets_js_admin_categorias_js -.->|lê e escreve| col_categorias
  assets_js_admin_conta_js --> assets_js_firebase_admin_js
  assets_js_admin_home_js --> assets_js_image_js
  assets_js_admin_home_js --> assets_js_seed_data_js
  assets_js_admin_home_js -.->|lê e escreve| col_slides
  assets_js_admin_home_js -.->|lê e escreve| col_destaques
  assets_js_admin_home_js -.->|lê e escreve| col_configuracoes
  assets_js_admin_loja_js --> assets_js_carrinho_js
  assets_js_admin_loja_js -.->|lê e escreve| col_configuracoes
  assets_js_admin_produtos_js --> assets_js_image_js
  assets_js_admin_produtos_js --> assets_js_seed_data_js
  assets_js_admin_produtos_js -.->|escreve| col_categorias
  assets_js_admin_produtos_js -.->|lê e escreve| col_produtos
  assets_js_admin_js --> assets_js_firebase_admin_js
  assets_js_admin_js --> assets_js_admin_admins_js
  assets_js_admin_js --> assets_js_admin_home_js
  assets_js_admin_js --> assets_js_admin_categorias_js
  assets_js_admin_js --> assets_js_admin_conta_js
  assets_js_admin_js --> assets_js_admin_loja_js
  assets_js_admin_js --> assets_js_admin_produtos_js
  assets_js_admin_js -.->|lê| col_categorias
  assets_js_admin_js -.->|lê| col_produtos
  assets_js_admin_js -.->|lê| col_admins
  assets_js_carrinho_ui_js --> assets_js_carrinho_js
  assets_js_firebase_admin_js --> firebase_auth_js
  assets_js_firebase_config_js --> firebase_app_js
  assets_js_firebase_config_js --> firebase_firestore_lite_js
  assets_js_home_js -.->|lê| col_slides
  assets_js_home_js -.->|lê| col_destaques
  assets_js_home_js -.->|lê| col_configuracoes
  assets_js_menu_js --> assets_js_carrinho_js
  assets_js_menu_js --> assets_js_carrinho_ui_js
  assets_js_menu_js -.->|lê| col_configuracoes
  assets_js_menu_js -.->|lê| col_categorias
  assets_js_menu_js -.->|lê| col_produtos
```

> `utils.js`, `firebase-config.js` e `admin/ui.js` são usados por quase todos os módulos; as setas para eles foram omitidas para o desenho ficar legível.

### O que acontece quando alguém abre o cardápio

```mermaid
sequenceDiagram
    actor V as Visitante
    participant M as menu.html + menu.js
    participant F as Firestore
    participant R as Regras (firestore.rules)

    V->>M: abre html/menu.html
    M->>F: lê categorias e produtos ativos
    F->>R: "este visitante pode ler?"
    R-->>F: sim (leitura é pública)
    F-->>M: documentos
    M-->>V: desenha as abas e os cards
    V->>M: clica em uma categoria
    M-->>V: filtra na própria página (sem novas leituras)
```

### O que acontece quando o administrador cadastra um produto

```mermaid
sequenceDiagram
    actor A as Administrador
    participant P as admin.html + admin.js
    participant U as Authentication
    participant F as Firestore
    participant R as Regras (firestore.rules)

    A->>P: e-mail e senha
    P->>U: faz login
    U-->>P: usuário com UID
    P->>F: existe admins/UID?
    F-->>P: sim, mostra o painel
    A->>P: preenche e salva o produto
    P->>P: valida os campos (nome, preço, imagem...)
    P->>F: grava produtos/slug-do-nome
    F->>R: "é admin? o formato está correto?"
    R-->>F: sim
    F-->>P: salvo, e o produto aparece no cardápio
```

### O que acontece quando um cliente faz um pedido

```mermaid
sequenceDiagram
    actor C as Cliente
    participant M as menu.html + carrinho
    participant F as Firestore
    participant W as WhatsApp da loja

    C->>M: toca em "Adicionar ao Carrinho"
    M->>M: guarda só id e quantidade (no navegador)
    C->>M: abre o carrinho, ajusta ou remove itens
    M->>F: (já lido) preços, nomes e fotos do banco
    C->>M: preenche nome, telefone, endereço e pagamento
    M->>M: valida e monta a mensagem do pedido
    C->>W: toca em "Enviar pedido pelo WhatsApp" (link wa.me)
    W-->>C: conversa aberta com o pedido pronto para enviar
```

### Modelo de dados (Firestore)

| Coleção | ID do documento | Campos | Quem lê | Quem escreve |
| --- | --- | --- | --- | --- |
| `produtos` | slug do nome (ex.: `smoky-rings`) | `nome` (até 40), `descricao` (até 160), `precoCentavos`, `categorias` (lista), `imagem`, `ordem`, `ativo`, `destaque`, `criadoEm`, `atualizadoEm` | todos | só admin |
| `categorias` | ex.: `classicos` | `nome`, `ordem`, `ativo`, `criadoEm` | todos | só admin |
| `slides` | gerado (ex.: `slide-lx3k-ab12`) | `imagem`, `ordem`, `criadoEm`, `atualizadoEm` | todos | só admin |
| `destaques` | gerado | `titulo` (até 40), `descricao` (até 120), `imagem`, `produtoId` (opcional), `ordem`, `ativo`, `criadoEm`, `atualizadoEm` | todos | só admin |
| `configuracoes` | `loja` e `home` | `loja`: `whatsapp` (só números, com 55), `pagamentos` (lista), `linkPagamento` (opcional, https). `home`: `carrossel` (de 1 a 6 frases) | todos (o site precisa) | só admin |
| `admins` | UID do usuário | `email`, `criadoEm`, `criadoPor` | o próprio usuário; admins leem a lista | só admin cria, edita (**só o e-mail muda**) e apaga (nunca a si mesmo) |

Detalhes importantes:

- **`precoCentavos` é um número inteiro.** R$ 42,90 vira `4290`. Assim nunca há erro de arredondamento ao somar preços.
- **`imagem` guarda a foto do produto de uma de duas formas:** (1) a foto enviada pelo painel, gravada **como texto** (começa com `data:image/webp;base64,`), ou (2) um caminho dentro do site, começando com `assets/img/` (é o caso dos 5 produtos iniciais). O cardápio entende as duas.
- **`ativo: false`** esconde o produto do cardápio sem apagar.

---

## 3. Configurar o Firebase, passo a passo

Você vai usar o [Console do Firebase](https://console.firebase.google.com) com sua conta Google. Se algum nome de menu estiver um pouco diferente na sua tela, procure pelo nome em português ou inglês: o Console muda de lugar, mas os nomes costumam ser os mesmos.

### Passo 1: criar o projeto

1. Clique em **Criar um projeto** (ou *Add project*).
2. Dê um nome (ex.: `burgur`).
3. O Google Analytics é opcional. Pode **desativar**: este site não usa.
4. Clique em **Criar projeto** e aguarde.

### Passo 2: registrar o app Web e copiar a configuração

1. Na tela inicial do projeto, clique no ícone **`</>`** (Web).
2. Dê um apelido (ex.: `burgur-web`). **Não** precisa marcar Firebase Hosting agora.
3. Clique em **Registrar app**. Vai aparecer um bloco `const firebaseConfig = { ... }`.
4. Abra `assets/js/firebase-config.js` e **substitua os valores** do objeto `firebaseConfig` pelos que você copiou (mantenha o `export const firebaseConfig = { ... }` e apague a linha `measurementId`, se aparecer).

> Essa configuração **não é segredo**. Ela é enviada ao navegador de todo visitante em qualquer site Firebase. Quem protege seus dados são as **regras** (Passo 4) e o **login** (Passo 5 a 8). Veja a seção [Segurança](#7-segurança).

### Passo 3: criar o banco de dados (Firestore)

1. No menu lateral: **Criação (Build) → Firestore Database → Criar banco de dados**.
2. Se perguntar a edição, escolha **Standard**.
3. Escolha o local **`southamerica-east1` (São Paulo)**. **Não dá para mudar depois.**
4. Escolha **Iniciar no modo de produção** e clique em **Criar**.

### Passo 4: publicar as regras de segurança

1. Dentro do Firestore, abra a aba **Regras**.
2. Apague tudo o que está lá.
3. Abra o arquivo `firestore.rules` deste projeto, copie o conteúdo e cole.
4. Clique em **Publicar**. Se houver erro de sintaxe, o Console mostra a linha.

Testar antes de confiar (recomendado): na aba Regras, abra o **Playground de regras** (*Rules Playground*) e simule:

| Simulação | Resultado esperado |
| --- | --- |
| `get` em `/produtos/qualquer-id`, **sem** autenticação | permitido |
| `create` em `/produtos/teste`, **sem** autenticação | **negado** |
| `get` em `/admins/qualquer-uid`, sem autenticação | **negado** |

### Passo 5: ativar o login por e-mail e senha

1. Menu lateral: **Criação → Authentication → Vamos começar**.
2. Aba **Método de login → E-mail/senha**.
3. Ative a **primeira** opção (E-mail/senha). Não precisa do "link por e-mail".
4. **Salvar**.

### Passo 6: criar o usuário administrador

1. Em Authentication, aba **Usuários → Adicionar usuário**.
2. Informe o seu e-mail e uma **senha forte** (14 caracteres ou mais; use um gerenciador de senhas).
3. Depois de criado, **copie o UID** do usuário (coluna "UID do usuário"). Você vai usar no Passo 8.

### Passo 7: bloquear a criação de contas por estranhos

Por padrão, qualquer pessoa que conheça a configuração do seu app consegue criar uma conta no seu projeto. Isso precisa ser desligado:

1. Authentication → aba **Configurações**.
2. Em **Ações do usuário**, **desmarque** a opção de **criar contas** (*Enable create (sign-up)*).
3. Salve.

Você continua podendo criar usuários pelo Console (Passo 6). Só os visitantes é que não conseguem mais se cadastrar.

> **Deixe sempre desligado.** O painel **não cria contas**: novas contas só nascem pelo Console (Passo 6). O painel apenas dá, edita ou tira o poder de administrador de contas que já existem.

### Passo 8: dar poder de administrador ao seu usuário

Ter login **não** basta para escrever no banco: o usuário também precisa estar na lista de admins.

1. Firestore Database → aba **Dados** → **Iniciar coleção**.
2. ID da coleção: `admins`.
3. ID do documento: **cole o UID** que você copiou no Passo 6.
4. Adicione um campo `email` (tipo *string*) com o seu e-mail e **Salvar**.

Pronto: as regras agora reconhecem você como administrador. Para ter mais administradores depois: crie a conta no Console (Passo 6) e dê o poder pela aba **Administradores** do painel (seção 5).

---

## 4. Rodar no seu computador

1. Abra a pasta do projeto no **VS Code**.
2. Instale a extensão **Live Server**.
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server** (a porta está definida como 5501 no `.vscode/settings.json`).
4. Acesse:
   - Site: `http://localhost:5501/`
   - Cardápio: `http://localhost:5501/html/menu.html`
   - Painel: `http://localhost:5501/html/admin.html`

> **Não abra os arquivos clicando duas vezes** (endereço `file://...`). Os módulos JavaScript só funcionam por um servidor, como o Live Server.

---

## 5. Usar o painel do administrador

1. Abra `http://localhost:5501/html/admin.html` e entre com o e-mail e a senha do Passo 6.
2. Se aparecer **"Este usuário ainda não é administrador"**, volte ao Passo 8 (o UID aparece na tela para você copiar).
3. O painel tem 5 abas: **Produtos**, **Categorias**, **Loja**, **Minha conta** e **Administradores**. O botão **Ver cardápio**, no topo, abre a página pública.
4. **Primeira vez:** na aba Produtos o banco está vazio e aparece o botão **Importar menu inicial**. Clique nele para criar as 7 categorias e os 5 produtos de exemplo. (O botão some depois que há dados.)

### Aba Produtos

### Cadastrar um produto novo (com upload da foto)

No painel, preencha **Novo produto**:

| Campo | O que colocar | Exemplo |
| --- | --- | --- |
| Nome | até 40 caracteres. Vira o ID do produto | `X-Burger Duplo` |
| Descrição | ingredientes, até 160 caracteres | `Pão brioche, 2 carnes, cheddar e bacon.` |
| Preço (R$) | com vírgula ou ponto | `39,90` |
| Ordem no menu | número. Menor aparece primeiro | `6` |
| Foto do produto | clique em **Escolher arquivo** e selecione a foto no seu computador ou celular | `x-burger.jpg` |
| Categorias | marque pelo menos uma | Clássicos |
| Ativo | desmarque para esconder do cardápio | marcado |
| Destaque | reservado para a página inicial | desmarcado |

Clique em **Salvar produto**. O botão **Ver cardápio**, no topo do painel, abre a página do cardápio, onde o produto já aparece.

### Como a foto é tratada (você não precisa editar nada antes)

Ao escolher o arquivo, o painel faz tudo sozinho, no seu navegador, e mostra uma **prévia**:

1. aceita **JPG, PNG ou WebP** de até 15 MB (arquivos de outro tipo são recusados);
2. **corta no centro em quadrado**, para todos os cards ficarem com a mesma foto;
3. **reduz para no máximo 640 × 640 px** e converte para WebP (ou JPEG, se o navegador não suportar);
4. comprime até caber em cerca de 110 KB. Uma foto de 900 KB costuma ficar com 50 a 90 KB.

Dicas: use fotos com o prato no **centro** (o recorte tira as bordas) e, no iPhone, prefira o formato "Mais compatível" ou exporte como JPG (o formato HEIC não é aceito).

### Onde ficam as fotos (e os limites)

A foto é gravada **dentro do próprio produto**, no Firestore. Foi a escolha para funcionar **no plano gratuito, sem cartão**, porque o Firebase Storage (a opção "padrão" para arquivos) exige o plano pago em projetos novos.

| Vantagem | Limite |
| --- | --- |
| grátis, sem configurar mais nada, 1 leitura por produto | cada foto pesa 50 a 110 KB e vem junto com o cardápio: com 30 produtos o cardápio baixa uns 2 a 3 MB |
| a foto some junto quando você exclui o produto | o navegador não guarda a foto em cache separado, como faria com um arquivo |

Para um cardápio de até uns 30 a 40 itens funciona bem. Se o cardápio crescer muito, o caminho é migrar para o **Firebase Storage** (plano Blaze) ou outro serviço de imagens, guardando só o endereço da foto no campo `imagem`.

### Como ficam os cards do cardápio

Todos os cards seguem o mesmo molde, não importa o tamanho do texto: **foto quadrada → nome → preço → descrição → botão**. Em cada linha da grade os cards têm a mesma altura e o botão fica sempre alinhado embaixo. A grade se adapta sozinha à largura da tela: 1 coluna no celular, 2 no tablet e até 4 no computador.

### Editar, esconder e excluir

- **Editar:** botão *Editar* na tabela. O nome fica travado (ele é o ID do produto). Para renomear, crie um novo e exclua o antigo.
- **Esconder do cardápio:** clique em *Ativo/Inativo*. Não apaga nada.
- **Excluir:** botão *Excluir* (pede confirmação e **não dá para desfazer**).

### Aba Categorias

Crie, renomeie e reordene as abas do cardápio (Clássicos, Veganos...).

- **Nova categoria:** nome (até 40 caracteres) e ordem. O ID é gerado do nome.
- **Editar:** troca nome e ordem. O ID não muda, então os produtos continuam ligados.
- **Ativa/Inativa:** categoria inativa **some das abas do cardápio** (os produtos continuam existindo).
- **Excluir:** só é permitido se nenhum produto usa a categoria. A tabela mostra quantos produtos cada categoria tem.

### Aba Loja (pedidos e pagamento)

Aqui você define o que o carrinho usa (detalhes na [seção 6](#6-carrinho-pedidos-e-pagamento)):

- **WhatsApp que recebe os pedidos:** com DDD, por exemplo `(27) 99999-8888`. Sem isso o botão de enviar o pedido fica desativado.
- **Formas de pagamento:** a lista que aparece para o cliente escolher (até 8). Adicione com o botão ou Enter e remova no ×.
- **Link de pagamento online (opcional):** se preencher, aparece o botão "Pagar online" no carrinho.

### Aba Minha conta

- **Trocar e-mail:** informe o novo e-mail e a **senha atual**. Enviamos um link de confirmação para o novo endereço e o e-mail só muda depois que você clicar nele.
- **Trocar senha:** senha atual + nova senha (mínimo de **12 caracteres**) + confirmação.

Por segurança, o Firebase exige que a pessoa tenha entrado há pouco tempo. Se aparecer um aviso pedindo isso, saia do painel, entre de novo e repita.

### Aba Página inicial

Controla o que aparece na `index.html`: os **slides**, as **frases do carrossel** e os **cards de destaque**.

> Enquanto você não cadastrar nada aqui, a página inicial continua mostrando o conteúdo fixo que já está no `index.html`. Na primeira vez, clique em **Importar conteúdo atual do site** para trazer esse conteúdo para o painel e poder editá-lo.

**Slides** (a faixa de imagens que corre no topo, sem pausar):

- **Adicionar slides:** escolha uma ou várias fotos de uma vez. Cada uma é cortada em retrato (5:7) e comprimida. Máximo de 12.
- **◀ ▶:** muda a posição. **Trocar:** troca a foto mantendo a posição. **Remover:** apaga o slide.
- Se tiver poucos slides, a faixa repete as fotos para continuar preenchendo a tela. Se você remover **todos**, a página volta a mostrar os slides fixos do `index.html`.

**Carrossel de frases** (as letras grandes que correm no meio da página): adicione até 6 frases de até 80 caracteres, remova no × e clique em **Salvar frases**.

**Cards de destaque** (os cards grandes com foto, título, descrição e o link "pedir online"):

- Informe **título** (até 40), **descrição** (até 120), **foto** (cortada em retrato 7:8), **ordem** e se está **ativo**.
- **Ao clicar em "pedir online":** escolha *Adicionar "[produto]" ao carrinho*, e o visitante cai direto no cardápio **com o produto já no carrinho e o carrinho aberto**; ou *Só abrir o cardápio*.
- Se desativar todos os cards, a seção some da página.

### Aba Administradores

Lista quem pode mexer no site. Seu próprio usuário aparece com "(você)" e **não pode ser removido por você mesmo** (isso evita ficar sem admin).

**O painel não cria contas.** Ele só gerencia o poder de administrador de contas que já existem:

- **Novo administrador:** crie a conta no Console (Authentication → Usuários → Adicionar usuário) e copie o **UID** dela. No painel, informe o e-mail e o UID. Outro jeito de achar o UID: a pessoa entra uma vez no painel e a tela "ainda não é administrador" mostra o UID dela.
- **Editar:** muda o e-mail que aparece na lista (é só um rótulo, o login continua o mesmo). O UID não muda.
- **Enviar link de senha:** manda para o e-mail do admin um link para redefinir a senha.
- **Remover:** tira o poder de admin (a conta continua existindo, mas sem acesso ao painel).

> **Cuidado:** qualquer administrador pode adicionar, editar e remover outros. Dê o acesso só a quem você confia. Se um dia perder o acesso de todos os admins, crie o documento `admins/UID` pelo Console (Passo 8).

### Cadastro manual pelo Console (alternativa)

Funciona, mas é fácil errar. Em Firestore → Dados → `produtos` → *Adicionar documento*, com os campos da tabela do [modelo de dados](#modelo-de-dados-firestore). `precoCentavos` e `ordem` precisam ser tipo **number** (inteiro), `categorias` do tipo **array** e `ativo` do tipo **boolean**. Pelo Console as regras não são aplicadas, então confira com cuidado.

---

## 6. Carrinho, pedidos e pagamento

### Como o cliente faz o pedido

1. No cardápio, toca em **Adicionar ao Carrinho** (o botão confirma com "Adicionado!"). Aparece um botão flutuante com a quantidade e o total.
2. Abre o carrinho: vê os itens com foto, ajusta a quantidade com **− e +**, e pode **remover um item específico** ou **esvaziar** o carrinho.
3. Preenche **nome, telefone, endereço e forma de pagamento** (as formas vêm da aba Loja).
4. Toca em **Enviar pedido pelo WhatsApp**. O WhatsApp abre com a mensagem pronta; o cliente só precisa tocar em enviar.

O carrinho fica salvo no aparelho do cliente: se ele fechar a página e voltar, os itens continuam. Produtos que você desativar ou excluir saem do carrinho sozinhos. Há limite de 20 unidades por produto e 30 produtos diferentes.

### Links que já abrem o carrinho

O botão "pedir online" dos cards da página inicial usa estes endereços, e você pode usá-los em qualquer lugar (Instagram, WhatsApp, QR code):

| Endereço | O que faz |
| --- | --- |
| `html/menu.html?add=smoky-rings` | coloca **1 unidade** do produto no carrinho e abre o carrinho (o texto depois de `add=` é o ID do produto, que aparece na tabela de produtos do painel) |
| `html/menu.html?carrinho=1` | só abre o carrinho |

O ID é conferido contra os produtos **ativos** do banco; se não existir, o link só abre o cardápio normalmente. Depois de usar, o endereço é limpo, então atualizar a página **não** adiciona outra unidade.

### O que chega no seu WhatsApp

```text
*Novo pedido - BURGUR*

*Itens*
2x Smoky Rings - R$ 85,80
1x Grain House - R$ 36,90

*Total: R$ 122,70*

*Cliente*
Nome: Maria Silva
Telefone: (27) 99999-8888
Endereço: Rua das Flores, 123, Centro
Pagamento: PIX
```

### Configurar (aba Loja)

1. Preencha o **WhatsApp** da loja. Sem ele o botão de enviar o pedido não funciona (o carrinho avisa o cliente).
2. Ajuste as **formas de pagamento**. Se você não configurar nada, o carrinho usa: PIX, Cartão de crédito, Cartão de débito e Dinheiro.
3. (Opcional) Cole um **link de pagamento online**.

### Pagamento online

**Opção A, já pronta: link de pagamento.** Crie um link de pagamento no painel do seu provedor (Mercado Pago, InfinitePay, PagSeguro, Stripe Payment Links, etc.) e cole na aba Loja. Se o seu provedor aceita o valor pelo endereço, use `{total}` (ex.: `87.80`) ou `{total_centavos}` (ex.: `8780`), por exemplo `https://provedor.com/pagar?valor={total}`. Só endereços **https** são aceitos. O botão "Pagar online" aparece no carrinho; depois o cliente envia o pedido pelo WhatsApp.

**Opção B, API de pagamento de verdade (Pix dinâmico, cartão, checkout):** isso **precisa de código no servidor**, porque as chaves secretas do provedor não podem ficar no site. O caminho recomendado:

1. Crie uma função no servidor (Cloud Functions do Firebase, que exige o plano Blaze, ou Vercel/Netlify/Cloudflare Functions).
2. Ela recebe os itens (`id` e quantidade), **lê os preços no Firestore** (nunca confie no total que vem do navegador), cria a cobrança na API do provedor e devolve o endereço de pagamento.
3. No site, troque o endereço do botão "Pagar online" por uma chamada a essa função. O ponto exato é a variável `pagamentoUrl` em `assets/js/carrinho-ui.js`.
4. Configure o *webhook* do provedor para confirmar o pagamento no servidor.

Essa parte **não está incluída**, porque depende do provedor que você escolher.

### Limites do pedido por WhatsApp

- **O pedido não é gravado no Firebase.** Os dados do cliente (nome, telefone, endereço) ficam só no aparelho dele e vão direto para o WhatsApp. Isso evita guardar dados pessoais (LGPD), mas também significa que **não existe histórico de pedidos no painel**: o histórico é a sua conversa do WhatsApp.
- O total mostrado é calculado no navegador a partir dos preços do banco. Quem mexer no código da página poderia enviar um texto diferente. Para pedidos por WhatsApp isso não é problema, porque **você confere o pedido antes de preparar**.
- Telefone e endereço são validados no formato (telefone brasileiro com DDD), mas não é possível confirmar que existem.

---

## 7. Segurança

### O que já está protegido neste código

| Proteção | Onde | O que evita |
| --- | --- | --- |
| **Bloqueio por padrão** | `firestore.rules` | qualquer coleção não listada fica inacessível |
| **Escrita só para admin** | `firestore.rules` (`isAdmin()`) | visitante ou usuário comum alterar o cardápio |
| **Só admin cria admin** | regras `admins` | alguém se promover a administrador; o `criadoPor` precisa ser quem está logado |
| **Ninguém edita nem se apaga** | regras `admins` | trocar o e-mail de um admin às escondidas, ou remover a si mesmo e ficar sem acesso |
| **Config da loja validada** | `configValida()` nas regras | WhatsApp fora do formato, link de pagamento sem https, lista de pagamentos vazia ou gigante |
| **Troca de e-mail e senha com senha atual** | `conta.js` | alguém com o painel aberto no seu computador trocar sua senha sem saber a atual |
| **O painel não cria contas** | `firebase-admin.js` (não existe função de criar usuário) | cadastrar usuários por engano ou abuso; contas novas só pelo Console |
| **Admin edita só o e-mail de outro admin** | regras `admins` (`adminEditValido`) | trocar `criadoPor` ou outros campos, ou se auto-promover trocando o UID |
| **Fotos da página inicial validadas** | `image.js` + regras `slides`/`destaques` | SVG, imagem de outro site, foto gigante ou campo extra nos slides e cards |
| **Link `?add=` conferido** | `menu.js` | alguém forjar um ID para pôr coisa estranha no carrinho: só produtos ativos do banco entram |
| **Mensagem do WhatsApp higienizada** | `carrinho.js` (`limparTexto`) | cliente digitar quebras de linha ou `*` para forjar linhas como um "Total" falso |
| **Link de pagamento só https** | `carrinho.js` + regras | `javascript:` ou endereços sem criptografia no botão "Pagar online" |
| **Dados do cliente não são gravados** | `carrinho-ui.js` | vazamento de nome, telefone e endereço pelo banco |
| **Validação de formato no servidor** | `produtoValido()` nas regras | preço negativo, foto fora do padrão, nome ou descrição enormes, campos extras, lixo no banco (vale até para o admin) |
| **Validação no formulário** | `admin.js` (`lerForm`) | erros antes de chegar ao banco |
| **Upload validado** | `image.js` + `firestore.rules` | arquivo que não é imagem, foto gigante ou SVG com código: só entram JPG, PNG e WebP, recomprimidos no navegador; as regras só aceitam texto `data:image/webp` ou `jpeg` de até 200 mil caracteres |
| **Foto sempre da lista permitida** | `utils.js` (`imagemSrc`) | o cardápio nunca carrega foto de endereço externo, mesmo que alguém grave um no banco |
| **Sem XSS** | `utils.js` (`el`) usa só `textContent` | nome ou descrição com código HTML/JS rodando na página |
| **Preço em centavos inteiros** | `utils.js` | erros de arredondamento |
| **Painel sem indexação** | `admin.html` (`noindex`) | aparecer no Google |
| **Cabeçalhos de segurança** | `firebase.json` | clickjacking, sniffing de tipo de arquivo |

### O que VOCÊ precisa fazer (checklist)

- [ ] **Passo 7 feito:** criação de contas desativada. *Sem isso, qualquer pessoa cria uma conta no seu projeto.* (Mesmo assim ela não escreveria no cardápio, porque não está em `admins`, mas o ideal é fechar a porta.) O painel nunca precisa que ela seja ligada.
- [ ] **Senha forte** no usuário admin e verificação em duas etapas na sua conta Google.
- [ ] **Restringir a chave de API por site** (abaixo).
- [ ] **Regras publicadas** e testadas no Playground (Passo 4).
- [ ] **Alerta de orçamento** (abaixo).
- [ ] **Nunca** colocar no site (nem no GitHub): chave de conta de serviço (arquivo `.json` do Admin SDK), senhas ou tokens. A configuração Web do Passo 2 é a única que pode ficar no código.

### Restringir a chave de API por site

A chave de API só *identifica* o projeto (não autoriza nada sozinha), mas vale impedir o uso a partir de outros sites:

1. Abra o [Google Cloud Console](https://console.cloud.google.com/apis/credentials) no **mesmo projeto**.
2. Em **Credenciais**, abra a chave criada pelo Firebase (algo como *Browser key*).
3. **Restrições de aplicativo → Sites (referenciadores HTTP)** e adicione:
   - `http://localhost:5501/*`
   - `http://127.0.0.1:5501/*`
   - `https://SEU-DOMINIO.com/*` e `https://SEU-PROJETO.web.app/*` (quando publicar)
4. Salve. Se algo parar de funcionar, confira se o endereço que você usa está na lista.

### Alerta de orçamento e limites

Leituras do cardápio são públicas, então um robô poderia gerar muitas leituras. No plano gratuito (Spark) existe uma cota diária; se ela acabar, o cardápio para de carregar até o dia seguinte. No plano pago (Blaze) o excesso é cobrado. Em qualquer caso, configure um alerta em **Google Cloud → Faturamento → Orçamentos e alertas**.

### Nível seguinte (opcional): App Check

O **App Check** faz o Firestore recusar chamadas que não vêm do seu site de verdade. Passos resumidos: ative o App Check no Console, registre seu app com **reCAPTCHA v3** e acrescente em `firebase-config.js`, logo depois do `initializeApp`:

```js
import { initializeAppCheck, ReCaptchaV3Provider }
    from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";

initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider("SUA_CHAVE_PUBLICA_DO_RECAPTCHA"),
    isTokenAutoRefreshEnabled: true
});
```

Observe o painel do App Check por alguns dias **antes** de ativar a *aplicação obrigatória* (enforcement), senão você pode bloquear visitantes legítimos.

### Limites desta versão (seja honesto com você mesmo)

- **Os pedidos não passam pelo seu servidor.** Eles saem do navegador direto para o WhatsApp (seção 6). Se um dia gravar pedidos no banco ou cobrar online, **não confie no preço enviado pelo navegador**: recalcule o total no servidor (Cloud Functions).
- O número de WhatsApp da loja fica visível para quem abre o site (é preciso para o cliente enviar o pedido).
- Qualquer administrador pode adicionar, editar e remover outros administradores.
- As fotos dos slides e dos cards ficam dentro do Firestore (cerca de 50 a 110 KB cada). A página inicial baixa tudo isso a cada visita: com 12 slides e alguns cards são uns 1 a 2 MB. Se ficar pesado, use menos slides.
- Quem tiver a senha do admin altera o cardápio. Use senha única e não a compartilhe.
- As fotos ficam dentro do Firestore (veja [Onde ficam as fotos](#onde-ficam-as-fotos-e-os-limites)). Isso é ótimo para começar de graça, mas não escala para centenas de produtos.

---

## 8. Publicar o site (opcional)

Qualquer hospedagem de arquivos estáticos serve (Firebase Hosting, Netlify, GitHub Pages...). Com o **Firebase Hosting**, que já vem configurado em `firebase.json`:

```bash
npm install -g firebase-tools     # uma vez
firebase login
firebase use --add                # escolha o seu projeto
firebase deploy                   # publica o site e as regras
```

Depois de publicar, **adicione o endereço novo** (`https://SEU-PROJETO.web.app`) na restrição da chave de API (seção 7). Para publicar só as regras: `firebase deploy --only firestore:rules`.

---

## 9. Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Página em branco, erro de módulo no console | abriu o arquivo direto (`file://`) | use o Live Server |
| Cardápio mostra "Não foi possível carregar o menu" | regras não publicadas, banco não criado ou config errada | refaça os Passos 2 a 4 e veja o erro no console (F12) |
| Cardápio mostra "Em breve por aqui" em todas as abas | banco vazio ou todos os produtos inativos | entre no painel e importe ou ative produtos |
| Login diz "E-mail ou senha inválidos" | usuário não existe ou senha errada | confira no Authentication → Usuários |
| Entrei, mas aparece "ainda não é administrador" | falta o documento `admins/UID` | Passo 8 (use o UID mostrado na tela) |
| "Sem permissão" ao salvar | regras não publicadas, ou campo fora do formato | republique `firestore.rules` e confira os campos |
| Foto de produto antigo quebrada | o arquivo não está em `assets/img/...` | confira se a foto está na pasta, com o mesmo nome (maiúsculas contam) |
| "Formato não aceito" ao escolher a foto | arquivo HEIC, GIF, SVG ou outro tipo | exporte como JPG, PNG ou WebP |
| "Essa foto ficou pesada demais" | foto com muitos detalhes que não comprime o bastante | escolha outra ou diminua a imagem antes |
| "Não consegui abrir essa foto" | arquivo corrompido | abra e salve de novo em JPG |
| Erro 403 / "referer not allowed" | restrição da chave de API sem o seu endereço | adicione o endereço (seção 7) |
| `permission-denied` ao importar o menu inicial | usuário não é admin | Passo 8 |
| Botão "Enviar pedido pelo WhatsApp" cinza e aviso "não configurou o WhatsApp" | falta o número na aba Loja | preencha o WhatsApp e salve |
| Clico em enviar o pedido e aparecem avisos em vermelho | algum dado do cliente está vazio ou fora do formato | corrija o campo indicado (telefone precisa de DDD) |
| O botão "Pagar online" não aparece | link vazio, sem `https://` ou carrinho vazio | revise o link na aba Loja |
| A página inicial mostra imagens/textos antigos | nada foi cadastrado na aba Página inicial (ou todos os slides foram removidos) | cadastre na aba ou use "Importar conteúdo atual do site" |
| Durante 1 segundo a página inicial fica "apagada" | ela espera o banco responder para não piscar | é normal; se o banco falhar, o conteúdo fixo aparece em 3 segundos |
| "pedir online" só abre o cardápio, sem carrinho | o card não tem produto ligado, ou o produto está inativo | edite o card e escolha o produto em "Ao clicar em pedir online" |
| Importar conteúdo avisa de 2 slides que ficaram de fora | nome de arquivo com caractere especial (como "…") | renomeie o arquivo e envie pelo painel |
| Novo admin: o painel diz que o UID é inválido | UID copiado incompleto | copie o UID inteiro no Console (Authentication → Usuários) |
| Trocar e-mail/senha pede para entrar de novo | o Firebase exige login recente | saia do painel, entre e repita |
| A categoria sumiu do cardápio | ela está **Inativa** na aba Categorias | clique em Inativa para reativar |

---

## Convenções do código

- Textos que vêm do banco entram na página **só** com `textContent` (função `el()` em `utils.js`). Nunca use `innerHTML` com dados do banco.
- Todo valor do campo `imagem` passa por `imagemSrc()` (`utils.js`) antes de virar `<img src>`.
- As regras do carrinho (totais, validação, texto do WhatsApp) ficam em `carrinho.js`, **sem nada de tela**. A tela fica em `carrinho-ui.js`. Mexa em preço e mensagem no primeiro, em botões e layout no segundo.
- A página inicial é montada por `home.js`: ele só **substitui** o conteúdo fixo se houver dados no banco. O conteúdo fixo do `index.html` é o plano B.
- Cada aba do painel tem seu arquivo em `assets/js/admin/`. Para criar uma aba nova: um painel no `admin.html`, um módulo novo e uma linha em `ABAS` no `admin.js`.
- A versão do SDK do Firebase (`13.4.0`) aparece em `firebase-config.js` (3 vezes) e em `firebase-admin.js` (1 vez). Para atualizar, troque nos 4 lugares.
- O Firestore usado é o **Lite** (menor e mais rápido de carregar). Se um dia precisar de atualização em tempo real (`onSnapshot`), troque o import por `firebase-firestore.js`.
