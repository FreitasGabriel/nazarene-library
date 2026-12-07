# Materiais de leitura

Cada pasta é uma disciplina:

- `disciplina.json`: nome, descrição, ordem e a lista de temas (em ordem). A disciplina é encontrada pelo nome; a ordem dos temas é sincronizada com esta lista a cada importação.
- `*.md`: um material por arquivo, com front matter (`topico`, `titulo`, `ordem`, `referencias`) e o corpo em Markdown.

| Pasta | Disciplina | Materiais |
|---|---|---|
| `wiley-introducao/` | Introdução à Teologia Cristã (Wiley & Culbertson) | 22, um por capítulo, nas 7 partes do livro |
| `manual-nazareno/` | Manual da Igreja do Nazareno (2023) | 22, seguindo as partes I–IX e XI do Manual |
| `artigos-de-fe/` | Artigos de Fé | 16, um estudo por artigo |
| `teologia-wesleyana/` | Teologia Wesleyana | 10: introdução e os 9 capítulos de *A Teologia de John Wesley* (Kenneth J. Collins) |
| `governo-e-vida-da-igreja/` | Governo e vida da Igreja | 9, com foco prático no Manual 2023 (membresia, reunião anual, Junta, relação pastoral, assembleias, mordomia, ministério leigo) |

Os textos são resumos com palavras próprias, com referências às páginas e parágrafos (¶) das fontes.

## Importar para o banco

```bash
npm run content:import                 # cria o que ainda não existe
npm run content:import -- --atualizar  # também reescreve materiais já existentes
```

`npm run db:seed` também importa esta pasta (só o que falta). Sem `--atualizar`, edições feitas pelo admin nunca são sobrescritas.
