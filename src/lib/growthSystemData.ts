// Dados do Growth System — derivados exclusivamente do documento
// "Projeto Maestria — Transcrição Integral" e do contexto consolidado no app.
// Regra: onde o documento não traz número ou texto oficial, o registro fica
// marcado como lacuna ("a confirmar") — nada é inventado.

import { CompanyForm } from '@/hooks/useCompanyContext'
import { DecisionRecord, GrowthGap, DECISION_CLASSIFICATIONS } from '@/types/growth'

// ---------------------------------------------------------------------------
// 1. Dossiê Estratégico
// ---------------------------------------------------------------------------

export interface DossierIdentity {
  title: string
  status: 'confirmado' | 'a_confirmar'
  content: string
}

export function buildIdentity(): DossierIdentity[] {
  return [
    {
      title: 'Nicho e posicionamento',
      status: 'confirmado',
      content:
        'Maestria Conjugal — desenvolvimento conjugal para casamentos cristãos. Recorte: homem + mulher, casal como cliente. Problema dominante: conflitos conjugais mal administrados; mecanismo de entrada: comunicação e resolução de conflitos.',
    },
    {
      title: 'Braços da Maestria Educação',
      status: 'confirmado',
      content:
        'Maestria Conjugal (foco, operação ativa), Jornada da Metamorfose (ativo), Colégio Maestria (plano futuro) e Instituto Maestria (plano futuro).',
    },
    {
      title: 'ICP 1.1 e Gate 1.2',
      status: 'confirmado',
      content:
        'Versionamento oficial: ICP na versão 1.1 e Gate na versão 1.2, editáveis na área Minha Empresa.',
    },
    {
      title: 'Missão, visão, promessa e marca',
      status: 'a_confirmar',
      content:
        'Síntese oficial não consolidada nesta carga (ver Lacunas e Pendências). Nenhum material público deve usar esses textos antes da confirmação do proprietário.',
    },
    {
      title: 'História real — números da operação',
      status: 'confirmado',
      content:
        'Faturamento histórico: R$ 2.400,40. Produtos: Curso MAPA R$ 197 (3 vendas), Jornada Maestria Conjugal R$ 497 (3 casais), Mentoria Maestria Conjugal R$ 1.957 (0 vendas), Ebook A.R.M.A.S. R$ 19,90 (16 vendas), Desafio 33D R$ 49,90 (volume não confirmado). Baseline: Instagram 256, YouTube 199, TikTok 1.229, WhatsApp 20, e-mail 0. Capital: R$ 1.000 (contradição com trecho de R$ 0 — a confirmar). Capacidade: 20h/semana do expert.',
    },
    {
      title: 'História real — calendário e oferta vigente',
      status: 'confirmado',
      content:
        'Raio-X Conjugal: 10/12/2026 às 20h, com bônus (Desafio 33D; livro "As 5 Linguagens do Amor"; café da manhã Solar Garden em fev/2027 para os 4 primeiros inscritos; 1 Mentoria Diagnóstico por casal). Jornada começa em 21/12/2026, encontros às segundas às 20h. Preços de validação: Jornada R$ 997, Mentoria R$ 2.997; oferta de lançamento da Jornada R$ 1.497 (evolução 497 → 997 → 1.497 — preços anteriores marcados como DECISÃO SUBSTITUÍDA). Infra de vendas: YouTube + Hotmart.',
    },
    {
      title: 'História real — cases com notas',
      status: 'confirmado',
      content:
        'José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10. Uso em material público depende de autorização de uso de imagem (lacuna registrada).',
    },
    {
      title: 'Meta de R$ 1 milhão por mês',
      status: 'a_confirmar',
      content:
        'A meta aparece como faturamento bruto em um trecho e como lucro líquido em outro — contradição registrada. Tratada como CENÁRIO (conservador/moderado/agressivo) com premissas explícitas; NUNCA como previsão garantida.',
    },
  ]
}

// ---------------------------------------------------------------------------
// 2. Diagnóstico de Growth — 15 dimensões
// ---------------------------------------------------------------------------

export interface MaturityDimension {
  name: string
  score: number // 1..5 — estimativa registrada, não medição
  evidence: string
  bottlenecks: { text: string; kind: 'comprovado' | 'risco_potencial' }[]
}

export const DIMENSIONS: MaturityDimension[] = [
  {
    name: 'Clareza do posicionamento',
    score: 4,
    evidence:
      'Nicho, recorte, problema dominante e mecanismo de entrada definidos no ICP 1.1/Gate 1.2; transcrição do Projeto Maestria confirma o foco: braço Maestria Conjugal, casamentos cristãos.',
    bottlenecks: [
      {
        text: 'Síntese oficial de missão/visão/promessa ainda não consolidada (lacuna registrada).',
        kind: 'comprovado',
      },
      {
        text: 'Uso da sigla CBMDF aguarda parecer jurídico (lacuna na base).',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Força da proposta de valor',
    score: 3,
    evidence:
      'Método MAPA + metodologia SARAR como ativos nomeados na transcrição; 3 cases com notas reais: José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10.',
    bottlenecks: [
      { text: 'Promessa oficial de valor não consolidada.', kind: 'comprovado' },
      {
        text: 'Cases sem autorização de uso de imagem — não publicáveis hoje.',
        kind: 'comprovado',
      },
    ],
  },
  {
    name: 'Autoridade do expert',
    score: 3,
    evidence:
      'Expert com 20h/semana dedicadas (registro da transcrição) e conteúdo educacional em produção; provas de autoridade não catalogadas no app.',
    bottlenecks: [
      {
        text: 'Inventário de provas de autoridade (resultados, depoimentos) não realizado.',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Maturidade dos produtos',
    score: 3,
    evidence:
      'Escada com produtos reais e preços registrados: Curso MAPA R$ 197 (3 vendas), Jornada R$ 497 (3 casais), Mentoria R$ 1.957 (0 vendas), Ebook A.R.M.A.S. R$ 19,90 (16 vendas), Desafio 33D R$ 49,90.',
    bottlenecks: [
      {
        text: 'Mentoria sem nenhuma venda — degrau superior não validado.',
        kind: 'comprovado',
      },
      { text: 'Degrau 6 (imersão/retiros) ainda plano futuro.', kind: 'risco_potencial' },
    ],
  },
  {
    name: 'Produto-mercado',
    score: 2,
    evidence:
      'Sinal misto no histórico real: Ebook A.R.M.A.S. com 16 vendas e Jornada com 3 casais indicam demanda existente; Mentoria com 0 vendas em 3 produtos, validação de PMF não documentada.',
    bottlenecks: [
      {
        text: 'Medição formal de PMF (retenção, NPS, coortes) inexistente hoje.',
        kind: 'comprovado',
      },
      {
        text: 'Recompra/retenção dos 3 casais da Jornada desconhecida.',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Geração de audiência',
    score: 2,
    evidence:
      'Baseline real da transcrição: Instagram 256 seguidores, YouTube 199, TikTok 1.229, WhatsApp 20, e-mail 0 — TikTok é a maior audiência; e-mail zerado.',
    bottlenecks: [
      {
        text: 'Lista de e-mail com 0 contatos — canal de nutrição inexistente.',
        kind: 'comprovado',
      },
      {
        text: 'WhatsApp com apenas 20 contatos — base de relacionamento mínimo.',
        kind: 'comprovado',
      },
      {
        text: 'Crescimento de audiência sem estratégia dedicada por rede.',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Aquisição de leads',
    score: 2,
    evidence:
      'Iscas digitais mapeadas ("MAPA dos conflitos conjugais", "Primeiros Passos…"); lista de e-mail com 0 e WhatsApp com 20 confirmam que captura não está instrumentada.',
    bottlenecks: [
      {
        text: 'Fluxo de captura → nutrição não instrumentado: e-mail 0 comprovado.',
        kind: 'comprovado',
      },
      { text: 'Sem isca dedicada à captura de e-mail.', kind: 'risco_potencial' },
    ],
  },
  {
    name: 'Eficiência do funil',
    score: 2,
    evidence:
      'Funil definido no plano (Raio-X Conjugal 10/12/2026 → inscrição → Jornada 21/12/2026); taxas de conversão entre degraus não medidas — nenhum número de passagem registrado.',
    bottlenecks: [
      {
        text: 'Conversão etapa-a-etapa da escada não medida (não há registro de funil).',
        kind: 'comprovado',
      },
      { text: 'Escala do Raio-X depende de audiência pequena (IG 256).', kind: 'risco_potencial' },
    ],
  },
  {
    name: 'Conversão',
    score: 2,
    evidence:
      'Números reais de vendas por produto no histórico: MAPA 3, Jornada 3 casais, Mentoria 0, Ebook A.R.M.A.S. 16 — processo comercial existente, mas sem taxa de fechamento registrada.',
    bottlenecks: [
      { text: 'Mentoria com 0 vendas registradas — oferta nunca fechou.', kind: 'comprovado' },
      { text: 'Processo comercial não documentado.', kind: 'comprovado' },
    ],
  },
  {
    name: 'Experiência dos clientes',
    score: 3,
    evidence:
      '3 cases com notas registradas na transcrição (José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10) — sinal positivo real; sem pesquisa de satisfação instrumentada.',
    bottlenecks: [
      { text: 'Pesquisa de experiência (CSAT/NPS) não instrumentada.', kind: 'risco_potencial' },
      {
        text: 'Notas dos cases não cobrem todos os alunos da Jornada.',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Retenção/indicação',
    score: 2,
    evidence: 'Sem programa de indicação ou métrica de churn registrada na transcrição ou no app.',
    bottlenecks: [{ text: 'Churn e indicação não medidos.', kind: 'comprovado' }],
  },
  {
    name: 'Estrutura operacional',
    score: 2,
    evidence:
      'Operação enxuta: 20h/semana do expert (registro real); infra de vendas YouTube + Hotmart; formalização (contador, advogado, contrato social) registrada como lacuna na transcrição.',
    bottlenecks: [
      { text: 'Contador e advogado ainda não contratados (lacuna da base).', kind: 'comprovado' },
      {
        text: 'Contrato social não formalizado (lacuna da base).',
        kind: 'comprovado',
      },
      { text: 'Funções e rotinas operacionais não formalizadas.', kind: 'risco_potencial' },
    ],
  },
  {
    name: 'Automação e tecnologia',
    score: 3,
    evidence:
      'App de growth com agenda com autopublicação (IG/FB/LinkedIn), relatórios com GA, agente IA nativo; infra de vendas YouTube + Hotmart definida na transcrição.',
    bottlenecks: [
      { text: 'TikTok/YouTube/X fora da automação (manual).', kind: 'comprovado' },
      { text: 'Sem CRM ou automação de nutrição de leads.', kind: 'risco_potencial' },
    ],
  },
  {
    name: 'Saúde financeira',
    score: 2,
    evidence:
      'Faturamento histórico real: R$ 2.400,40; capital disponível contraditório (R$ 1.000 × R$ 0, pendência registrada); sem P&L por produto.',
    bottlenecks: [
      {
        text: 'Capital disponível contraditório na transcrição (R$ 1.000 × R$ 0) — a confirmar.',
        kind: 'comprovado',
      },
      { text: 'Sem P&L por produto; ticket médio desconhecido.', kind: 'comprovado' },
      {
        text: 'Meta de R$ 1 mi/mês contraditória (faturamento × lucro) — CENÁRIO, nunca previsão.',
        kind: 'risco_potencial',
      },
    ],
  },
  {
    name: 'Dependência do expert',
    score: 2,
    evidence:
      '20h/semana do expert concentram conteúdo, entrega e vendas (registro real da transcrição); sem delegação registrada.',
    bottlenecks: [{ text: 'Sem backup de entrega e vendas além do expert.', kind: 'comprovado' }],
  },
] as MaturityDimension[]

// ---------------------------------------------------------------------------
// 3. Growth System — 9 pilares
// ---------------------------------------------------------------------------

export interface GrowthPillar {
  number: number
  name: string
  purpose: string
  design: string[]
  kpis: KpiDef[]
}

export interface KpiDef {
  name: string
  area: 'audiência' | 'aquisição' | 'vendas' | 'financeiro' | 'produtos'
  meaning: string
  formula: string
  cadence: string
  existsToday: boolean
}

export const PILLARS: GrowthPillar[] = [
  {
    number: 1,
    name: 'Posicionamento e Autoridade',
    purpose: 'Ser a referência em casamentos cristãos no Brasil.',
    design: [
      'Consolidar síntese oficial de missão/visão/promessa (pendência).',
      'Versionar ICP/Gate a cada revisão (hoje 1.1/1.2).',
      'Inventário de provas de autoridade.',
    ],
    kpis: [
      {
        name: 'Comparto de menções de marca',
        area: 'audiência',
        meaning: 'Frequência com que a marca aparece nas conversas do nicho.',
        formula: 'menções da marca / total de menções do nicho',
        cadence: 'mensal',
        existsToday: false,
      },
      {
        name: 'Provas de autoridade catalogadas',
        area: 'produtos',
        meaning: 'Resultados e depoimentos documentados e utilizáveis.',
        formula: 'contagem absoluta',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
  {
    number: 2,
    name: 'Conteúdo e Distribuição',
    purpose: 'Educar o mercado com o método MAPA/SARAR sem prometer milagre.',
    design: [
      'Calendário editorial por rede, alinhado à Agenda de Posts.',
      'Pilares de conteúdo alinhados à metodologia e à ética do projeto.',
      'Reaproveitamento entre redes (manual nas redes sem conector).',
    ],
    kpis: [
      {
        name: 'Alcance total',
        area: 'audiência',
        meaning: 'Pessoas alcançadas pelo conteúdo no período.',
        formula: 'soma do alcance das redes (métricas manuais/GA)',
        cadence: 'semanal',
        existsToday: true,
      },
      {
        name: 'Engajamento',
        area: 'audiência',
        meaning: 'Interações relativas ao alcance.',
        formula: 'interações / alcance',
        cadence: 'semanal',
        existsToday: true,
      },
    ],
  },
  {
    number: 3,
    name: 'Crescimento de Audiência',
    purpose: 'Aumentar o público qualificado por rede.',
    design: [
      'Estratégia dedicada por rede (hoje só métricas manuais).',
      'Colaborações e appearances no nicho cristão.',
    ],
    kpis: [
      {
        name: 'Novos seguidores',
        area: 'audiência',
        meaning: 'Crescimento líquido de audiência por rede.',
        formula: 'seguidores fim − seguidores início',
        cadence: 'mensal',
        existsToday: true,
      },
      {
        name: 'Taxa de crescimento de audiência',
        area: 'audiência',
        meaning: 'Velocidade relativa do crescimento.',
        formula: '(novos seguidores / seguidores início) × 100',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
  {
    number: 4,
    name: 'Captação de Leads',
    purpose: 'Transformar audiência em contatos qualificados pelas iscas digitais.',
    design: [
      'Instrumentar captura das iscas digitais existentes.',
      'Fluxo de nutrição ético (sem manipulação emocional).',
    ],
    kpis: [
      {
        name: 'Leads capturados',
        area: 'aquisição',
        meaning: 'Novos contatos no período.',
        formula: 'contagem absoluta',
        cadence: 'semanal',
        existsToday: false,
      },
      {
        name: 'Custo por lead',
        area: 'aquisição',
        meaning: 'Investimento de mídia por lead capturado.',
        formula: 'investimento em mídia / leads capturados',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
  {
    number: 5,
    name: 'Funil de Vendas',
    purpose: 'Levar o lead pelos degraus da escada até a oferta principal.',
    design: [
      'Mapear conversão entre os 6 degraus da escada.',
      'Oferta por degrau coerente com Gate 1.2.',
    ],
    kpis: [
      {
        name: 'Conversão por degrau',
        area: 'vendas',
        meaning: 'Percentual que avança de um degrau ao próximo.',
        formula: 'avançaram do degrau N / entraram no degrau N',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
  {
    number: 6,
    name: 'Operação Comercial',
    purpose: 'Processo de vendas documentado e repetível.',
    design: [
      'Documentar processo comercial atual (hoje não documentado).',
      'CRM leve para acompanhar casais em negociação.',
    ],
    kpis: [
      {
        name: 'Taxa de fechamento',
        area: 'vendas',
        meaning: 'Propostas fechadas sobre reuniões feitas.',
        formula: 'vendas / reuniões',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
  {
    number: 7,
    name: 'Automação e Tecnologia',
    purpose: 'Reduzir trabalho manual sem quebrar a ética e o toque humano.',
    design: [
      'Manter autopublicação IG/FB/LinkedIn; manual em TikTok/YouTube/X.',
      'Avaliar CRM e automação de nutrição na fase de Otimização.',
    ],
    kpis: [
      {
        name: 'Publicações automatizadas vs manuais',
        area: 'aquisição',
        meaning: 'Parcela do conteúdo publicada automaticamente.',
        formula: 'posts automáticos / posts totais',
        cadence: 'mensal',
        existsToday: true,
      },
    ],
  },
  {
    number: 8,
    name: 'Experiência, Retenção e Comunidade',
    purpose: 'Casais concluem, aplicam e recomendam — sem promessa de milagre.',
    design: [
      'Instrumentar pesquisa de experiência (NPS/CSAT).',
      'Programa de indicação alinhado à ética.',
    ],
    kpis: [
      {
        name: 'NPS',
        area: 'produtos',
        meaning: 'Recomendação líquida dos clientes.',
        formula: '% promotores − % detratores',
        cadence: 'por turma',
        existsToday: false,
      },
      {
        name: 'Churn',
        area: 'produtos',
        meaning: 'Casais que não concluem ou desistem.',
        formula: 'desistências / início de turma',
        cadence: 'por turma',
        existsToday: false,
      },
    ],
  },
  {
    number: 9,
    name: 'Gestão e Indicadores',
    purpose: 'Ritual de gestão com as 5 áreas de indicadores.',
    design: [
      'Ritual mensal de revisão das 5 áreas de indicadores.',
      'Decisões registradas na Matriz de Decisões.',
    ],
    kpis: [
      {
        name: 'Receita mensal',
        area: 'financeiro',
        meaning: 'Faturamento do período.',
        formula: 'soma das vendas do período',
        cadence: 'mensal',
        existsToday: false,
      },
      {
        name: 'Margem de lucro',
        area: 'financeiro',
        meaning: 'Parcela da receita que vira lucro.',
        formula: '(receita − custos) / receita',
        cadence: 'mensal',
        existsToday: false,
      },
      {
        name: 'CAC',
        area: 'financeiro',
        meaning: 'Custo de aquisição por cliente.',
        formula: 'investimento total / clientes novos',
        cadence: 'mensal',
        existsToday: false,
      },
    ],
  },
]

// ---------------------------------------------------------------------------
// 4. Metas e Cenários — R$ 1 milhão/mês é CENÁRIO, nunca previsão
// ---------------------------------------------------------------------------

export interface Scenario {
  name: 'Conservador' | 'Moderado' | 'Agressivo'
  premise: string
  assumptions: string[] // premissas explícitas — números "a definir" até confirmação
}

export const SCENARIOS: Scenario[] = [
  {
    name: 'Conservador',
    premise:
      'Crescimento lento e controlado, sem aumento de equipe; foco em validar funil e retenção antes de investir.',
    assumptions: [
      'Volume de clientes/mês: a definir (premissa pendente)',
      'Ticket médio: a definir (preços não confirmados)',
      'Mix: predominância do degrau 3 (produtos de entrada)',
      'Custos e margem: a definir com contabilidade',
      'Equipe: atual (proprietário + apoio operacional mínimo)',
    ],
  },
  {
    name: 'Moderado',
    premise: 'Funil validado e instrumentado, com mídia paga moderada e primeiro apoio comercial.',
    assumptions: [
      'Volume de clientes/mês: a definir',
      'Ticket médio: a definir',
      'Mix: entrada + Jornada como produto principal',
      'Custos: mídia + ferramentas + primeiro comercial',
      'Equipe: +1 comercial, +1 suporte/CS',
    ],
  },
  {
    name: 'Agressivo',
    premise:
      'Cenário de referência para a meta de R$ 1 milhão mensais — contradição faturamento × lucro pendente de confirmação; CENÁRIO, não previsão.',
    assumptions: [
      'Volume de clientes/mês: a definir em função do ticket',
      'Ticket médio: a definir (possível degrau premium — plano futuro)',
      'Mix: entrada → Jornada → Mentoria com boa conversão',
      'Custos: mídia agressiva, equipe completa, ferramentas',
      'Equipe: comercial, CS, conteúdo e operação delegados',
    ],
  },
]

export const GOAL_NOTE =
  'A meta de R$ 1 milhão mensais aparece na transcrição como FATURAMENTO BRUTO em um trecho e como LUCRO LÍQUIDO em outro — contradição registrada na Matriz e em Lacunas, pendente de confirmação do proprietário. Até lá, é tratada como CENÁRIO de longo prazo, nunca previsão garantida; todas as premissas seguem "a definir" até que preços, custos e margens reais sejam confirmados.'

// ---------------------------------------------------------------------------
// 5. Plano de Execução — 4 fases
// ---------------------------------------------------------------------------

export interface PhaseAction {
  objective: string
  rationale: string
  priority: 'alta' | 'média' | 'baixa'
  deadline: string
  successIndicator: string
  dependencies: string
  doneWhen: string
}

export interface ExecutionPhase {
  number: 1 | 2 | 3 | 4
  name: string
  goal: string
  rule: string
  actions: PhaseAction[]
}

export const PHASES: ExecutionPhase[] = [
  {
    number: 1,
    name: 'Estruturação',
    goal: 'Fechar as lacunas de base (identidade, preços, estrutura societária) e instrumentar o mínimo de medição.',
    rule: 'Maior impacto com menor custo/complexidade — nada de mídia paga ainda.',
    actions: [
      {
        objective: 'Consolidar síntese oficial de missão/visão/promessa/marca',
        rationale: 'Nenhum material público deve nascer antes disso.',
        priority: 'alta',
        deadline: 'Semana 1-2',
        successIndicator:
          'Texto oficial aprovado pelo proprietário e registrado na base de conhecimento.',
        dependencies: 'Decisão do proprietário sobre o texto oficial.',
        doneWhen: 'Registro "confirmado" na base de conhecimento e em uso nos materiais.',
      },
      {
        objective: 'Confirmar preços e condições comerciais de todos os produtos',
        rationale: 'Sem ticket não há cenário financeiro.',
        priority: 'alta',
        deadline: 'Semana 1-2',
        successIndicator: 'Tabela de preços registrada na base de conhecimento.',
        dependencies: 'Nenhuma.',
        doneWhen: 'Preços vigentes e históricos documentados.',
      },
      {
        objective: 'Iniciar medição dos indicadores base (leads, conversões, receita)',
        rationale: '"Começar a medir" é a regra para indicadores inexistentes hoje.',
        priority: 'alta',
        deadline: 'Semana 3-4',
        successIndicator: 'Primeira medição mensal registrada nas 5 áreas.',
        dependencies: 'Preços confirmados (para receita e ticket).',
        doneWhen: 'Planilha/relatório mensal rodando por 1 ciclo.',
      },
      {
        objective: 'Formalizar estrutura societária/jurídica/contábil com profissionais',
        rationale: 'Nunca apresentar como resolvido o que depende de validação profissional.',
        priority: 'média',
        deadline: 'Mês 1-2',
        successIndicator: 'Diagnóstico profissional (contadora/advogado) em mãos.',
        dependencies: 'Nenhuma.',
        doneWhen: 'Plano de formalização aprovado e em execução.',
      },
    ],
  },
  {
    number: 2,
    name: 'Validação',
    goal: 'Validar funil e oferta com tráfego real, sem escalar processo não validado.',
    rule: 'Regra do usuário: não escalar processo não validado.',
    actions: [
      {
        objective: 'Instrumentar captura → nutrição → oferta das iscas digitais',
        rationale: 'Funil hoje não instrumentado — impossível validar sem medição.',
        priority: 'alta',
        deadline: 'Mês 2-3',
        successIndicator: 'Conversão etapa-a-etapa medida por 1 ciclo completo.',
        dependencies: 'Indicadores base rodando (Fase 1).',
        doneWhen: 'Funil instrumentado com números reais por degrau.',
      },
      {
        objective: 'Validar oferta do degrau 3 e da Jornada com tráfego real',
        rationale: 'Validação antes de escala, conforme regra do proprietário.',
        priority: 'alta',
        deadline: 'Mês 3-4',
        successIndicator: 'Conversão de oferta ≥ meta definida pelo proprietário.',
        dependencies: 'Funil instrumentado.',
        doneWhen: 'Oferta validada por ao menos 1 ciclo de vendas.',
      },
      {
        objective: 'Documentar processo comercial',
        rationale: 'Base para delegar vendas na fase de Otimização.',
        priority: 'média',
        deadline: 'Mês 3-4',
        successIndicator: 'Playbook comercial escrito e em uso.',
        dependencies: 'Vendas acontecendo para observar o processo real.',
        doneWhen: 'Playbook revisado após 1 ciclo de uso.',
      },
    ],
  },
  {
    number: 3,
    name: 'Otimização',
    goal: 'Melhorar o que já funciona antes de ampliar: conversão, retenção e automação.',
    rule: 'Só entra nesta fase o que foi validado na Fase 2.',
    actions: [
      {
        objective: 'Otimizar a etapa de menor conversão do funil',
        rationale: 'Gargalo comprovado pela medição da Fase 2.',
        priority: 'alta',
        deadline: 'Mês 4-6',
        successIndicator: 'Melhora mensurável na etapa escolhida.',
        dependencies: 'Funil validado e medido.',
        doneWhen: '2 ciclos consecutivos com melhora.',
      },
      {
        objective: 'Instrumentar NPS/churn por turma',
        rationale: 'Retenção hoje não medida.',
        priority: 'alta',
        deadline: 'Mês 4-5',
        successIndicator: 'NPS e churn medidos nas turmas seguintes.',
        dependencies: 'Turmas em andamento.',
        doneWhen: '1 turma completa com NPS e churn medidos.',
      },
      {
        objective: 'Avaliar CRM e automação de nutrição',
        rationale: 'Reduzir dependência do proprietário sem perder o toque humano.',
        priority: 'média',
        deadline: 'Mês 5-6',
        successIndicator: 'Decisão registrada na Matriz de Decisões.',
        dependencies: 'Processo comercial documentado.',
        doneWhen: 'Ferramenta escolhida ou descartada com justificativa.',
      },
    ],
  },
  {
    number: 4,
    name: 'Escala',
    goal: 'Ampliar somente o que está validado e otimizado — mídia, equipe e novos degraus.',
    rule: 'Regra do usuário: não escalar processo não validado.',
    actions: [
      {
        objective: 'Escalar mídia paga no funil validado',
        rationale: 'Só com conversão comprovada — nunca antes.',
        priority: 'alta',
        deadline: 'Mês 6+',
        successIndicator: 'CAC estável com volume crescente.',
        dependencies: 'Fase 3 concluída para o funil alvo.',
        doneWhen: '3 meses consecutivos com CAC dentro da meta.',
      },
      {
        objective: 'Contratar/comissionar primeiro comercial',
        rationale: 'Reduzir dependência do expert nas vendas.',
        priority: 'alta',
        deadline: 'Mês 6-8',
        successIndicator: 'Comercial fechando vendas com o playbook.',
        dependencies: 'Playbook comercial validado.',
        doneWhen: 'Vendas acontecendo sem o proprietário.',
      },
      {
        objective: 'Avaliar degrau premium (imersão/retiros — plano futuro)',
        rationale: 'Só com a escada atual validada.',
        priority: 'baixa',
        deadline: 'Mês 8+',
        successIndicator: 'Demanda medida (lista de espera real).',
        dependencies: 'Escada validada e operação delegada.',
        doneWhen: 'Decisão registrada na Matriz de Decisões.',
      },
    ],
  },
]

// ---------------------------------------------------------------------------
// 6. Lacunas — contexto para a seção (a lista vem da coleção growth_gaps)
// ---------------------------------------------------------------------------

export function gapKindLabel(kind: GrowthGap['kind']): string {
  if (kind === 'contradicao') return 'Contradição'
  if (kind === 'confirmacao') return 'A confirmar'
  return 'Informação ausente'
}

export function decisionsSummary(decisions: DecisionRecord[]): {
  classification: DecisionRecord['classification']
  count: number
}[] {
  return DECISION_CLASSIFICATIONS.map((c) => ({
    classification: c,
    count: decisions.filter((d) => d.classification === c).length,
  })).filter((x) => x.count > 0)
}

// CompanyForm é importado para tipagem cruzada do contexto; reexport para uso.
export type { CompanyForm }
