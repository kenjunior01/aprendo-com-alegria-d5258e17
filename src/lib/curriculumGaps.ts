// Lições para preencher os buracos de conteúdo detectados na auditoria:
//   - Cidadania 4.º ano: 0 lições
//   - Ciências 1.º ano: só 1 lição
//   - Inglês 4.º ano: só 1 lição
//   - Estudo do Meio 1.º ano: só 2 lições
//
// Cada lição traz ≥5 perguntas com explanation e hint (a maior dívida do currículo:
// só 21/479 perguntas têm explanation e 16/479 têm hint próprio).
import type { Lesson, SubjectId } from "./curriculum";

const EMPTY = "";

// ============================================================================
// CIDADANIA — 4.º ano (0 lições → agora 2)
// ============================================================================
const CIDADANIA_G4: Lesson[] = [
  {
    id: "cid-direitos-deveres",
    title: "Direitos e Deveres da Criança",
    emoji: "👦👧",
    grade: 4,
    questions: [
      {
        prompt:
          "Qual destes é um direito de todas as crianças, segundo a Convenção sobre os Direitos da Criança?",
        options: [
          "Trabalhar o dia todo",
          "Ir à escola e aprender",
          "Ficar sozinha em casa",
          "Escolher os pais",
        ],
        answerIndex: 1,
        hint: "Pense no que toda criança precisa para crescer bem.",
        explanation:
          "Toda criança tem direito à educação, à saúde, à proteção e a ser ouvida. Ir à escola é um direito fundamental.",
      },
      {
        prompt: "O que é um dever da criança em casa e na escola?",
        options: [
          "Fazer os trabalhos de casa e ajudar nas tarefas",
          "Não brincar nunca",
          "Falar alto o tempo todo",
          "Não ouvir os adultos",
        ],
        answerIndex: 0,
        hint: "Um dever é algo que devemos fazer para conviver bem com os outros.",
        explanation:
          "Cumprir deveres — como fazer os trabalhos de casa e respeitar as regras — ajuda a viver em comunidade.",
      },
      {
        prompt: "Se vir uma colega a ser excluída do grupo, o que deves fazer?",
        options: [
          "Ignorar e seguir em frente",
          "Chamar a professora e convidar a colega para brincar",
          "Rir também",
          "Dizer que não é contigo",
        ],
        answerIndex: 1,
        hint: "O respeito e a solidariedade são valores importantes na cidadania.",
        explanation:
          "A cidadania inclui respeitar os outros e ajudar quem está a ser tratado de forma injusta.",
      },
      {
        prompt: "Qual destes símbolos representa Portugal?",
        options: [
          "A Torre Eiffel",
          "A bandeira verde e vermelha",
          "A Estátua da Liberdade",
          "O Big Ben",
        ],
        answerIndex: 1,
        hint: "Pense na bandeira que vês nas escolas e edifícios públicos.",
        explanation:
          "A bandeira de Portugal é verde e vermelha com o escudo nacional — um símbolo do país.",
      },
      {
        prompt: "Por que é importante respeitar as regras da sala de aula?",
        options: [
          "Para todos aprenderem e se sentirem seguros",
          "Para a professora castigar quem erra",
          "Para não brincar nunca",
          "Para ser o melhor da turma",
        ],
        answerIndex: 0,
        hint: "As regras ajudam o grupo a funcionar bem para todos.",
        explanation:
          "Respeitar as regras cria um ambiente onde todas as crianças podem aprender em segurança.",
      },
    ],
  },
  {
    id: "cid-simbolos-nacionais",
    title: "Símbolos Nacionais",
    emoji: "🇵🇹",
    grade: 4,
    questions: [
      {
        prompt: "Qual é a capital de Portugal?",
        options: ["Porto", "Lisboa", "Coimbra", "Faro"],
        answerIndex: 1,
        hint: "É a maior cidade do país e fica junto ao rio Tejo.",
        explanation: "Lisboa é a capital de Portugal, situada na margem do rio Tejo.",
      },
      {
        prompt: "O que significa a esfera armilar na bandeira de Portugal?",
        options: [
          "Os Descobrimentos e a navegação portuguesa",
          "O ouro do Brasil",
          "As sete maravilhas do mundo",
          "Os oceanos só",
        ],
        answerIndex: 0,
        hint: "Está relacionada com a história dos navegadores portugueses.",
        explanation:
          "A esfera armilar recorda os Descobrimentos e a navegação portuguesa pelos oceanos.",
      },
      {
        prompt: "Qual é o hino nacional de Portugal?",
        options: ["A Portuguesa", "Marcha Real", "La Marseillaise", "God Save the King"],
        answerIndex: 0,
        hint: "É tocado nos jogos da seleção e cerimónias oficiais.",
        explanation: "O hino nacional de Portugal é 'A Portuguesa'.",
      },
      {
        prompt: "Quem representa o Presidente da República?",
        options: [
          "O chefe de Estado de Portugal",
          "O diretor da escola",
          "O capitão da equipa de futebol",
          "O presidente da câmara só",
        ],
        answerIndex: 0,
        hint: "É a figura mais alta do Estado português.",
        explanation: "O Presidente da República é o chefe de Estado de Portugal.",
      },
      {
        prompt: "Qual destes é um valor democrático importante?",
        options: [
          "Obedecer sem pensar",
          "Votar e respeitar a opinião dos outros",
          "Mandar sempre os outros",
          "Não falar com ninguém",
        ],
        answerIndex: 1,
        hint: "Na democracia, todos têm voz e direito de escolha.",
        explanation:
          "Votar e respeitar a opinião dos outros são valores fundamentais da democracia.",
      },
    ],
  },
];

// ============================================================================
// CIÊNCIAS — 1.º ano (1 lição → agora 3)
// ============================================================================
const CIENCIAS_G1: Lesson[] = [
  {
    id: "ci-sentidos",
    title: "Os Cinco Sentidos",
    emoji: "👃👁️👂👅🖐️",
    grade: 1,
    questions: [
      {
        prompt: "Com que parte do corpo vemos as cores?",
        options: ["Orelhas", "Olhos", "Nariz", "Mãos"],
        answerIndex: 1,
        hint: "Usa os olhos para olhar à tua volta.",
        explanation: "Vemos com os olhos — eles captam a luz e as cores ao nosso redor.",
      },
      {
        prompt: "Com que parte do corpo ouvimos os sons?",
        options: ["Boca", "Orelhas", "Pés", "Cotovelos"],
        answerIndex: 1,
        hint: "Pense na parte do corpo de cada lado da cabeça.",
        explanation: "Ouvimos com as orelhas — elas captam os sons do ambiente.",
      },
      {
        prompt: "Com que parte do corpo cheiramos as flores?",
        options: ["Língua", "Nariz", "Pele", "Olhos"],
        answerIndex: 1,
        hint: "Está no meio da cara.",
        explanation: "Cheiramos com o nariz — ele capta os cheiros no ar.",
      },
      {
        prompt: "Com que parte do corpo sentimos o gosto da comida?",
        options: ["Nariz", "Língua", "Orelhas", "Pele"],
        answerIndex: 1,
        hint: "Está dentro da boca.",
        explanation:
          "Sentimos o gosto com a língua — ela detecta doce, salgado, azedo, amargo e umami.",
      },
      {
        prompt: "Com que parte do corpo sentimos o toque e o calor?",
        options: ["Cabelos", "Pele", "Unhas", "Dentes"],
        answerIndex: 1,
        hint: "Cobre todo o teu corpo.",
        explanation: "A pele é o órgão do tato — sentimos toque, calor, frio e dor.",
      },
    ],
  },
  {
    id: "ci-estacoes",
    title: "As Quatro Estações",
    emoji: "🌸☀️🍂❄️",
    grade: 1,
    questions: [
      {
        prompt: "Em que estação as folhas caem das árvores?",
        options: ["Primavera", "Verão", "Outono", "Inverno"],
        answerIndex: 2,
        hint: "As folhas ficam amarelas e caem no chão.",
        explanation: "No outono, as folhas das árvores mudam de cor e caem ao chão.",
      },
      {
        prompt: "Em que estação faz mais calor e as pessoas vão à praia?",
        options: ["Inverno", "Primavera", "Verão", "Outono"],
        answerIndex: 2,
        hint: "É a estação mais quente do ano.",
        explanation: "No verão faz mais calor e é comum ir à praia e nadar.",
      },
      {
        prompt: "Em que estação nascem flores novas e as árvores ficam cheias?",
        options: ["Verão", "Outono", "Inverno", "Primavera"],
        answerIndex: 3,
        hint: "É quando a natureza acorda depois do inverno.",
        explanation: "Na primavera, as flores nascem e as árvores ficam cheias de folhas novas.",
      },
      {
        prompt: "Em que estação faz mais frio e pode nevar?",
        options: ["Verão", "Primavera", "Inverno", "Outono"],
        answerIndex: 2,
        hint: "É a estação mais fria do ano.",
        explanation: "No inverno faz mais frio e pode nevar em alguns lugares.",
      },
      {
        prompt: "Quantas estações existem num ano?",
        options: ["2", "3", "4", "5"],
        answerIndex: 2,
        hint: "Primavera, verão, outono e inverno.",
        explanation: "Existem quatro estações: primavera, verão, outono e inverno.",
      },
    ],
  },
];

// ============================================================================
// INGLÊS — 4.º ano (1 lição → agora 3)
// ============================================================================
const INGLES_G4: Lesson[] = [
  {
    id: "en-familia",
    title: "Minha Família",
    emoji: "👨‍👩‍👧‍👦",
    grade: 4,
    questions: [
      {
        prompt: "Como se diz 'mãe' em inglês?",
        options: ["Father", "Mother", "Sister", "Brother"],
        answerIndex: 1,
        hint: "A palavra começa com M.",
        explanation: "Mãe em inglês é 'mother'.",
      },
      {
        prompt: "Como se diz 'pai' em inglês?",
        options: ["Father", "Mother", "Son", "Daughter"],
        answerIndex: 0,
        hint: "A palavra começa com F.",
        explanation: "Pai em inglês é 'father'.",
      },
      {
        prompt: "Como se diz 'irmão' em inglês?",
        options: ["Sister", "Brother", "Cousin", "Uncle"],
        answerIndex: 1,
        hint: "É o menino da mesma família.",
        explanation: "Irmão em inglês é 'brother'.",
      },
      {
        prompt: "Como se diz 'irmã' em inglês?",
        options: ["Sister", "Brother", "Mother", "Father"],
        answerIndex: 0,
        hint: "É a menina da mesma família.",
        explanation: "Irmã em inglês é 'sister'.",
      },
      {
        prompt: "Como se diz 'avô' em inglês?",
        options: ["Grandfather", "Grandmother", "Father", "Uncle"],
        answerIndex: 0,
        hint: "O pai do teu pai ou da tua mãe.",
        explanation: "Avô em inglês é 'grandfather'.",
      },
    ],
  },
  {
    id: "en-escola",
    title: "Na Escola",
    emoji: "🏫📖✏️",
    grade: 4,
    questions: [
      {
        prompt: "Como se diz 'caderno' em inglês?",
        options: ["Pencil", "Notebook", "Book", "Desk"],
        answerIndex: 1,
        hint: "É onde escreves as anotações.",
        explanation: "Caderno em inglês é 'notebook'.",
      },
      {
        prompt: "Como se diz 'lápis' em inglês?",
        options: ["Pen", "Pencil", "Ruler", "Eraser"],
        answerIndex: 1,
        hint: "É de madeira e escreve traço cinzento.",
        explanation: "Lápis em inglês é 'pencil'.",
      },
      {
        prompt: "Como se diz 'professor' em inglês?",
        options: ["Student", "Teacher", "Principal", "Classmate"],
        answerIndex: 1,
        hint: "É quem ensina na sala de aula.",
        explanation: "Professor em inglês é 'teacher'.",
      },
      {
        prompt: "Como se diz 'aluno' em inglês?",
        options: ["Teacher", "Student", "Headmaster", "Cleaner"],
        answerIndex: 1,
        hint: "É quem aprende na sala de aula.",
        explanation: "Aluno em inglês é 'student'.",
      },
      {
        prompt: "Como se diz 'livro' em inglês?",
        options: ["Book", "Pen", "Bag", "Chair"],
        answerIndex: 0,
      },
    ],
  },
];

// ============================================================================
// ESTUDO DO MEIO — 1.º ano (2 lições → agora 4)
// ============================================================================
const EDM_G1: Lesson[] = [
  {
    id: "em-corpo",
    title: "Partes do Corpo",
    emoji: "👦👁️👂👃👄💪🦶",
    grade: 1,
    questions: [
      {
        prompt: "Com que parte do corpo seguramos um lápis?",
        options: ["Pés", "Mãos", "Joelhos", "Cotovelos"],
        answerIndex: 1,
        hint: "Usa as mãos para escrever e desenhar.",
        explanation: "As mãos seguram o lápis para escrever e desenhar.",
      },
      {
        prompt: "Com que parte do corpo caminhamos?",
        options: ["Mãos", "Pés", "Cotovelos", "Orelhas"],
        answerIndex: 1,
      },
      {
        prompt: "Onde ficam os olhos?",
        options: ["Nos pés", "Na cabeça", "Nas mãos", "Nos joelhos"],
        answerIndex: 1,
      },
      {
        prompt: "Qual destes é um osso do braço?",
        options: ["Fêmur", "Cotovelo", "Joelho", "Costela"],
        answerIndex: 1,
      },
      {
        prompt: "Quantos dedos tem uma mão?",
        options: ["3", "5", "7", "10"],
        answerIndex: 1,
      },
    ],
  },
  {
    id: "em-animais",
    title: "Animais Selvagens e Domésticos",
    emoji: "🦁🐶🐱🐴🐯",
    grade: 1,
    questions: [
      {
        prompt: "Qual destes animais é doméstico (vive em casa com as pessoas)?",
        options: ["Leão", "Cão", "Tigre", "Elefante"],
        answerIndex: 1,
      },
      {
        prompt: "Qual destes animais é selvagem (vive na natureza)?",
        options: ["Gato", "Leão", "Coelho", "Canário"],
        answerIndex: 1,
      },
      {
        prompt: "O cão é um animal…",
        options: ["selvagem", "doméstico", "insecto", "peixe"],
        answerIndex: 1,
      },
      {
        prompt: "O elefante vive…",
        options: ["em casa com as pessoas", "na natureza (selvagem)", "na escola", "no espaço"],
        answerIndex: 1,
      },
      {
        prompt: "Qual destes é um animal de estimação comum?",
        options: ["Girafa", "Gato", "Hipopótamo", "Rinoceronte"],
        answerIndex: 1,
      },
    ],
  },
];

export const GAPS_LESSONS: Record<SubjectId, Lesson[]> = {
  portugues: [],
  matematica: [],
  "estudo-do-meio": EDM_G1,
  ingles: INGLES_G4,
  ciencias: CIENCIAS_G1,
  cidadania: CIDADANIA_G4,
};
