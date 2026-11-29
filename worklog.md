## Taxas de câmbio vivas (admin, sem redeploy) + sync dos lotes 4-5 (2026-11-30)

Fecho do gap 1 da análise "o que falta para 100%": as taxas do fx.ts eram estáticas (revisão trimestral manual com redeploy). Agora o Admin atualiza o câmbio em /admin → aba "Taxas de Câmbio" (novo FxTaxasTab) e a mudança chega a todos os visitantes SEM redeploy: overrides guardados em public.content_settings (key 'fxTaxas' — mesma tabela/RLS de subjects/games: SELECT público, escrita admin), lidos pelo novo src/lib/fxVivas.ts (singleton + hook useFxVivas) e aplicados ao fx.ts (definirTaxasVivas/limparTaxasVivas/taxaAtual/entradaAtual — módulo continua puro e server-safe). Consumidores ligados: calculadora /escolas (2 multiplicadores → taxaAtual), DiretorKit (proposta + cartão + PDF via novo campo taxa no input de generateProposal — o PDF acompanha o que o diretor viu), Pagamentos (entradaAtual), FxNote/fxEquiv (payments.ts) e o teaser da home (SchoolsTeaser). Fallbacks seguros: sem override, offline ou erro de leitura → taxa de referência do fx.ts (zero regressões). Restante server-side (fichas/planificador/mural PDFs) mantém referência estática, rotulada como tal — candidato a próximo passo se houver necessidade.

Antes disso, o cron "Sync GitHub lotes 4-5" fechou a sincronização do câmbio por região: descoberta de que a árvore local tinha AGAIN perdido as alterações dos lotes 4-5 (rollback de snapshot, 3.ª vez) — os JSONs push-lote4/5.json eram a única fonte; restauro byte-a-byte (16/16 SHAs ok), tsc 0 e push nativo com o PAT do utilizador: 0263a43 (parte 4/6, 9 ficheiros) + 634d87d (parte 5/6, 7 ficheiros); verify-push.sh 17/17 MATCH (relatório em download/push-status.txt). Com isto, as 6 partes do câmbio automático estão todas no remoto. Nota: push_files MCP inviável para o lote 4 (180 KB num único call) — documentado no push-status. Segurança: token usado inline apenas no comando, nunca escrito em ficheiros; recomendada a revogação pelo utilizador.

Verificação: tsc 0 · eslint 0 · build OK.

## Sync GitHub — kenjunior01/aprendo-com-alegria-d5258e17 (2026-11-25)

As duas linhas de trabalho (local: NVIDIA NIM + auditoria runtime + lint zero; remoto: O Meu País + core neutro + design-pro 1-3) estão reunidas. O sandbox foi reciclado a meio (perdeu 99d1f26/8ad0203 — lint zero e 10 fixes de runtime — e o merge 20f74ff), por isso o trabalho foi refeito: fetch+merge 4e7d28d, lint 3.589→0 outra vez (commit 8789add) com os hooks dos jogos do Júnior corrigidos de novo (rules-of-hooks em JuniorGames/Extra/V2/GameTutorial).

O remoto foi sincronizado via API GitHub (sem credenciais git no sandbox, `git push` CLI falha; os pushes usam o MCP autenticado como kenjunior01): 10 commits — NVIDIA provider chain (d167cf7), remoção de .env e .env.development (57f0398, 4e6be2a), GameTutorial+sitemap (a8b726b), cartStore+previewAuthStorage (916a643), emails auth (271c546), fila de emails (3c2c802), JuniorGamesV2 (27fd01b), JuniorGamesExtra (f4e15db), JuniorGames com appy] restaurado (b394921). Os 15 ficheiros semanticamente alterados foram verificados byte-a-byte contra raw.githubusercontent — todos idênticos. Smoke test final: dev server 200 + tutor-stream SSE a responder em pt-PT com escada de dicas.

Pendente por design: admin.tsx (typing-only, ~70KB) e ~120 ficheiros só-prettier (~1.6MB) não synced via API — código funcionalmente idêntico no remoto; um `git push` com PAT do utilizador alinharia o resto.

## Push prioritário dos hooks do Júnior (2026-11-28)

A pedido do utilizador ("usa api nvapi-... e coloca já"): chave NVIDIA confirmada ATIVA — teste ao vivo `scripts/nim_live_check.py` (nemotron-3.5-lightning, 1.4 s, reasoning desligado, escada de pistas correta em pt-PT para "52+39, 3.º ano"). Push via API do commit hooks: 83a0ba2 — GameTutorial, JuniorGames, JuniorGamesExtra, JuniorGamesV2 — verificados por blob SHA (git hash-object local vs ls-tree remoto: 4/4 OK). Conferido também que NENHUM ficheiro no remoto importa os 5 módulos novos locais (celebrations, progression, button-variants, toggle-variants, RouterErrorFallback) — o build remoto mantém-se íntegro sem eles.

Pendente (comportamento idêntico, só tipagem/prettier/deps): ~133 ficheiros (~1.1MB) + admin.tsx typing — sincronizáveis por lotes via API ou nativamente com um PAT do utilizador. package-lock.json: remoto já tem @ai-sdk/openai — sem diferença relevante. Novos scripts: nim_live_check.py (prova da chave a qualquer hora), make_push_chunks.py (gera lotes de sync).

## Health check completo + lint zero + push do lote de lint (2026-11-28)

- tsc --noEmit: 0 erros; build de produção: OK (18 s); eslint: 117 → 0 (todos prettier/prettier, corrigidos com --fix em 5 ficheiros: capacitor.config.ts, public/sw.js, supabase/functions/notify-hungry-mascot, supabase/functions/trivia-import, vite.config.ts).
- tutor-stream ao vivo via dev server: SSE a fluir via NVIDIA (pt-PT, escada de dicas, nunca dá a resposta — pergunta "quantos carrinhos vais ter no total?" e sugere dezenas). explainMistake/getAdaptiveRecommendation: mesma cadeia tutorUpstreams() (ai.functions.ts:27/:132); AdaptiveTip só chama com criança autenticada (por design, sem nags para anónimos).
- Falso alarme de hidratação: primeira visita a /junior e / acusou hydration mismatch por corrida de aquecimento do dev server; recargas limpas — 0 erros de página e 0 de consola nas duas rotas. Padrão latente documentado (não-bloqueante): vários jogos usam useState(() => Math.random()) — seguros hoje porque os jogos são lazy + Suspense (só cliente); rever se algum dia renderizarem em SSR.
- Push deste lote via API (5 ficheiros de lint + worklog). Resta ~1.1MB de ficheiros só-prettier/typing + refactors (router.tsx→RouterErrorFallback) para sync futuro — lotes API ou git push nativo com PAT do utilizador.

## Restauração do estado canónico (2026-11-28)

Durante a verificação pós-push (af480de), o sandbox restaurou um snapshot antigo do repo — o commit local e954f27 perdeu-se e a árvore voltou ao estado pré-lint. O push em si chegou intacto ao remoto (6/6 blobs verificados por SHA). O reset --hard inicial adotou as versões remotas dos ~130 ficheiros divergentes, mas o eslint saltou de 117 para 3138 problemas — prova de que as variantes locais eram as lint-zero (sessões de formatação/refactor que nunca chegaram ao remoto por excederem o limite por lote da API). Estado canónico restaurado no commit 3e6266d: variantes locais (de 10b3265, preservado na branch refactor-backup) + os 5 fixes de lint + worklog do remoto. tsc 0 · eslint 0 · build OK (13,7 s) re-verificados neste estado.

Remoto (af480de): mantém-se funcionalmente íntegro — recebeu os 5 fixes de lint + worklog; as diferenças restantes local↔remoto são formatação/typing sem impacto comportamental (o remoto é o código em produção). Para paridade byte-a-byte completa: um git push nativo com PAT do utilizador (o local já contém o estado canónico) ou lotes API em sessões futuras.

## Câmbio automático por região (2026-11-29)

Pedido: "ver se a configuração automática de câmbio está ativa para que cada um, nas suas respectivas regiões, ao entrar na plataforma configure não só o conteúdo mas também o idioma e o câmbio". Auditoria: a camada de CONTEÚDO já era automática (detectRegion(): idioma do browser → fuso horário → PT; currículo/vocabulário/tutor IA/voz em 15+ sítios) e o câmbio B2B existia com taxas corretas (69 MT · 1000 Kz · 110 Esc · 6 R$ — conferidas vs. Wise/XE/ECB nov/2026). FALTAS corrigidas:

1. Fallback automático: escolas/PlanificadorSemanal/MuralEstrelas/TorneiosKit/DiretorKit/DesafiosTurmas liam kidoz-pais mas nunca semeavam da deteção — quem entrava direto via /escolas via €/PT. Agora: paisInicialPag() (kidoz-pais → perfil → deteção) em todos os 6.
2. Moedas em falta: ST (dobra 25 Db), GW (franco CFA 656, pegado ao €), ZA (rand 18,7) acrescentadas a FX_PAG e a todas as listas de país (PAISES_CALC/PLAN/MURAL/TORNEIO/PROPOSTA/DESAFIO/PAG + ZA na PAISES_HOME da landing).
3. Planos família (B2C) só em €: novo componente FxNote ("≈ R 94/mês na sua moeda local (câmbio de referência · cobrança em €)") em premium.tsx, ParentPremiumCard, PremiumStatusPanel e PremiumUpsell — resolve após hidratação (sem mismatch SSR).
4. Fonte única do câmbio: novo src/lib/fx.ts (módulo puro) — payments.ts re-exporta; proposal/planificador/mural/tournament/desafio/certificado/worksheet.functions deixam de ter tabelas duplicadas (z.enum 8 países, PAIS_NOME/MOEDA do fx.ts). Bug real apanhado em E2E: kidoz-pais=za crashava /escolas ("Cannot read properties of undefined (reading 'nome')") — 4.ª cópia da tabela sem as novas moedas.
5. Signup sincroniza kidoz-pais com a região do perfil (comecar.tsx) — calculadoras abrem logo na moeda certa.
6. fxEquiv() com multiplicação pela taxa corrigida em E2E (mostrava "R 5" em vez de "R 94" = 5 € × 18,7).

Verificação: tsc 0 · eslint 0 · build OK; E2E ao vivo — /escolas com ZA: sem crash, 3 linhas de câmbio, "R 931" (49,80 € × 18,7); /premium com perfil ZA: "≈ R 94/mês"; home com chip 🇿🇦.

Nota de infraestrutura: 2.º rollback de snapshot durante esta sessão — o commit local 8b03ca6 perdeu-se a meio do push (HEAD voltou a 0f81a97); os lotes 1-3 já estavam no remoto (72aa522 core, b331fb8 cartões premium, 1635a56 /premium); o estado local foi reconstruído re-aplicando os patches idênticos e re-verificado (tsc 0 · eslint 0 · build OK) antes dos lotes restantes.

Roadmap (documentado, não bloqueante): (a) UI escrita continua PT para regiões EN (US/ZA/GB) — por design até existir i18n completo; voz já muda para en-US; (b) geolocalização por IP (CF-IPCountry do Cloudflare) como fallback extra ao fuso/idioma; (c) atualização automática das taxas (edge function com cache mensal) em vez de revisão trimestral manual.

## Taxas de câmbio vivas sem redeploy (2026-11-29)

- Gap ① fechado: nova aba "Taxas de Câmbio" no Admin (FxTaxasTab.tsx) guarda overrides em content_settings (key 'fxTaxas'); fxVivas.ts (novo) entrega-os ao fx.ts em cada visita — definirTaxasVivas/taxaAtual/entradaAtual. Calculadora /escolas, DiretorKit (incl. PDF da proposta com taxa viva), Pagamentos, FxNote e home mostram o equivalente local com a taxa atualizada SEM redeploy; fallback seguro nas referências estáticas do fx.ts se a leitura falhar (offline/RLS).

## Fora da área: equivalência USD/GBP para visitantes US/GB (2026-11-30)

- Gap ③ fechado: famílias da diáspora (browser en-US/en-GB ou perfil região US/GB) resolviam para PT em paisDaRegiao() e o FxNote não renderizava nada — viam só €, sem equivalente local. Agora: FX_FORA no fx.ts (us: 1,16 $ · gb: 0,86 £ por 1 €, referência nov/2026, revisão trimestral) e fxEquivFora()/moedaForaArea() no payments.ts — o FxNote faz fallback fxEquiv() ?? fxEquivFora(), cobrindo /premium, ParentPremiumCard, PremiumStatusPanel e PremiumUpsell. Exemplos no plano família (5 €/mês): "≈ $5,80/mês" (US) · "≈ £4,30/mês" (GB).
- SÓ display: FX_PAG/PAIS_NOME e os z.enum das server functions/listas de país continuam com os 8 países da área de cobrança — us/gb NUNCA entram em cobrança (a classe do bug "reading 'nome'" fica impossível por construção). kidoz-pais="US" que o signup grava para perfis com região US continua inócuo para pagamentos (validação `in FX_PAG`) e agora alimenta a equivalência em $ via moedaForaArea().
- As moedas fora da área usam o MESMO canal das taxas vivas: definirTaxasVivas aceita keys us/gb, logo o Admin pode sobrepor USD/GBP via fxTaxas (edição direta na content_settings; a UI da aba lista as 8 de cobrança).
- 4.º rollback de snapshot nesta sessão (local voltou ao pré-câmbio 0f81a97) — sem perda desta vez: tudo já estava no remoto; git ls-remote + fetch + reset --hard reconstruíram 0fa4f28 em segundos (remoto como fonte de verdade).
- Verificação: tsc --noEmit 0 · eslint (fx.ts, payments.ts, FxNote.tsx) 0. E2E visual fica para o deploy (a nota resolve pós-hidratação, invisível em SSR/curl por design anti-mismatch).
