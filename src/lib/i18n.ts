// i18n — traduções da interface por região.
// PT-PT é o padrão; EN é usado nas regiões US/ZA/GB (diáspora / visitantes en-*) .
// Cada chave mapeia para um objeto { pt: string, en: string }.
type Lang = "pt" | "en";

export type { Lang };

const T: Record<string, { pt: string; en: string }> = {
  // ── Navegação ──
  app_title: { pt: "Kidoz — Aprender com alegria", en: "Kidoz — Learn with joy" },
  home: { pt: "Início", en: "Home" },
  aprender: { pt: "Aprender", en: "Learn" },
  desafios: { pt: "Desafios", en: "Challenges" },
  loja: { pt: "Loja", en: "Shop" },
  pais: { pt: "Pais", en: "Parents" },
  perfil: { pt: "Perfil", en: "Profile" },
  tutor: { pt: "Tutor", en: "Tutor" },
  junior: { pt: "Júnior", en: "Junior" },
  escolas: { pt: "Escolas", en: "Schools" },
  premium: { pt: "Premium", en: "Premium" },
  ajuda: { pt: "Ajuda", en: "Help" },
  seguranca: { pt: "Segurança", en: "Safety" },
  privacidade: { pt: "Privacidade", en: "Privacy" },
  termos: { pt: "Termos", en: "Terms" },
  tutorial: { pt: "Tutoriais", en: "Tutorials" },

  // ── BottomNav ──
  painel: { pt: "Painel", en: "Dashboard" },
  meu_amigo: { pt: "O Meu Amigo", en: "My Friend" },
  premios: { pt: "Prémios", en: "Rewards" },
  eu: { pt: "Eu", en: "Me" },

  // ── Cumprimentos ──
  olá: { pt: "Olá", en: "Hello" },
  amigo: { pt: "amigo", en: "friend" },
  vamos_aprender: { pt: "Vamos aprender", en: "Let's learn" },

  // ── Estatísticas da TopBar ──
  sequencia: { pt: "Sequência", en: "Streak" },
  abracadinhos: { pt: "Abracadinhos", en: "Coins" },
  coracoes: { pt: "Corações", en: "Hearts" },

  // ── Ações comuns ──
  continuar: { pt: "Continuar", en: "Continue" },
  voltar: { pt: "Voltar", en: "Back" },
  começar: { pt: "Começar", en: "Get started" },
  entrar: { pt: "Entrar", en: "Sign in" },
  criar_conta: { pt: "Criar conta", en: "Create account" },
  cancelar: { pt: "Cancelar", en: "Cancel" },
  salvar: { pt: "Salvar", en: "Save" },
  fechar: { pt: "Fechar", en: "Close" },
  verificar: { pt: "Verificar", en: "Check" },
  repetir: { pt: "Repetir", en: "Retry" },

  // ── Autenticação ──
  cria_conta: { pt: "Cria a tua conta", en: "Create your account" },
  bem_vindo: { pt: "Bem-vindo de volta!", en: "Welcome back!" },
  guarda_progresso: {
    pt: "Guarda o teu progresso em todos os dispositivos.",
    en: "Save your progress across all devices.",
  },
  nome: { pt: "Nome", en: "Name" },
  email: { pt: "Email", en: "Email" },
  palavra_passe: { pt: "Palavra-passe", en: "Password" },
  criar_conta_btn: { pt: "Criar conta 🎉", en: "Create account 🎉" },
  ja_tens_conta: { pt: "Já tens conta?", en: "Already have an account?" },
  nao_tens_conta: { pt: "Ainda não tens conta?", en: "Don't have an account?" },
  continuar_sem_conta: { pt: "Continuar sem conta", en: "Continue without account" },

  // ── Onboarding ──
  quem_chegando: { pt: "Quem está a chegar?", en: "Who's arriving?" },
  quem_chegando_sub: {
    pt: "Conta-nos para te darmos a melhor experiência.",
    en: "Tell us so we can give you the best experience.",
  },
  junior_onboarding: { pt: "Kidoz Júnior", en: "Kidoz Junior" },
  junior_sub: { pt: "2 a 5 anos · jogos simples", en: "Ages 2–5 · simple games" },
  crianca: { pt: "Sou criança", en: "I'm a child" },
  crianca_sub: { pt: "6+ anos · aprender e jogar", en: "Ages 6+ · learn and play" },
  adulto: { pt: "Sou adulto", en: "I'm an adult" },
  adulto_sub: { pt: "Acompanhar uma criança", en: "Accompany a child" },
  idade: { pt: "Que idade tens?", en: "How old are you?" },
  ano: { pt: "Em que ano andas?", en: "What grade are you in?" },
  classe: { pt: "Em que classe andas?", en: "What class are you in?" },
  nivel: {
    pt: "Vamos ajustar a aventura ao teu nível.",
    en: "Let's adjust the adventure to your level.",
  },
  pais_onboarding: { pt: "Em que país vives?", en: "Which country do you live in?" },
  mascote: { pt: "Escolhe a tua mascote!", en: "Choose your mascot!" },
  mascote_sub: {
    pt: "Vai ser o teu companheiro de aventuras.",
    en: "Will be your adventure companion.",
  },
  vamos_comecar: { pt: "Vamos começar! 🎉", en: "Let's get started! 🎉" },

  // ── Premium ──
  premium_title: { pt: "Kidoz Premium", en: "Kidoz Premium" },
  premium_sub: {
    pt: "Mais aventura, mais aprendizagem, mais magia. Sem anúncios. Sem limites.",
    en: "More adventure, more learning, more magic. No ads. No limits.",
  },
  preco_mensal: { pt: "7,99€ /mês", en: "7.99€ /month" },
  preco_anual: { pt: "59,99€ /ano", en: "59.99€ /year" },
  plano_atual: { pt: "Plano atual", en: "Current plan" },
  pagar_paypal: { pt: "Pagar com PayPal", en: "Pay with PayPal" },
  cancela_quando_quiser: { pt: "Cancela quando quiser", en: "Cancel anytime" },
  ate_4_criancas: { pt: "Até 4 crianças", en: "Up to 4 children" },

  // ── Feedback da lição ──
  excelente: { pt: "Excelente!", en: "Excellent!" },
  quase: { pt: "Quase!", en: "Almost!" },
  resposta_certa: { pt: "Resposta certa", en: "Correct answer" },
  dica: { pt: "Dica", en: "Hint" },
  sabias: { pt: "Sabias?", en: "Did you know?" },
  lição_perfeita: { pt: "Lição perfeita! 🌟", en: "Perfect lesson! 🌟" },
  excelente_trabalho: { pt: "Excelente trabalho! 🎉", en: "Excellent work! 🎉" },
  muito_bem: { pt: "Muito bem! 👏", en: "Well done! 👏" },
  bom_esforço: { pt: "Bom esforço! 💪", en: "Good effort! 💪" },
  continua_tentar: { pt: "Continua a tentar! 🌱", en: "Keep trying! 🌱" },
  proxima_lição: { pt: "Próxima lição", en: "Next lesson" },
  continuar_aventura: { pt: "Continuar aventura", en: "Continue adventure" },

  // ── Rodapé / confiança ──
  sem_anuncios: { pt: "Sem anúncios", en: "No ads" },
  sem_venda_dados: { pt: "Sem venda de dados", en: "No data selling" },
  cancela_quase: { pt: "Cancela quando quiser", en: "Cancel anytime" },
  conforme_rgpd: { pt: "Conforme RGPD e COPPA", en: "GDPR & COPPA compliant" },
  direitos: { pt: "© 2026 Kidoz — Aprender a brincar", en: "© 2026 Kidoz — Learn with joy" },
};

/** Devolve o código de idioma da região. */
export function langFor(region: string | null | undefined): Lang {
  const r = (region ?? "PT").toUpperCase();
  return r === "US" || r === "ZA" || r === "GB" ? "en" : "pt";
}

/** Traduz uma chave para o idioma da região. */
export function t(key: string, region: string | null | undefined): string {
  const entry = T[key];
  if (!entry) return key;
  return entry[langFor(region)];
}
