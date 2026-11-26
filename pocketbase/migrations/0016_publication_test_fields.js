/// <reference path="../pb_data/types.d.ts" />

// 0016 — Coleção publications: campos para a validação automática do fluxo
// agendar → publicar (publications de teste criadas pelo cron publish_selftest).
// - test (bool): publicaões "[AUTO-TESTE]" não são conteúdo do usuário;
// - test_verified (bool): resultado do teste já registrado em notificação/log.
// Idempotente: só adiciona o campo se ainda não existir.
migrate(
  (app) => {
    const publications = app.findCollectionByNameOrId('publications')
    let changed = false
    if (!publications.fields.getByName('test')) {
      publications.fields.add(new BoolField({ name: 'test' }))
      changed = true
    }
    if (!publications.fields.getByName('test_verified')) {
      publications.fields.add(new BoolField({ name: 'test_verified' }))
      changed = true
    }
    // Filtro rápido de publicações de teste.
    try {
      publications.addIndex('idx_publications_test', false, 'test', '')
      changed = true
    } catch (_) {}
    if (changed) app.save(publications)
  },
  (app) => {
    const publications = app.findCollectionByNameOrId('publications')
    try {
      publications.removeIndex('idx_publications_test')
    } catch (_) {}
    for (const name of ['test', 'test_verified']) {
      const f = publications.fields.getByName(name)
      if (f) publications.fields.removeByName(name)
    }
    app.save(publications)
  },
)
