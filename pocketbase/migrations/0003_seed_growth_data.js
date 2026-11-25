/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
    const strategiesCollection = app.findCollectionByNameOrId('strategies')
    const stagesCollection = app.findCollectionByNameOrId('stages')
    const publicationsCollection = app.findCollectionByNameOrId('publications')
    const socialProfilesCollection = app.findCollectionByNameOrId('social_profiles')
    const metricsCollection = app.findCollectionByNameOrId('metrics')
    const notificationsCollection = app.findCollectionByNameOrId('notifications')
    const subscriptionsCollection = app.findCollectionByNameOrId('subscriptions')

    // Seed default user
    let adminUser
    try {
      adminUser = app.findAuthRecordByEmail('_pb_users_auth_', 'sr.fabriciosantos1@gmail.com')
    } catch (_) {
      adminUser = new Record(usersCollection)
      adminUser.setEmail('sr.fabriciosantos1@gmail.com')
      adminUser.setPassword('Skip@Pass')
      adminUser.setVerified(true)
      adminUser.set('name', 'Fabrício Santos')
      app.save(adminUser)
    }

    // Check if strategy already seeded
    const existingStrategies = app.findRecordsByFilter(
      'strategies',
      `user_id = "${adminUser.id}"`,
      '-created',
      1,
      0,
    )
    if (existingStrategies.length > 0) return

    // 1. Seed strategy
    const strat = new Record(strategiesCollection)
    strat.set('user_id', adminUser.id)
    strat.set('name', 'Estratégia Mestre de Autoridade')
    strat.set('expert', 'Fabrício Santos')
    strat.set('niche', 'Consultoria e Educação de Negócios Digitais')
    strat.set('offer', 'Mentoria High-Ticket de Escala para Criadores e Líderes')
    strat.set('objective', 'Alcançar 100k seguidores qualificados e R$ 250k em vendas no trimestre')
    strat.set('current_stage', 'Produção')
    strat.set('status', 'em_andamento')
    strat.set('progress', 42)
    app.save(strat)

    // 2. Seed 7 stages
    const stageTemplates = [
      {
        order: 1,
        title: 'Posicionamento',
        description:
          'Definição da Proposta Única de Valor (PUV), tom de voz e mapa de diferenciação frente aos concorrentes do nicho.',
        completed: true,
        notes:
          'Tom de voz estabelecido como analítico, direto e provocativo. Posicionado como autoridade prática em escala e growth.',
        checklist: [
          {
            id: '1-1',
            text: 'Mapear 3 concorrentes diretos e identificar brechas de posicionamento',
            completed: true,
          },
          {
            id: '1-2',
            text: 'Definir persona pagante e critérios de qualificação de leads',
            completed: true,
          },
          {
            id: '1-3',
            text: 'Escrever a PUV (Proposta Única de Valor) em 1 parágrafo',
            completed: true,
          },
          {
            id: '1-4',
            text: 'Ajustar bio e destaques das redes sociais principais',
            completed: true,
          },
        ],
      },
      {
        order: 2,
        title: 'Planejamento',
        description:
          'Arquitetura dos pilares de autoridade, frequência de postagens e matriz de distribuição por rede.',
        completed: true,
        notes:
          'Matriz 60% autoridade / 25% educação profunda / 15% pitch indireto. Frequência: 5x/semana Instagram e LinkedIn.',
        checklist: [
          { id: '2-1', text: 'Definir 4 pilares temáticos semanais', completed: true },
          {
            id: '2-2',
            text: 'Estruturar calendário mensal com temas e objetivos de cada semana',
            completed: true,
          },
          { id: '2-3', text: 'Definir banco de ganchos (hooks) de alta retenção', completed: true },
        ],
      },
      {
        order: 3,
        title: 'Produção',
        description:
          'Gravação, redação de carrosséis e copywriting focado em retenção dos primeiros segundos.',
        completed: false,
        notes:
          'Gravando lote de 8 Reels com ganchos visuais e preparando carrosséis em formato slide clean com visual tech.',
        checklist: [
          {
            id: '3-1',
            text: 'Roteirizar 10 ganchos visuais para Reels/Vídeos curtos',
            completed: true,
          },
          {
            id: '3-2',
            text: 'Escrever 4 carrosséis profundos com frameworks práticos',
            completed: true,
          },
          { id: '3-3', text: 'Editar e aprovar os vídeos da quinzena', completed: false },
          {
            id: '3-4',
            text: 'Preparar artes e carrosséis no tema noturno com alto contraste',
            completed: false,
          },
        ],
      },
      {
        order: 4,
        title: 'Distribuição',
        description:
          'Multiplicação de canais, adaptação de copy para LinkedIn e ativação de horários de alto tráfego.',
        completed: false,
        notes:
          'Transformar carrosséis do Instagram em PDFs nativos para LinkedIn com histórias pessoais.',
        checklist: [
          {
            id: '4-1',
            text: 'Agendar publicações da quinzena nas redes principais',
            completed: false,
          },
          {
            id: '4-2',
            text: 'Configurar posts nativos em formato carrossel no LinkedIn',
            completed: false,
          },
          {
            id: '4-3',
            text: 'Reciclar conteúdos de topo de funil nos Stories e Grupos',
            completed: false,
          },
        ],
      },
      {
        order: 5,
        title: 'Crescimento',
        description:
          'Estratégia de viralização intencional, colaborações entre experts e amplificação via anúncios pontuais.',
        completed: false,
        notes: 'Mapear 3 parceiros de nicho complementar para lives compartilhadas em conjunto.',
        checklist: [
          { id: '5-1', text: 'Realizar colab com expert de audiência cruzada', completed: false },
          {
            id: '5-2',
            text: 'Impulsionar os 2 melhores posts orgânicos para novos públicos',
            completed: false,
          },
          {
            id: '5-3',
            text: 'Criar isca digital de alto valor para captura de contatos',
            completed: false,
          },
        ],
      },
      {
        order: 6,
        title: 'Conversão',
        description:
          'Transição suave para chamada de aplicação, direct e funil de vendas consultivo para a mentoria.',
        completed: false,
        notes: 'Script de qualificação no direct estruturado em 4 perguntas essenciais.',
        checklist: [
          { id: '6-1', text: 'Definir CTA específico para abertura de vagas', completed: false },
          {
            id: '6-2',
            text: 'Publicar sequência de stories com prova social e quebra de objeções',
            completed: false,
          },
          {
            id: '6-3',
            text: 'Realizar pitch direto direcionando para o formulário de aplicação',
            completed: false,
          },
        ],
      },
      {
        order: 7,
        title: 'Análise',
        description:
          'Revisão dos KPIs de alcance, taxa de salvamento, leads gerados e custo de aquisição.',
        completed: false,
        notes: 'Análise prevista para o fim do mês corrente.',
        checklist: [
          {
            id: '7-1',
            text: 'Tabular métricas de engajamento e taxa de salvamento por pilar',
            completed: false,
          },
          {
            id: '7-2',
            text: 'Calcular taxa de conversão de direct para formulário de mentoria',
            completed: false,
          },
          {
            id: '7-3',
            text: 'Documentar aprendizados e ajustar o plano para o próximo ciclo',
            completed: false,
          },
        ],
      },
    ]

    for (const t of stageTemplates) {
      const s = new Record(stagesCollection)
      s.set('user_id', adminUser.id)
      s.set('strategy_id', strat.id)
      s.set('order', t.order)
      s.set('title', t.title)
      s.set('description', t.description)
      s.set('completed', t.completed)
      s.set('notes', t.notes)
      s.set('checklist', JSON.stringify(t.checklist))
      app.save(s)
    }

    // 3. Seed social profiles
    const profiles = [
      {
        network: 'instagram',
        username: '@fabricio.growth',
        profile_url: 'https://instagram.com/fabricio.growth',
      },
      {
        network: 'linkedin',
        username: 'fabriciosantos-growth',
        profile_url: 'https://linkedin.com/in/fabriciosantos-growth',
      },
      {
        network: 'facebook',
        username: 'fabricio.estrategias',
        profile_url: 'https://facebook.com/fabricio.estrategias',
      },
    ]
    for (const p of profiles) {
      const rec = new Record(socialProfilesCollection)
      rec.set('user_id', adminUser.id)
      rec.set('network', p.network)
      rec.set('username', p.username)
      rec.set('profile_url', p.profile_url)
      app.save(rec)
    }

    // 4. Seed publications (some scheduled in the future, one ready)
    const now = new Date()
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
    const nextWeek = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
    const pastOne = new Date(now.getTime() - 2 * 60 * 60 * 1000)

    const pubs = [
      {
        caption:
          '3 erros silenciosos que impedem experts de cobrarem R$ 10.000 por mentoria. Arraste para o lado e veja o mapa de posicionamento.',
        scheduled_date: tomorrow.toISOString(),
        networks: ['instagram', 'linkedin'],
        status: 'agendada',
        notified: false,
      },
      {
        caption:
          'Framework de 7 Etapas para transformar seguidores passivos em clientes pagantes. Salve para consultar depois.',
        scheduled_date: nextWeek.toISOString(),
        networks: ['instagram', 'facebook', 'linkedin'],
        status: 'agendada',
        notified: false,
      },
      {
        caption:
          'Bastidores da estratégia de crescimento: como estruturamos o posicionamento antes de criar qualquer linha de conteúdo.',
        scheduled_date: pastOne.toISOString(),
        networks: ['instagram', 'linkedin'],
        status: 'pronta',
        notified: true,
      },
    ]

    for (const pub of pubs) {
      const rec = new Record(publicationsCollection)
      rec.set('user_id', adminUser.id)
      rec.set('strategy_id', strat.id)
      rec.set('caption', pub.caption)
      rec.set('scheduled_date', pub.scheduled_date)
      rec.set('networks', JSON.stringify(pub.networks))
      rec.set('status', pub.status)
      rec.set('notified', pub.notified)
      app.save(rec)
    }

    // 5. Seed metrics
    const sampleMetrics = [
      {
        network: 'instagram',
        period: 'Mês Atual',
        followers: 18450,
        reach: 94200,
        engagement: 8.4,
        notes: 'Carrosséis geraram 45% a mais de salvamentos',
      },
      {
        network: 'linkedin',
        period: 'Mês Atual',
        followers: 7320,
        reach: 41800,
        engagement: 6.9,
        notes: 'Artigos de opinião com forte alcance entre decisores',
      },
      {
        network: 'facebook',
        period: 'Mês Atual',
        followers: 4210,
        reach: 18500,
        engagement: 3.2,
        notes: 'Comunidade ativa em grupos',
      },
    ]
    for (const m of sampleMetrics) {
      const rec = new Record(metricsCollection)
      rec.set('user_id', adminUser.id)
      rec.set('network', m.network)
      rec.set('period', m.period)
      rec.set('followers', m.followers)
      rec.set('reach', m.reach)
      rec.set('engagement', m.engagement)
      rec.set('notes', m.notes)
      app.save(rec)
    }

    // 6. Seed notifications
    const notifs = [
      {
        title: 'Etapa Posicionamento concluída!',
        message:
          'Parabéns! Você concluiu a etapa de Posicionamento com 100% de progresso no checklist.',
        type: 'stage',
        read: true,
      },
      {
        title: 'Publicação pronta para publicar',
        message:
          'O horário programado para o post "Bastidores da estratégia de crescimento" chegou. Você já pode publicá-lo nas suas redes!',
        type: 'publication',
        read: false,
      },
    ]
    for (const n of notifs) {
      const rec = new Record(notificationsCollection)
      rec.set('user_id', adminUser.id)
      rec.set('title', n.title)
      rec.set('message', n.message)
      rec.set('type', n.type)
      rec.set('read', n.read)
      app.save(rec)
    }

    // 7. Seed active demonstration subscription
    const sub = new Record(subscriptionsCollection)
    sub.set('user_id', adminUser.id)
    sub.set('plan', 'expert_pro')
    sub.set('status', 'ativo')
    sub.set('price', 197)
    sub.set('billing_cycle', 'mensal')
    app.save(sub)
  },
  (app) => {
    // Idempotent clean down
  },
)
