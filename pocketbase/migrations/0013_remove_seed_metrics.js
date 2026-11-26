/// <reference path="../pb_data/types.d.ts" />

// Remove as linhas de MÉTRICAS FICTÍCIAS criadas pela seed 0003 (usuário
// 8mw5sqlcby96990 — Instagram 18450, LinkedIn 7320, Facebook 4210 seguidores,
// período "Mês Atual"). Idempotente: em banco sem essas linhas é no-op.
// Não apaga métricas reais lançadas/sincronizadas pelo usuário (outras redes,
// outros períodos ou notes diferentes das da seed).
migrate(
  (app) => {
    const SEED_NOTES = [
      'Carrosséis geraram 45% a mais de salvamentos',
      'Artigos de opinião com forte alcance entre decisores',
      'Comunidade ativa em grupos',
    ]

    for (const note of SEED_NOTES) {
      try {
        const found = app.findRecordsByFilter(
          'metrics',
          'period = "Mês Atual" && notes = "' + note + '"',
          '',
          50,
          0,
        )
        for (const rec of found) {
          const followers = rec.getInt('followers')
          // Confere o par rede/valor da seed antes de apagar: só a linha exata
          // da demo é removida.
          const isSeed =
            (rec.getString('network') === 'instagram' && followers === 18450) ||
            (rec.getString('network') === 'linkedin' && followers === 7320) ||
            (rec.getString('network') === 'facebook' && followers === 4210)
          if (isSeed) app.delete(rec)
        }
      } catch (err) {
        console.error('0013: falha ao remover seed de metrics (' + note + ')', err && err.message)
      }
    }
  },
  (app) => {
    // Down: no-op (não recria números fictícios).
  },
)
