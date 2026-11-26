/// <reference path="../pb_data/types.d.ts" />
// Coleção post_ideas: ideias de post geradas pela IA (agente 'estrategista-growth')
// para a tela "Ideias de Post" — 30+ temas/mês com gancho, legenda, CTA, formato,
// redes, pilar de conteúdo e produto da escada.
// Migration idempotente: recria a coleção só se ela não existir; nunca toca em
// dados de outras coleções.
migrate(
  (app) => {
    // Já existe (up em re-run): nada a fazer.
    try {
      app.findCollectionByNameOrId('post_ideas')
      return
    } catch (_) {}

    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')

    const postIdeas = new Collection({
      name: 'post_ideas',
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
        // Mês de referência no formato 'YYYY-MM' (ex.: '2026-12').
        { name: 'reference_month', type: 'text', required: true },
        { name: 'title', type: 'text', required: true },
        // Gancho magnético (hook) — primeiras linhas que prendem a atenção.
        { name: 'hook', type: 'text' },
        // Legenda completa pronta para colar.
        { name: 'caption', type: 'text' },
        { name: 'cta', type: 'text' },
        // Reels, carrossel, story, live, youtube, tiktok, post...
        {
          name: 'format',
          type: 'select',
          values: ['reels', 'carrossel', 'story', 'live', 'youtube', 'tiktok', 'post'],
          maxSelect: 1,
        },
        // Redes sugeridas (json: array de 'instagram' | 'facebook' | ...).
        { name: 'networks', type: 'json' },
        // Pilar de conteúdo da Maestria Conjugal.
        {
          name: 'content_pillar',
          type: 'select',
          values: ['autoridade', 'conexao', 'conversao', 'prova_social', 'educacao'],
          maxSelect: 1,
        },
        // Produto da escada relacionado (MAPA, Jornada, Desafio 33D, Ebook A.R.M.A.S. ...).
        { name: 'product', type: 'text' },
        {
          name: 'status',
          type: 'select',
          values: ['sugerida', 'aprovada', 'descartada', 'agendada'],
          maxSelect: 1,
        },
        // Dia sugerido do mês (1–31) e ordem dentro do lote.
        { name: 'suggested_day', type: 'number', onlyInt: true, min: 1, max: 31 },
        { name: 'idea_order', type: 'number', onlyInt: true, min: 0 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_post_ideas_user_month ON post_ideas (user_id, reference_month)',
        'CREATE INDEX idx_post_ideas_status ON post_ideas (status)',
        'CREATE UNIQUE INDEX idx_post_ideas_unique_title ON post_ideas (user_id, reference_month, title)',
      ],
    })
    app.save(postIdeas)
  },
  (app) => {
    // Down: remove apenas a coleção criada por esta migration (sem dados de
    // outras coleções são afetados; as ideias pertencem só a esta coleção).
    try {
      const col = app.findCollectionByNameOrId('post_ideas')
      app.delete(col)
    } catch (_) {}
  },
)
