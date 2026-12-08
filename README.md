# Nazarene Library

Sistema de estudos de teologia na tradição da Igreja do Nazareno: disciplinas, materiais de leitura próprios baseados nas fontes, banco de questões de múltipla escolha (geradas por IA e revisadas pelo administrador) e simulados com nota, correção comentada, revisão de erros e estatísticas por tema.

Stack: Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, PostgreSQL + Prisma, login com JWT em cookie httpOnly, API do Claude para gerar questões.

## Rodar localmente

Pré-requisitos: Node 20+ e Docker (ou um PostgreSQL local).

```bash
# 1. Banco de dados
docker compose up -d

# 2. Variáveis de ambiente
cp .env.example .env
# edite .env: JWT_SECRET (openssl rand -base64 32), ADMIN_EMAIL, ADMIN_PASSWORD
# e, para gerar questões com IA, ANTHROPIC_API_KEY

# 3. Dependências, tabelas e dados iniciais
npm install
npx prisma migrate dev
npm run db:seed

# 4. Servidor
npm run dev
```

Abra http://localhost:3000 e entre com o e-mail e a senha de admin do `.env`.

O seed cria seu usuário administrador, as disciplinas e temas iniciais (Artigos de Fé, Teologia Wesleyana, Teologia Sistemática, Bíblia, Governo e vida da Igreja), as fontes, dois materiais de exemplo e algumas questões publicadas. Ele também importa os materiais de leitura da pasta `content/` (Wiley & Culbertson, Manual 2023 e um estudo por Artigo de Fé). Rodar o seed de novo não duplica conteúdo.

Se o banco já existe, importe só os materiais com `npm run content:import` (veja `content/README.md`).

### Texto do Manual nas referências

Nos materiais, cada referência ao Manual (`¶30.5`, `¶9–9.3`, `Artigo IX`) abre, ao clicar, o texto exato do parágrafo. Esse texto não fica no repositório (o Manual tem direitos autorais e o repositório é público): gere-o a partir do seu PDF do Manual 2023 em português.

```bash
brew install poppler   # fornece o pdftotext (uma vez só)
npm run manual:extrair -- "/caminho/para/PT-BR-2023-manual.pdf"
```

Isso grava `data/manual-2023.json` (ignorado pelo git). Sem o arquivo, as referências aparecem como texto comum.

## Como usar

**Como aluno**
- **Disciplinas**: temas, materiais de leitura e progresso.
- **Leitura**: texto com as referências das fontes na margem; marque como lido.
- **Simulados**: escolha temas e quantidade. Sem tempo limite; dá para pausar e continuar. No fim: nota, correção comentada com a fonte e acertos por tema.
- **Plano de estudos**: escolha as disciplinas, os dias da semana e o ritmo (estudos por dia ou data final). Cada estudo é uma leitura com as questões dela, e cada semana termina com uma revisão dos erros. As datas são fixas: o que passa do dia aparece como atrasado, e **Refazer plano** redistribui o que falta. A tela inicial mostra o estudo do dia e o andamento da semana.
- **Revisar erros**: refaz as questões que você errou da última vez.
- **Estatísticas**: acerto por tema e histórico de notas.

**Como administrador**
- **Disciplinas e temas**: crie, renomeie, ordene e exclua.
- **Fontes**: cadastre os livros e cole os trechos. Para importar vários de uma vez, comece cada trecho com uma linha `## Referência`.
- **Materiais**: textos em Markdown. Marque as referências com ¹ ² ³ e liste-as no campo de referências (`Título | detalhe`, uma por linha).
- **Banco de questões**: escreva questões à mão ou clique em **Gerar questões com IA**, escolha o tema e os trechos. As questões geradas entram como rascunho; revise, edite e publique. Só questões publicadas aparecem nos simulados.

## Geração de questões

Usa o modelo `claude-opus-5-5` com saída estruturada (4 alternativas, uma correta, comentário e referência do trecho). O fallback automático do servidor fica ligado para o caso de recusa. Sem `ANTHROPIC_API_KEY` o resto do sistema funciona normalmente e a geração fica desligada.

## Marca

Cores, degradês e composição seguem o Manual da Marca da Igreja do Nazareno. Os textos usam Lato e os títulos usam Jost, no lugar da Brandon Grotesque, que é paga.

O logotipo é marca registrada e **não vai para o repositório**. Para mostrá-lo na sua máquina, coloque estes arquivos em `public/marca/` (a pasta está no `.gitignore`):

- `logo-1-branco.svg`: logo 1, em branco
- `mapa-cinza.svg`: mapa pontilhado de fundo

Sem eles o app funciona normalmente e mostra só o nome. Antes de abrir para o público, peça permissão de uso da marca à Secretaria Geral.

## Roadmap

1. **MVP (este)**: login, disciplinas, fontes, materiais, banco de questões com IA, simulados e estatísticas.
2. Plano de estudos montado pelo aluno e metas (feito). Falta: lembretes fora do app.
3. Abrir para outras pessoas: cadastro, recuperação de senha, limites de uso.
4. Cursos.
