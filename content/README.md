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

## Banco de questões

Cada disciplina tem uma pasta `questoes/` com um arquivo `.json` por material, com o mesmo nome do `.md` (por exemplo `artigos-de-fe/questoes/01-deus-trino.json`). São **395 questões**, 5 por material, de múltipla escolha com 4 alternativas, gabarito, comentário da correção e a fonte (obra, capítulo ou ¶ do Manual) mostrada na correção do simulado. A questão herda o tema do material e fica ligada a ele, para o plano de estudos juntar a leitura às questões dela.

```json
{
  "fonte": "Artigos de Fé, I (Manual 2023, ¶1)",
  "questoes": [
    {
      "enunciado": "…",
      "alternativas": ["…", "…", "…", "…"],
      "correta": 1,
      "comentario": "…",
      "fonte": "opcional, substitui a fonte do arquivo"
    }
  ]
}
```

- `correta` é o índice da alternativa certa (0 = A).
- Cada questão recebe um código estável `<pasta>/<arquivo>#<n>`, pela posição no arquivo. **Acrescente questões novas no fim** do arquivo e não reordene; para tirar uma questão de circulação, descarte-a no admin.
- As questões entram **publicadas** (os simulados já podem sorteá-las) e podem ser editadas, despublicadas ou descartadas em Admin › Questões. A importação comum nunca sobrescreve essas edições.
- `npm run questoes:validar` confere todos os arquivos sem tocar no banco.

| Disciplina | Questões |
|---|---|
| Introdução à Teologia Cristã (Wiley & Culbertson) | 110 |
| Manual da Igreja do Nazareno | 110 |
| Artigos de Fé | 80 |
| Teologia Wesleyana | 50 |
| Governo e vida da Igreja | 45 |

## Importar para o banco

```bash
npm run content:import                 # cria materiais e questões que ainda não existem
npm run content:import -- --atualizar  # também reescreve materiais e questões já existentes
npm run content:import -- --rascunho   # questões novas entram como rascunho, para revisar antes
```

`--atualizar` reescreve enunciado, alternativas, comentário e fonte das questões a partir dos arquivos, mas mantém a situação (publicada, rascunho ou descartada) escolhida no admin.

`npm run db:seed` também importa esta pasta, materiais e questões (só o que falta). Sem `--atualizar`, edições feitas pelo admin nunca são sobrescritas.
