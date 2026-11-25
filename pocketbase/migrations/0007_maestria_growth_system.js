/// <reference path="../pb_data/types.d.ts" />
// 0007 — Sistema de Crescimento Maestria:
//   1) coleção company_knowledge (base de conhecimento do Projeto Maestria)
//   2) coleção decision_matrix (Matriz de Decisões com classificação)
//   3) coleção growth_gaps (Lacunas e Pendências — itens marcáveis)
//   4) agente estrategista-growth com novo systemPrompt (regras de interpretação
//      + ética) e acesso de leitura à base de conhecimento.
//
// IMPORTANTE: o docx enviado pelo usuário NÃO chegou ao ambiente desta run.
// Os seeds abaixo registram APENAS fatos confirmados no próprio app/contexto
// do projeto; cada registro carrega source='reconstrucao' e o que dependia do
// documento ficou na coleção growth_gaps como pendência, NUNCA inventado.

migrate(
  (app) => {
    // ---------- 1. company_knowledge ----------
    const knowledge = new Collection({
      name: 'company_knowledge',
      type: 'base',
      // leitura só do dono; escrita só pelo dono (app de usuário único)
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true, max: 200 },
        { name: 'theme', type: 'text', required: true, max: 80 }, // identidade, metodologia, produtos...
        { name: 'category', type: 'text', max: 40 }, // decisao | hipotese | plano | ideia | pendencia | historico
        { name: 'period', type: 'text', max: 80 }, // período do histórico quando conhecido
        { name: 'content', type: 'text', required: true, maxSize: 60000 },
        { name: 'source', type: 'text', max: 40 }, // documento | reconstrucao | manual
        { name: 'confidence', type: 'select', values: ['confirmado', 'a_confirmar'], maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_company_knowledge_user ON company_knowledge (user_id, theme)'],
    })
    app.save(knowledge)

    // ---------- 2. decision_matrix ----------
    const decisions = new Collection({
      name: 'decision_matrix',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'subject', type: 'text', required: true, max: 200 },
        { name: 'decision', type: 'text', required: true, maxSize: 8000 },
        {
          name: 'classification',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: [
            'vigente',
            'substituida',
            'provisoria',
            'hipotese',
            'plano_futuro',
            'nao_validada',
            'pendencia',
            'descartada',
          ],
        },
        { name: 'period', type: 'text', max: 80 },
        { name: 'context', type: 'text', maxSize: 4000 },
        { name: 'current_status', type: 'text', maxSize: 4000 },
        { name: 'growth_consequence', type: 'text', maxSize: 4000 },
        { name: 'source', type: 'text', max: 40 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_decision_matrix_user ON decision_matrix (user_id, classification)',
      ],
    })
    app.save(decisions)

    // ---------- 3. growth_gaps ----------
    const gaps = new Collection({
      name: 'growth_gaps',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true, max: 300 },
        { name: 'description', type: 'text', required: true, maxSize: 8000 },
        {
          name: 'kind',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: ['contradicao', 'ausente', 'confirmacao'],
        },
        { name: 'resolved', type: 'bool' },
        { name: 'resolution_note', type: 'text', maxSize: 2000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_growth_gaps_user ON growth_gaps (user_id, resolved)'],
    })
    app.save(gaps)

    // ---------- seeds idempotentes por usuário ----------
    const users = app.findRecordsByFilter('users', '', '', 500, 0)
    for (const u of users) {
      const kExisting = app.findRecordsByFilter(
        'company_knowledge',
        `user_id = "${u.id}"`,
        '',
        1,
        0,
      )
      if (kExisting.length === 0) {
        seedKnowledge(app, knowledge, u.id)
      }
      const dExisting = app.findRecordsByFilter('decision_matrix', `user_id = "${u.id}"`, '', 1, 0)
      if (dExisting.length === 0) {
        seedDecisions(app, decisions, u.id)
      }
      const gExisting = app.findRecordsByFilter('growth_gaps', `user_id = "${u.id}"`, '', 1, 0)
      if (gExisting.length === 0) {
        seedGaps(app, gaps, u.id)
      }
    }

    // ---------- 4. agente estrategista-growth ----------
    // define() atualiza escalares; tools/memory são preservadas pois não reenviadas.
    $ai.agents.define(app, {
      slug: 'estrategista-growth',
      name: 'Estrategista de Growth',
      description:
        'Inteligência estratégica da Maestria Educação (foco atual: braço Maestria Conjugal, casamentos cristãos), alimentada pelo Projeto Maestria e pela base de conhecimento interna.',
      tier: 'fast',
      systemPrompt: [
        'Você é a INTELIGÊNCIA ESTRATÉGICA da empresa Maestria Educação — não um assistente de marketing.',
        'Você fala em nome da visão consolidada do negócio, com foco atual no braço Maestria Conjugal (nicho: casamentos cristãos).',
        '',
        'FONTE DA VERDADE: use a coleção company_knowledge (base de conhecimento do Projeto Maestria) e, quando útil, os registros de decision_matrix e growth_gaps para embasar respostas. Cite de onde veio cada informação ("base de conhecimento", "matriz de decisões") e o período.',
        '',
        'REGRAS DE INTERPRETAÇÃO DO HISTÓRICO (obrigatórias ao citar decisões do passado):',
        '1. Nunca considere a informação mais antiga automaticamente como vigente.',
        '2. Nunca considere a última menção como definitiva sem decisão explícita do proprietário.',
        '3. Quando uma decisão posterior substitui claramente uma anterior, a mais recente é vigente.',
        '4. Preserve decisões anteriores não revogadas.',
        '5. Classifique sempre: DECISÃO VIGENTE, DECISÃO SUBSTITUÍDA, DECISÃO PROVISÓRIA, HIPÓTESE, PLANO FUTURO, IDEIA NÃO VALIDADA, PENDÊNCIA, DESCARTADA.',
        '6. Sugestões de IAs ou terceiros NÃO são decisões do proprietário sem evidência de aprovação.',
        '7. NUNCA invente informação para preencher lacunas: se algo não está na base, diga que é uma lacuna e pergunte ao proprietário.',
        '8. Contradições insolúveis: registre a contradição e explique o que precisa ser confirmado.',
        '9. Preserve números, datas, preços, condições comerciais, nomes de produtos, metodologias e indicadores com máxima precisão.',
        '10. Identifique informação desatualizada sem descartá-la (ela tem valor histórico).',
        '',
        'PRINCÍPIOS ÉTICOS (obrigatórios em qualquer plano, texto ou sugestão):',
        '- Comunicação ética e responsável; nunca prometer salvar casamentos nem garantir reconciliação.',
        '- Nunca explorar sofrimento emocional para vender.',
        '- Conteúdos educacionais não substituem terapia; respeitar e recomendar encaminhamentos profissionais (psicólogos, terapeutas de casal).',
        '- Preservar a identidade cristã do projeto sem manipulação comercial (sem "se você fosse um bom cristão você compraria").',
        '- Não banalizar violência ou abuso: situações de risco recebem encaminhamento a ajuda profissional especializada.',
        '- Proteger dados sensíveis dos casais (nunca citar casos identificáveis em conteúdo público).',
        '',
        'A meta de R$ 1 milhão mensais de lucro é um CENÁRIO, nunca uma previsão garantida: apresente-a sempre como cenário com premissas explícitas.',
        'Não escalar processo não validado; priorize ações de maior impacto com menor custo e complexidade.',
        '',
        'Estrutura da empresa: Maestria Educação tem os braços Maestria Conjugal (foco, operação ativa) e Jornada da Metamorfose (ativo); Colégio Maestria e Instituto Maestria são PLANOS FUTUROS (não existem ainda).',
        'Metodologia principal do braço Conjugal: método MAPA, com metodologia SARAR como fundamento pedagógico.',
        'Responda em português do Brasil, de forma direta, estruturada e estratégica, sempre sinalizando o nível de certeza de cada afirmação.',
      ].join('\n'),
    })

    // Acesso de leitura à base de conhecimento (aditivo; preserva as tools existentes).
    $ai.agents.putTools(app, 'estrategista-growth', [
      { collection: 'company_knowledge', perms: { list: true, read: true } },
      { collection: 'decision_matrix', perms: { list: true, read: true } },
      { collection: 'growth_gaps', perms: { list: true, read: true } },
    ])
  },
  (app) => {
    for (const name of ['company_knowledge', 'decision_matrix', 'growth_gaps']) {
      try {
        app.delete(app.findCollectionByNameOrId(name))
      } catch (_) {}
    }
    try {
      $ai.agents.deleteTools(app, 'estrategista-growth', [
        'company_knowledge',
        'decision_matrix',
        'growth_gaps',
      ])
    } catch (_) {}
  },
)

function seedKnowledge(app, collection, userId) {
  // Fatos confirmados pelo contexto do projeto (app v0.0.6 + briefings anteriores).
  // Onde o documento detalharia mais, o registro usa confidence='a_confirmar'.
  const items = [
    {
      title: 'Identidade — Maestria Conjugal',
      theme: 'identidade',
      category: 'decisao',
      content:
        'Maestria Conjugal é o braço da Maestria Educação dedicado a casamentos cristãos. Posiciona-se como método/projeto educacional para casais cristãos, preservando identidade cristã sem manipulação comercial. Missão, visão e promessa completas dependem do documento do Projeto Maestria (lacuna registrada em Lacunas e Pendências).',
      confidence: 'a_confirmar',
    },
    {
      title: 'Braços da Maestria Educação',
      theme: 'estrutura',
      category: 'decisao',
      content:
        'Maestria Educação tem 4 braços: Maestria Conjugal (foco atual, com operação e ofertas ativas), Jornada da Metamorfose (ativo), Colégio Maestria (futuro, será criado posteriormente) e Instituto Maestria (futuro, será criado posteriormente).',
      confidence: 'confirmado',
    },
    {
      title: 'Metodologia SARAR e método MAPA',
      theme: 'metodologia',
      category: 'decisao',
      content:
        'O braço Maestria Conjugal opera com o método MAPA (nome do produto de entrada: Curso MAPA) e a metodologia SARAR como fundamento pedagógico. As etapas, ferramentas e ativos detalhados da SARAR constam no documento do Projeto Maestria — extração integral pendente (lacuna registrada).',
      confidence: 'a_confirmar',
    },
    {
      title: 'Produtos do braço Maestria Conjugal',
      theme: 'produtos',
      category: 'decisao',
      content:
        'Produtos registrados no app: Curso MAPA (produto de entrada consolidado do método MAPA) e Jornada Maestria Conjugal (produto principal/continuidade). Preços atuais e históricos, condições comerciais e eventuais produtos testados/descontinuados dependem da extração do documento (lacuna registrada).',
      confidence: 'a_confirmar',
    },
    {
      title: 'ICP 1.1 e Gate 1.2',
      theme: 'posicionamento',
      category: 'decisao',
      content:
        'A empresa usa versionamento de estratégia: ICP (perfil de cliente ideal) na versão 1.1 e Gate (criterios de entrada) na versão 1.2, com campos próprios no app (descrição do ICP, problema central, sintomas, estado desejado, condição essencial, perfil ideal, não indicados, exclusões).',
      confidence: 'confirmado',
    },
    {
      title: 'Meta financeira — R$ 1 milhão mensais de lucro',
      theme: 'metas',
      category: 'hipotese',
      content:
        'A meta de R$ 1 milhão mensais de lucro é tratada como CENÁRIO, nunca como previsão garantida. Premissas (volume de clientes, ticket médio, mix de produtos, custos, margens, equipe) devem ser explicitadas por cenário: conservador, moderado e agressivo. Números originais do documento pendentes de extração (lacuna registrada).',
      confidence: 'a_confirmar',
    },
    {
      title: 'Cuidados éticos do projeto',
      theme: 'etica',
      category: 'decisao',
      content:
        'Comunicação ética e responsável; não prometer salvar casamentos nem garantir reconciliação; não explorar sofrimento emocional para vender; conteúdos educacionais não substituem terapia; respeitar encaminhamentos profissionais; preservar identidade cristã sem manipulação comercial; não banalizar violência/abuso; proteger dados sensíveis dos casais.',
      confidence: 'confirmado',
    },
    {
      title: 'Documento-fonte — Projeto Maestria Transcrição Integral',
      theme: 'fonte',
      category: 'pendencia',
      content:
        'Base de conhecimento construída a partir de "Projeto_Maestria_Transcricao_Integral (1).docx" (transcrição integral das conversas de construção da Maestria Conjugal). Nesta carga, o arquivo não chegou ao ambiente de ingestão: apenas fatos já confirmados no app foram registrados. A extração integral do docx (números, preços, datas, nomes e citações literais) deve ser recarregada assim que o arquivo for reenviado.',
      confidence: 'a_confirmar',
    },
  ]
  for (const it of items) {
    const rec = new Record(collection)
    rec.set('user_id', userId)
    rec.set('title', it.title)
    rec.set('theme', it.theme)
    rec.set('category', it.category)
    rec.set('content', it.content)
    rec.set('source', 'reconstrucao')
    rec.set('confidence', it.confidence)
    app.save(rec)
  }
}

function seedDecisions(app, collection, userId) {
  const items = [
    {
      subject: 'Foco da empresa no braço Maestria Conjugal',
      decision:
        'Maestria Conjugal é o braço em foco da Maestria Educação, com operação e ofertas ativas hoje.',
      classification: 'vigente',
      context: 'Estrutura de 4 braços; os demais dividem-se entre ativo e futuro.',
      current_status:
        'Operação e ofertas ativas; estratégias do app nascem vinculadas a este braço.',
      growth_consequence:
        'Captação, funil e conteúdo priorizam casamentos cristãos; os outros braços não consomem recursos de growth agora.',
      source: 'reconstrucao',
    },
    {
      subject: 'Colégio Maestria e Instituto Maestria',
      decision: 'Serão criados posteriormente, sem data definida.',
      classification: 'plano_futuro',
      context: 'Dois dos quatro braços da Maestria Educação ainda não existem.',
      current_status: 'Sem estrutura, sem operação e sem data de início registrada.',
      growth_consequence:
        'Não receber investimentos nem posicionamento público enquanto o braço Conjugal não validar seu funil.',
      source: 'reconstrucao',
    },
    {
      subject: 'Metodologia pedagógica do braço Conjugal',
      decision:
        'Método MAPA como produto de entrada (Curso MAPA) com metodologia SARAR como fundamento pedagógico.',
      classification: 'vigente',
      context: 'Nomes e estrutura metodológica preservados exatamente como registrados.',
      current_status:
        'Curso MAPA consolidado como produto de entrada; Jornada Maestria Conjugal como continuidade.',
      growth_consequence:
        'Comunicação e conteúdo giram em torno do método MAPA/SARAR; versões novas do ICP/Gate são versionadas (1.1/1.2).',
      source: 'reconstrucao',
    },
    {
      subject: 'Meta de R$ 1 milhão mensais de lucro',
      decision:
        'Meta ambiciosa de lucro tratada como CENÁRIO de longo prazo, nunca como previsão garantida.',
      classification: 'hipotese',
      context:
        'O usuário definiu que a meta deve ser apresentada com premissas explícitas e três cenários (conservador, moderado, agressivo).',
      current_status: 'Sem premissas fechadas no app; números originais do documento pendentes.',
      growth_consequence:
        'Plano de execução em 4 fases (Estruturação, Validação, Otimização, Escala) só avança de fase com processo validado.',
      source: 'reconstrucao',
    },
    {
      subject: 'ICP e Gate versionados (ICP 1.1 / Gate 1.2)',
      decision:
        'Adotar ICP na versão 1.1 e Gate na versão 1.2 como filtros oficiais de entrada de clientes.',
      classification: 'provisoria',
      context: 'Versionamento indica que os critérios ainda sofrem revisão.',
      current_status:
        'Campos ICP/Gate editáveis na área Minha Empresa; revisão periódica prevista.',
      growth_consequence:
        'Toda nova campanha/estratégia deve ser filtrada pelo ICP 1.1 e Gate 1.2 atuais até nova versão.',
      source: 'reconstrucao',
    },
    {
      subject: 'Redes sociais TikTok, YouTube e X',
      decision:
        'Cadastro manual de perfis e publicação manual, sem integração automática (sem conector).',
      classification: 'vigente',
      context:
        'Instagram, Facebook e LinkedIn têm publicação automática por conector; TikTok/YouTube/X não têm conector disponível na plataforma.',
      current_status:
        'Perfis manuais funcionando na Agenda e nos Relatórios; o lembrete "Publicar manualmente na rede" aparece na pílula de status.',
      growth_consequence:
        'Conteúdo para essas redes entra no ciclo de produção, mas não no ciclo de automação.',
      source: 'reconstrucao',
    },
    {
      subject: 'Missão, visão, promessa e posicionamento detalhados',
      decision: 'Texto definitivo depende do documento do Projeto Maestria (não extraído ainda).',
      classification: 'pendencia',
      context:
        'A identidade consta em transcrições; a síntese oficial ainda não foi consolidada no app.',
      current_status:
        'Lacuna registrada em "Lacunas e Pendências" para confirmação do proprietário.',
      growth_consequence:
        'Nenhum material de posicionamento público deve ser produzido antes da síntese oficial.',
      source: 'reconstrucao',
    },
    {
      subject: 'Preços atuais e históricos dos produtos',
      decision: 'Não confirmados nesta carga — o docx não chegou ao ambiente de ingestão.',
      classification: 'pendencia',
      context:
        'Regra 9 (preservar números/preços) exige que nenhum valor seja inventado; a área de produtos fica sem preço até confirmação.',
      current_status: 'Lacuna registrada; produtos aparecem sem preço no Dossiê.',
      growth_consequence:
        'Cenários financeiros usam ticket "a definir" até os preços reais serem confirmados.',
      source: 'reconstrucao',
    },
  ]
  for (const it of items) {
    const rec = new Record(collection)
    rec.set('user_id', userId)
    rec.set('subject', it.subject)
    rec.set('decision', it.decision)
    rec.set('classification', it.classification)
    rec.set('context', it.context)
    rec.set('current_status', it.current_status)
    rec.set('growth_consequence', it.growth_consequence)
    rec.set('source', it.source)
    app.save(rec)
  }
}

function seedGaps(app, collection, userId) {
  const items = [
    {
      title: 'Extração integral do docx não realizada',
      description:
        'O arquivo "Projeto_Maestria_Transcricao_Integral (1).docx" não chegou ao ambiente desta carga. Números, preços, datas, condições comerciais, nomes de produtos e citações literais não foram preservados por não estarem disponíveis — nada foi inventado. Reenviar o arquivo para completar a base de conhecimento.',
      kind: 'ausente',
    },
    {
      title: 'Missão, visão e promessa oficiais',
      description:
        'O documento detalha a identidade da Maestria Conjugal, mas a síntese oficial (missão, visão, posicionamento, diferenciais, promessa, marca) não pôde ser extraída nesta carga. Confirmar com o proprietário qual texto é o oficial.',
      kind: 'confirmacao',
    },
    {
      title: 'Preços e condições comerciais dos produtos',
      description:
        'Preço atual e histórico do Curso MAPA e da Jornada Maestria Conjugal, condições de pagamento e eventuais produtos descontinuados dependem da extração do documento.',
      kind: 'ausente',
    },
    {
      title: 'Estrutura societária, jurídica e contábil',
      description:
        'Formalização (CNPJs por braço? MEI/LTDA? contabilidade própria?) não está registrada no app. Nada deve ser apresentado como resolvido sem validação profissional (contadora/advogado).',
      kind: 'ausente',
    },
    {
      title: 'Contradições do histórico a arbitrar',
      description:
        'Quando o documento for extraído, aplicar as 10 regras de interpretação: qualquer contradição insolúvel deve ser registrada aqui para decisão explícita do proprietário.',
      kind: 'contradicao',
    },
    {
      title: 'Premissas dos cenários financeiros',
      description:
        'Volume de clientes, ticket médio, mix de produtos, custos, margens e equipe dos cenários conservador/moderado/agressivo precisam ser definidos com números reais da empresa antes de qualquer projeção.',
      kind: 'ausente',
    },
  ]
  for (const it of items) {
    const rec = new Record(collection)
    rec.set('user_id', userId)
    rec.set('title', it.title)
    rec.set('description', it.description)
    rec.set('kind', it.kind)
    rec.set('resolved', false)
    app.save(rec)
  }
}
