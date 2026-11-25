/// <reference path="../pb_data/types.d.ts" />

// 0007: TikTok, YouTube e X entram como redes MANUAIS (sem conector nesta
// plataforma). Nada de integração: o usuário cadastra o perfil à mão, agenda
// e publica sozinho. A migration apenas libera os novos valores nos selects
// de publications.networks, social_profiles.network e metrics.network —
// o mesmo padrão das três redes originais.

migrate(
  (app) => {
    const NEW = ['instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x']

    const publications = app.findCollectionByNameOrId('publications')
    const networksField = publications.fields.getByName('networks')
    if (networksField) {
      networksField.values = NEW
      app.save(publications)
    }

    const profiles = app.findCollectionByNameOrId('social_profiles')
    const networkField = profiles.fields.getByName('network')
    if (networkField) {
      networkField.values = NEW
      app.save(profiles)
    }

    const metrics = app.findCollectionByNameOrId('metrics')
    const metricNetwork = metrics.fields.getByName('network')
    if (metricNetwork) {
      metricNetwork.values = NEW
      app.save(metrics)
    }
  },
  (app) => {
    const OLD = ['instagram', 'facebook', 'linkedin']

    const publications = app.findCollectionByNameOrId('publications')
    const networksField = publications.fields.getByName('networks')
    if (networksField) {
      networksField.values = OLD
      app.save(publications)
    }

    const profiles = app.findCollectionByNameOrId('social_profiles')
    const networkField = profiles.fields.getByName('network')
    if (networkField) {
      networkField.values = OLD
      app.save(profiles)
    }

    const metrics = app.findCollectionByNameOrId('metrics')
    const metricNetwork = metrics.fields.getByName('network')
    if (metricNetwork) {
      metricNetwork.values = OLD
      app.save(metrics)
    }
  },
)
