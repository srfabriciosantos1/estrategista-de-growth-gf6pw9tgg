/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // publications: publish_results (JSON) — resultado por rede { [network]: { status, error?, post_id? } }
    const publications = app.findCollectionByNameOrId('publications')
    if (!publications.fields.getByName('publish_results')) {
      publications.fields.add(new JSONField({ name: 'publish_results', maxSize: 2000000 }))
    }
    // status ganha 'parcial' (algumas redes publicaram, outras falharam)
    const statusField = publications.fields.getByName('status')
    if (statusField && statusField.values.indexOf('parcial') === -1) {
      statusField.values.push('parcial')
    }
    app.save(publications)

    // social_profiles: campos de conexão por app connectors (preservando perfis existentes)
    const profiles = app.findCollectionByNameOrId('social_profiles')
    if (!profiles.fields.getByName('connector_toolkit')) {
      profiles.fields.add(new TextField({ name: 'connector_toolkit', max: 64 }))
    }
    if (!profiles.fields.getByName('external_id')) {
      profiles.fields.add(new TextField({ name: 'external_id', max: 255 }))
    }
    if (!profiles.fields.getByName('connected')) {
      profiles.fields.add(new BoolField({ name: 'connected' })) // nunca required
    }
    // username deixa de ser required: perfis conectados via connector podem não ter @handle digitado
    const usernameField = profiles.fields.getByName('username')
    if (usernameField) usernameField.required = false
    profiles.addIndex('idx_social_profiles_user_net', false, 'user_id, network', '')
    app.save(profiles)
  },
  (app) => {
    const profiles = app.findCollectionByNameOrId('social_profiles')
    profiles.removeIndex('idx_social_profiles_user_net')
    const toRemove = ['connector_toolkit', 'external_id', 'connected']
    for (const name of toRemove) {
      const f = profiles.fields.getByName(name)
      if (f) profiles.fields.removeByName(name)
    }
    const usernameField = profiles.fields.getByName('username')
    if (usernameField) usernameField.required = true
    app.save(profiles)

    const publications = app.findCollectionByNameOrId('publications')
    const statusField = publications.fields.getByName('status')
    if (statusField) {
      statusField.values = statusField.values.filter((v) => v !== 'parcial')
    }
    const results = publications.fields.getByName('publish_results')
    if (results) publications.fields.removeByName('publish_results')
    app.save(publications)
  },
)
