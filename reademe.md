# BURGUR

Site da hamburgueria **BURGUR**: página inicial, cardápio que lê os produtos de um banco de dados (Firebase Firestore) e um painel de administração protegido por login para cadastrar, editar, ativar e excluir produtos.

Feito só com HTML, CSS e JavaScript puro. **Não precisa de Node, npm ou instalação nenhuma** para rodar.

---

## Sumário

1. [Estrutura de pastas](#1-estrutura-de-pastas)
2. [Como o código funciona](#2-como-o-código-funciona)
3. [Configurar o Firebase, passo a passo](#3-configurar-o-firebase-passo-a-passo)
4. [Rodar no seu computador](#4-rodar-no-seu-computador)
5. [Cadastrar e gerenciar produtos](#5-cadastrar-e-gerenciar-produtos)
6. [Segurança: o que já está protegido e o que fazer](#6-segurança)
7. [Publicar o site (opcional)](#7-publicar-o-site-opcional)
8. [Problemas comuns](#8-problemas-comuns)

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
│   │   ├── admin.js            painel: login + cadastro de produtos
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
  subgraph js["Módulos JavaScript (assets/js)"]
    assets_js_admin_js["assets/js/admin.js"]
    assets_js_firebase_admin_js["assets/js/firebase-admin.js"]
    assets_js_firebase_config_js["assets/js/firebase-config.js"]
    assets_js_image_js["assets/js/image.js"]
    assets_js_menu_js["assets/js/menu.js"]
    assets_js_seed_data_js["assets/js/seed-data.js"]
    assets_js_utils_js["assets/js/utils.js"]
  end
  subgraph cdn["SDK do Firebase (CDN do Google)"]
    firebase_auth_js["firebase-auth.js"]
    firebase_app_js["firebase-app.js"]
    firebase_firestore_lite_js["firebase-firestore-lite.js"]
  end
  subgraph colecao["Firestore (coleções)"]
    col_admins["admins"]
    col_categorias["categorias"]
    col_produtos["produtos"]
  end
  html_menu_html -->|carrega| assets_js_menu_js
  html_admin_html -->|carrega| assets_js_admin_js
  assets_js_admin_js -->|importa| assets_js_firebase_admin_js
  assets_js_admin_js -->|importa| assets_js_firebase_config_js
  assets_js_admin_js -->|importa| assets_js_seed_data_js
  assets_js_admin_js -->|importa| assets_js_image_js
  assets_js_admin_js -->|importa| assets_js_utils_js
  assets_js_admin_js -.->|lê| col_admins
  assets_js_admin_js -.->|lê e escreve| col_categorias
  assets_js_admin_js -.->|lê e escreve| col_produtos
  assets_js_firebase_admin_js -->|importa| firebase_auth_js
  assets_js_firebase_admin_js -->|importa| assets_js_firebase_config_js
  assets_js_firebase_config_js -->|importa| firebase_app_js
  assets_js_firebase_config_js -->|importa| firebase_firestore_lite_js
  assets_js_menu_js -->|importa| assets_js_firebase_config_js
  assets_js_menu_js -->|importa| assets_js_utils_js
  assets_js_menu_js -.->|lê| col_categorias
  assets_js_menu_js -.->|lê| col_produtos
```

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

### Modelo de dados (Firestore)

| Coleção | ID do documento | Campos | Quem lê | Quem escreve |
| --- | --- | --- | --- | --- |
| `produtos` | slug do nome (ex.: `smoky-rings`) | `nome` (até 40), `descricao` (até 160), `precoCentavos`, `categorias` (lista), `imagem`, `ordem`, `ativo`, `destaque`, `criadoEm`, `atualizadoEm` | todos | só admin |
| `categorias` | ex.: `classicos` | `nome`, `ordem`, `ativo`, `criadoEm` | todos | só admin |
| `admins` | UID do usuário | `email` (qualquer campo serve) | só o próprio usuário | **ninguém** pelo site (só pelo Console) |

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

> Essa configuração **não é segredo**. Ela é enviada ao navegador de todo visitante em qualquer site Firebase. Quem protege seus dados são as **regras** (Passo 4) e o **login** (Passo 5 a 8). Veja a seção [Segurança](#6-segurança).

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

### Passo 8: dar poder de administrador ao seu usuário

Ter login **não** basta para escrever no banco: o usuário também precisa estar na lista de admins.

1. Firestore Database → aba **Dados** → **Iniciar coleção**.
2. ID da coleção: `admins`.
3. ID do documento: **cole o UID** que você copiou no Passo 6.
4. Adicione um campo `email` (tipo *string*) com o seu e-mail e **Salvar**.

Pronto: as regras agora reconhecem você como administrador. Para adicionar outro admin no futuro, repita os Passos 6 e 8.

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

## 5. Cadastrar e gerenciar produtos

1. Abra `http://localhost:5501/html/admin.html` e entre com o e-mail e a senha do Passo 6.
2. Se aparecer **"Este usuário ainda não é administrador"**, volte ao Passo 8 (o UID aparece na tela para você copiar).
3. **Primeira vez:** o banco está vazio e aparece o botão **Importar menu inicial**. Clique nele para criar as 7 categorias e os 5 produtos de exemplo. (O botão some depois que há dados.)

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

Clique em **Salvar produto**. Abra o cardápio: ele já aparece.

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

### Cadastro manual pelo Console (alternativa)

Funciona, mas é fácil errar. Em Firestore → Dados → `produtos` → *Adicionar documento*, com os campos da tabela do [modelo de dados](#modelo-de-dados-firestore). `precoCentavos` e `ordem` precisam ser tipo **number** (inteiro), `categorias` do tipo **array** e `ativo` do tipo **boolean**. Pelo Console as regras não são aplicadas, então confira com cuidado.

---

## 6. Segurança

### O que já está protegido neste código

| Proteção | Onde | O que evita |
| --- | --- | --- |
| **Bloqueio por padrão** | `firestore.rules` | qualquer coleção não listada fica inacessível |
| **Escrita só para admin** | `firestore.rules` (`isAdmin()`) | visitante ou usuário comum alterar o cardápio |
| **Admin só pelo Console** | regra `admins`: `allow write: if false` | alguém se promover a administrador |
| **Validação de formato no servidor** | `produtoValido()` nas regras | preço negativo, foto fora do padrão, nome ou descrição enormes, campos extras, lixo no banco (vale até para o admin) |
| **Validação no formulário** | `admin.js` (`lerForm`) | erros antes de chegar ao banco |
| **Upload validado** | `image.js` + `firestore.rules` | arquivo que não é imagem, foto gigante ou SVG com código: só entram JPG, PNG e WebP, recomprimidos no navegador; as regras só aceitam texto `data:image/webp` ou `jpeg` de até 200 mil caracteres |
| **Foto sempre da lista permitida** | `utils.js` (`imagemSrc`) | o cardápio nunca carrega foto de endereço externo, mesmo que alguém grave um no banco |
| **Sem XSS** | `utils.js` (`el`) usa só `textContent` | nome ou descrição com código HTML/JS rodando na página |
| **Preço em centavos inteiros** | `utils.js` | erros de arredondamento |
| **Painel sem indexação** | `admin.html` (`noindex`) | aparecer no Google |
| **Cabeçalhos de segurança** | `firebase.json` | clickjacking, sniffing de tipo de arquivo |

### O que VOCÊ precisa fazer (checklist)

- [ ] **Passo 7 feito:** criação de contas desativada. *Sem isso, qualquer pessoa cria uma conta no seu projeto.* (Mesmo assim ela não escreveria no cardápio, porque não está em `admins`, mas o ideal é fechar a porta.)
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

- **Ainda não existe carrinho nem pedidos.** O botão "Adicionar ao Carrinho" é só visual. Quando criar pedidos, crie regras próprias e **não confie no preço enviado pelo navegador**: recalcule o total no servidor (Cloud Functions) ou confira antes de preparar.
- Quem tiver a senha do admin altera o cardápio. Use senha única e não a compartilhe.
- As fotos ficam dentro do Firestore (veja [Onde ficam as fotos](#onde-ficam-as-fotos-e-os-limites)). Isso é ótimo para começar de graça, mas não escala para centenas de produtos.

---

## 7. Publicar o site (opcional)

Qualquer hospedagem de arquivos estáticos serve (Firebase Hosting, Netlify, GitHub Pages...). Com o **Firebase Hosting**, que já vem configurado em `firebase.json`:

```bash
npm install -g firebase-tools     # uma vez
firebase login
firebase use --add                # escolha o seu projeto
firebase deploy                   # publica o site e as regras
```

Depois de publicar, **adicione o endereço novo** (`https://SEU-PROJETO.web.app`) na restrição da chave de API (seção 6). Para publicar só as regras: `firebase deploy --only firestore:rules`.

---

## 8. Problemas comuns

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
| Erro 403 / "referer not allowed" | restrição da chave de API sem o seu endereço | adicione o endereço (seção 6) |
| `permission-denied` ao importar o menu inicial | usuário não é admin | Passo 8 |

---

## Convenções do código

- Textos que vêm do banco entram na página **só** com `textContent` (função `el()` em `utils.js`). Nunca use `innerHTML` com dados do banco.
- Todo valor do campo `imagem` passa por `imagemSrc()` (`utils.js`) antes de virar `<img src>`.
- A versão do SDK do Firebase (`13.4.0`) aparece em `firebase-config.js` (3 vezes) e em `firebase-admin.js` (1 vez). Para atualizar, troque nos 4 lugares.
- O Firestore usado é o **Lite** (menor e mais rápido de carregar). Se um dia precisar de atualização em tempo real (`onSnapshot`), troque o import por `firebase-firestore.js`.
