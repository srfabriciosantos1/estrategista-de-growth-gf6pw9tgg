/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')

    // 1. strategies
    const strategies = new Collection({
      name: 'strategies',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'expert', type: 'text', required: true },
        { name: 'niche', type: 'text', required: true },
        { name: 'offer', type: 'text', required: true },
        { name: 'objective', type: 'text', required: true },
        {
          name: 'current_stage',
          type: 'select',
          required: true,
          values: [
            'Posicionamento',
            'Planejamento',
            'Produção',
            'Distribuição',
            'Crescimento',
            'Conversão',
            'Análise',
          ],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['em_andamento', 'concluida', 'pausada'],
          maxSelect: 1,
        },
        { name: 'progress', type: 'number', min: 0, max: 100 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_strategies_user ON strategies (user_id)',
        'CREATE INDEX idx_strategies_stage ON strategies (current_stage)',
        'CREATE INDEX idx_strategies_status ON strategies (status)',
      ],
    })
    app.save(strategies)

    // 2. stages (7 stages per strategy)
    const stages = new Collection({
      name: 'stages',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'strategy_id',
          type: 'relation',
          required: true,
          collectionId: strategies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'order', type: 'number', required: true, onlyInt: true },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'checklist', type: 'json' }, // array of { id, text, completed }
        { name: 'notes', type: 'text' },
        { name: 'completed', type: 'bool' }, // never required on bool
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_stages_strategy_order ON stages (strategy_id, order)',
        'CREATE INDEX idx_stages_user ON stages (user_id)',
      ],
    })
    app.save(stages)

    // 3. publications
    const publications = new Collection({
      name: 'publications',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'strategy_id',
          type: 'relation',
          collectionId: strategies.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'caption', type: 'text', required: true },
        { name: 'scheduled_date', type: 'date', required: true }, // ISO date string
        {
          name: 'networks',
          type: 'select',
          values: ['instagram', 'facebook', 'linkedin'],
          maxSelect: 3,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['agendada', 'pronta', 'publicada'],
          maxSelect: 1,
        },
        { name: 'image_url', type: 'text' },
        { name: 'notified', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_publications_user_date ON publications (user_id, scheduled_date)',
        'CREATE INDEX idx_publications_status ON publications (status)',
      ],
    })
    app.save(publications)

    // 4. social_profiles
    const socialProfiles = new Collection({
      name: 'social_profiles',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'network',
          type: 'select',
          required: true,
          values: ['instagram', 'facebook', 'linkedin'],
          maxSelect: 1,
        },
        { name: 'username', type: 'text', required: true },
        { name: 'profile_url', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_social_profiles_user ON social_profiles (user_id)'],
    })
    app.save(socialProfiles)

    // 5. metrics
    const metrics = new Collection({
      name: 'metrics',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'network',
          type: 'select',
          required: true,
          values: ['instagram', 'facebook', 'linkedin'],
          maxSelect: 1,
        },
        { name: 'period', type: 'text', required: true }, // e.g. '2025-05' or 'Semana 21'
        { name: 'followers', type: 'number', min: 0 },
        { name: 'reach', type: 'number', min: 0 },
        { name: 'engagement', type: 'number', min: 0 },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_metrics_user_net ON metrics (user_id, network)'],
    })
    app.save(metrics)

    // 6. notifications
    const notifications = new Collection({
      name: 'notifications',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true },
        { name: 'message', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          values: ['publication', 'stage', 'strategy', 'system'],
          maxSelect: 1,
        },
        { name: 'read', type: 'bool' },
        { name: 'link', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_notifications_user_read ON notifications (user_id, read)'],
    })
    app.save(notifications)

    // 7. subscriptions (demonstration plans)
    const subscriptions = new Collection({
      name: 'subscriptions',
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
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'plan',
          type: 'select',
          required: true,
          values: ['starter', 'expert_pro', 'growth_master'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['ativo', 'pendente', 'cancelado'],
          maxSelect: 1,
        },
        { name: 'price', type: 'number', min: 0 },
        { name: 'billing_cycle', type: 'text' }, // mensal / anual
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_subscriptions_user ON subscriptions (user_id)'],
    })
    app.save(subscriptions)
  },
  (app) => {
    const toDelete = [
      'subscriptions',
      'notifications',
      'metrics',
      'social_profiles',
      'publications',
      'stages',
      'strategies',
    ]
    for (const name of toDelete) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }
  },
)
