/// <reference path="../pb_data/types.d.ts" />

// 0015 — Lacunas: resolve as duas contradições respondidas pelo proprietário
// (capital R$ 1.000; meta de R$ 1 mi como faturamento bruto). Idempotente:
// só toca nas linhas ainda não resolvidas com esses títulos.
migrate(
  (app) => {
    const resolveByTitle = (title, note) => {
      let rows = []
      try {
        rows = app.findRecordsByFilter('growth_gaps', 'title = "' + title + '"', '', 1, 0)
      } catch (_) {
        return
      }
      for (const gap of rows) {
        if (gap.getBool('resolved')) continue
        gap.set('resolved', true)
        gap.set('resolution_note', note)
        app.save(gap)
      }
    }

    resolveByTitle(
      'Contradição do capital: R$ 1.000 × R$ 0',
      'RESOLVIDO pelo proprietário (2026-11): o capital disponível vale R$ 1.000 — o trecho de "R$ 0" não representa o valor real.',
    )
    resolveByTitle(
      'Contradição da meta: R$ 1 mi faturamento × lucro',
      'RESOLVIDO pelo proprietário (2026-11): a meta de R$ 1 milhão/mês é de FATURAMENTO BRUTO (não lucro líquido).',
    )
  },
  (app) => {
    const revertByTitle = (title) => {
      try {
        const rows = app.findRecordsByFilter('growth_gaps', 'title = "' + title + '"', '', 1, 0)
        for (const gap of rows) {
          gap.set('resolved', false)
          gap.set('resolution_note', '')
          app.save(gap)
        }
      } catch (_) {}
    }
    revertByTitle('Contradição do capital: R$ 1.000 × R$ 0')
    revertByTitle('Contradição da meta: R$ 1 mi faturamento × lucro')
  },
)
