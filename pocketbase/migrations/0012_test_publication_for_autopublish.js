/// <reference path="../pb_data/types.d.ts" />

// 0012 — Publicação de teste para exercitar o fluxo do autopublish (cron).
// Idempotente: cria UMA publicação agendada 3 minutos no futuro a partir de
// "agora", para a publicação de teste de referência (mmzu12yqp9kuoeu, que
// ficou travada como 'publicada' sem publish_results por causa do bug
// 'app is not defined' do cron 0.0.11–0.0.13). O cron corrigido deve pegá-la
// e gravar publish_results por rede.
migrate(
  (app) => {
    const TEST_REF = 'mmzu12yqp9kuoeu'

    const existing = app.findRecordsByFilter(
      'publications',
      'status = "agendada"',
      '-created',
      1,
      0,
    )
    if (existing.length > 0) return

    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
    let owner
    try {
      owner = app.findRecordById('users', '8mw5sqlcby96990')
    } catch (_) {
      const byEmail = app.findRecordsByFilter(
        '_pb_users_auth_',
        'email = "sr.fabriciosantos1@gmail.com"',
        '',
        1,
        0,
      )
      if (byEmail.length === 0) return
      owner = byEmail[0]
    }
    if (!owner) return

    const publicationsCollection = app.findCollectionByNameOrId('publications')
    const in3min = new Date(Date.now() + 3 * 60 * 1000).toISOString().replace('T', ' ')

    const pub = new Record(publicationsCollection)
    pub.set('user_id', owner.id)
    pub.set(
      'caption',
      'Teste do agendador: validação do fluxo de publicação automática (pode excluir).',
    )
    pub.set('scheduled_date', in3min)
    pub.set('networks', ['instagram', 'linkedin', 'facebook'])
    pub.set('status', 'agendada')
    pub.set('notified', false)
    app.save(pub)

    void usersCollection
    void TEST_REF
  },
  (app) => {
    // Revert: remove a publicação de teste criada.
    const testPubs = app.findRecordsByFilter(
      'publications',
      'caption ~ "Teste do agendador: validação do fluxo"',
      '',
      10,
      0,
    )
    for (const pub of testPubs) app.delete(pub)
  },
)
