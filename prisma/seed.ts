import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { importContent } from "./content";
import { importQuestions } from "./questions";

const db = new PrismaClient();

const CATALOG: { name: string; description: string; topics: string[] }[] = [
  {
    name: "Artigos de Fé",
    description: "Os 16 Artigos de Fé do Manual da Igreja do Nazareno",
    topics: [
      "I. O Deus Trino",
      "II. Jesus Cristo",
      "III. O Espírito Santo",
      "IV. As Escrituras Sagradas",
      "V. Pecado original e pessoal",
      "VI. Expiação",
      "VII. Graça preveniente",
      "VIII. Arrependimento",
      "IX. Justificação, regeneração e adoção",
      "X. Santidade cristã e inteira santificação",
      "XI. A Igreja",
      "XII. Batismo",
      "XIII. A Ceia do Senhor",
      "XIV. Cura divina",
      "XV. Segunda vinda de Cristo",
      "XVI. Ressurreição, juízo e destino",
    ],
  },
  {
    name: "Teologia Wesleyana",
    description: "John Wesley e a tradição de santidade",
    topics: ["Vida e ministério de Wesley", "O caminho da salvação", "Os meios de graça", "Perfeição cristã"],
  },
  {
    name: "Teologia Sistemática",
    description: "Com base em Wiley, Dunning e Taylor",
    topics: ["Revelação", "Doutrina de Deus", "Ser humano e pecado", "Salvação", "Igreja", "Últimas coisas"],
  },
  {
    name: "Bíblia",
    description: "Panorama e fundamentos bíblicos",
    topics: ["Pentateuco", "Profetas", "Evangelhos", "Cartas de Paulo"],
  },
  {
    name: "Governo e vida da Igreja",
    description: "História, Pacto de Conduta e organização segundo o Manual",
    topics: ["História da Igreja do Nazareno", "Pacto de Caráter Cristão", "Organização local, distrital e geral"],
  },
];

const SOURCES = [
  { title: "Manual da Igreja do Nazareno", author: "Igreja do Nazareno", kind: "manual" },
  { title: "Teologia Cristã", author: "H. Orton Wiley", kind: "livro" },
  { title: "Graça, Fé e Santidade", author: "H. Ray Dunning", kind: "livro" },
  { title: "Sermões", author: "John Wesley", kind: "sermao" },
  { title: "Bíblia Sagrada", author: null, kind: "biblia" },
];

const GRACA = `A tradição wesleyana afirma que nenhuma pessoa está totalmente abandonada à própria condição caída. Antes que alguém busque a Deus, Deus já está buscando essa pessoa. A essa ação anterior chamamos graça preveniente, a graça que "vem antes".¹

Ela não salva por si mesma, mas restaura em cada ser humano a capacidade de responder. Por isso a Igreja do Nazareno ensina que o arrependimento e a fé são possíveis a todos, e que cada pessoa é responsável pela resposta que dá.²

Wesley descrevia essa graça como a primeira luz da consciência, o primeiro desejo de agradar a Deus e a primeira convicção de pecado. São sinais de que Deus já está agindo, mesmo onde o Evangelho ainda não foi ouvido com clareza.³

> "Ali estava a luz verdadeira, que alumia a todo homem que vem ao mundo." (João 1.9)

Entender a graça preveniente explica o otimismo da graça que marca a teologia nazarena: ninguém está além do alcance de Deus.⁴`;

const SANTIDADE = `A santificação começa no novo nascimento. Quando a pessoa é justificada e regenerada, ela também começa a ser transformada: essa é a santificação inicial.¹

A Igreja do Nazareno ensina que, depois da regeneração, Deus pode realizar uma obra mais profunda, chamada inteira santificação. Nela o crente é purificado do pecado original e levado a uma entrega total a Deus, movido pelo amor.²

Essa obra é recebida pela fé, como um ato da graça, e não como prêmio pelo esforço. Ela é acompanhada pelo testemunho do Espírito Santo.³

A inteira santificação não encerra o crescimento. Ela abre espaço para um amadurecimento contínuo no caráter de Cristo, que Wesley chamava de crescer em graça.⁴`;

type SeedQuestion = { topic: string; statement: string; correct: number; alts: string[]; explanation: string; sourceRef: string };

const QUESTIONS: SeedQuestion[] = [
  {
    topic: "VII. Graça preveniente",
    statement: "Na teologia wesleyana, qual é o papel da graça preveniente?",
    alts: [
      "Salvar todas as pessoas, independentemente da resposta delas.",
      "Restaurar a capacidade humana de responder a Deus em arrependimento e fé.",
      "Substituir a necessidade de fé pessoal em Cristo.",
      "Agir apenas sobre quem já foi batizado.",
    ],
    correct: 1,
    explanation: "A graça preveniente vem antes de qualquer resposta humana e devolve a liberdade de dizer sim a Deus. Ela não salva sozinha: a salvação acontece quando a pessoa responde com arrependimento e fé.",
    sourceRef: "Artigos de Fé, VII",
  },
  {
    topic: "VII. Graça preveniente",
    statement: "A quem a graça preveniente está disponível, segundo a tradição nazarena?",
    alts: ["Somente aos eleitos.", "Somente a quem ouviu o Evangelho.", "A todas as pessoas.", "Somente aos membros da Igreja."],
    correct: 2,
    explanation: "A tradição wesleyana entende que Deus age em todas as pessoas antes que elas o busquem. Por isso o arrependimento e a fé são possíveis a todos.",
    sourceRef: "Artigos de Fé, VII",
  },
  {
    topic: "VII. Graça preveniente",
    statement: "Qual destes Wesley via como sinal da graça preveniente agindo em alguém?",
    alts: ["A primeira convicção de pecado.", "O batismo infantil.", "A perfeição sem erros.", "A ausência de tentações."],
    correct: 0,
    explanation: "Wesley descrevia a graça preveniente como a primeira luz da consciência, o primeiro desejo de agradar a Deus e a primeira convicção de pecado.",
    sourceRef: "Wesley, Sermão 85",
  },
  {
    topic: "X. Santidade cristã e inteira santificação",
    statement: "De acordo com os Artigos de Fé, a inteira santificação é:",
    alts: [
      "Um processo gradual que só se completa na morte.",
      "Um ato de Deus, posterior à regeneração, pelo qual o crente é liberto do pecado original e levado à inteira devoção a Deus.",
      "Outro nome para a justificação pela fé.",
      "Uma conquista alcançada pelo esforço disciplinado do crente.",
    ],
    correct: 1,
    explanation: "O Artigo X descreve a inteira santificação como ato de Deus, subsequente à regeneração, recebido pela fé. As alternativas A e D confundem com o crescimento gradual na graça, que continua depois dela.",
    sourceRef: "Artigos de Fé, X",
  },
  {
    topic: "X. Santidade cristã e inteira santificação",
    statement: "Quando começa a santificação na vida do crente?",
    alts: ["Na inteira santificação.", "No novo nascimento (regeneração).", "No batismo nas águas.", "Somente após a morte."],
    correct: 1,
    explanation: "A santificação inicial começa com a regeneração. A inteira santificação é uma obra posterior, e o crescimento na graça continua por toda a vida.",
    sourceRef: "Artigos de Fé, X",
  },
  {
    topic: "X. Santidade cristã e inteira santificação",
    statement: "Como a inteira santificação se relaciona com o crescimento na graça?",
    alts: [
      "Ela encerra o crescimento, pois o crente já está completo.",
      "Ela abre espaço para um amadurecimento contínuo no caráter de Cristo.",
      "Ela torna o crescimento desnecessário.",
      "Ela só é possível depois de anos de crescimento.",
    ],
    correct: 1,
    explanation: "A inteira santificação purifica o coração, mas não encerra o amadurecimento. O crente continua crescendo em graça e no conhecimento de Cristo.",
    sourceRef: "Artigos de Fé, X",
  },
  {
    topic: "IX. Justificação, regeneração e adoção",
    statement: "Qual alternativa descreve corretamente a justificação?",
    alts: [
      "A mudança interior do caráter do crente.",
      "O ato de Deus que perdoa o pecador e o declara justo, pela fé em Cristo.",
      "A recompensa por uma vida de boas obras.",
      "A purificação do pecado original.",
    ],
    correct: 1,
    explanation: "Justificação é o perdão e a aceitação do pecador como justo diante de Deus, pela fé. A mudança interior é a regeneração; a purificação do pecado original é a inteira santificação.",
    sourceRef: "Artigos de Fé, IX",
  },
  {
    topic: "IX. Justificação, regeneração e adoção",
    statement: "Na adoção, o crente:",
    alts: [
      "Passa a ser filho de Deus e herdeiro com Cristo.",
      "Torna-se membro de uma igreja local.",
      "Recebe o batismo nas águas.",
      "Fica livre de toda tentação.",
    ],
    correct: 0,
    explanation: "A adoção é o ato pelo qual o justificado e regenerado é recebido como filho de Deus. Justificação, regeneração e adoção acontecem juntas na experiência da salvação.",
    sourceRef: "Artigos de Fé, IX",
  },
];

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD (8+ caracteres) no .env");

  // Rodar o seed de novo atualiza a senha do admin para a que está no .env.
  const passwordHash = await bcrypt.hash(password, 12);
  await db.user.upsert({
    where: { email },
    update: { passwordHash, role: "ADMIN" },
    create: { email, name: process.env.ADMIN_NAME || "Administrador", role: "ADMIN", passwordHash },
  });
  console.log(`Usuário admin: ${email}`);

  if ((await db.discipline.count()) > 0) {
    console.log("Conteúdo de exemplo já existe; pulado.");
  } else {
    await seedExamples();
  }

  // Materiais em content/ (Wiley & Culbertson, Manual, Artigos de Fé). Só cria o que falta.
  const s = await importContent(db);
  console.log(`Materiais de content/: ${s.criados} criado(s), ${s.mantidos} já existiam.`);

  // Banco de questões em content/<pasta>/questoes/. Só cria o que falta.
  const q = await importQuestions(db);
  console.log(`Banco de questões: ${q.criadas} criada(s), ${q.mantidas} já existiam.`);
}

async function seedExamples() {
  for (const [i, d] of CATALOG.entries()) {
    await db.discipline.create({
      data: { name: d.name, description: d.description, order: i + 1, topics: { create: d.topics.map((name, j) => ({ name, order: j + 1 })) } },
    });
  }
  await db.source.createMany({ data: SOURCES });

  const topic = (name: string) => db.topic.findFirstOrThrow({ where: { name } });

  await db.material.create({
    data: {
      topicId: (await topic("VII. Graça preveniente")).id,
      title: "A graça preveniente",
      order: 1,
      content: GRACA,
      references: [
        "Artigos de Fé, VII | Graça Preveniente. Manual da Igreja do Nazareno.",
        "Artigos de Fé, VII e VIII | Responsabilidade humana e arrependimento.",
        "John Wesley | Sermão 85, “Operando sua própria salvação”.",
        "H. Orton Wiley | Teologia Cristã, vol. II.",
      ].join("\n"),
    },
  });
  await db.material.create({
    data: {
      topicId: (await topic("X. Santidade cristã e inteira santificação")).id,
      title: "Santificação inicial e inteira santificação",
      order: 1,
      content: SANTIDADE,
      references: [
        "Artigos de Fé, IX | Regeneração.",
        "Artigos de Fé, X | Santidade Cristã e Inteira Santificação.",
        "H. Ray Dunning | Graça, Fé e Santidade.",
        "John Wesley | Uma Explicação Clara da Perfeição Cristã.",
      ].join("\n"),
    },
  });

  for (const q of QUESTIONS) {
    await db.question.create({
      data: {
        topicId: (await topic(q.topic)).id,
        statement: q.statement,
        explanation: q.explanation,
        sourceRef: q.sourceRef,
        status: "PUBLICADA",
        origin: "MANUAL",
        alternatives: { create: q.alts.map((text, order) => ({ text, order, isCorrect: order === q.correct })) },
      },
    });
  }
  console.log("Conteúdo de exemplo criado.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
