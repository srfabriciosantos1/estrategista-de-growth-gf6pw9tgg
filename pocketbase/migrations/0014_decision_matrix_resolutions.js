/// <reference path="../pb_data/types.d.ts" />

// 0014 — Decisões do proprietário na Matriz de Decisões (Growth System):
// - Capital disponível: R$ 1.000 (a contradição "R$ 1.000 × R$ 0" está RESOLVIDA).
// - Meta de R$ 1 milhão/mês: definida como FATURAMENTO BRUTO (não lucro líquido).
// Idempotente: só atualiza as linhas enquanto estiverem como contradição aberta.
migrate(
  (app) => {
    const resolve = (id, fields) => {
      let rec = null
      try {
        rec = app.findRecordById('decision_matrix', id)
      } catch (_) {
        return
      }
      // Idempotência: se já reflete a decisão, não mexe.
      if (rec.getString('classification') !== 'pendencia') return
      for (const k of Object.keys(fields)) rec.set(k, fields[k])
      app.save(rec)
    }

    // Capital disponível — R$ 1.000 confirmado pelo proprietário.
    resolve('8upezyj2xcwr9jj', {
      classification: 'vigente',
      subject: 'Capital disponível — R$ 1.000 (decisão do proprietário)',
      decision:
        'Capital disponível da Maestria: R$ 1.000 — decisão do proprietário; o trecho de "R$ 0" não representa o valor real.',
      context:
        'Citações literais: "Temos R$ 1.000 de capital disponível." × trecho com R$ 0. O proprietário confirmou: o valor vale R$ 1.000.',
      current_status: 'Contradição RESOLVIDA: capital confirmado em R$ 1.000 pelo proprietário.',
      growth_consequence:
        'Planos de investimento de mídia/ferramenta são orçados com o teto de R$ 1.000 até novo aporte.',
      period: 'Decisão do proprietário (2026-11)',
    })

    // Meta de R$ 1 milhão/mês — faturamento bruto, não lucro líquido.
    resolve('d8vwixjkz2xlpen', {
      classification: 'vigente',
      subject: 'Meta de R$ 1 milhão por mês — FATURAMENTO BRUTO (decisão do proprietário)',
      decision:
        'A meta de R$ 1 milhão mensais é de FATURAMENTO BRUTO — decisão do proprietário; NÃO é lucro líquido.',
      context:
        'Citações literais dos dois trechos: meta de R$ 1 milhão como faturamento bruto × meta de R$ 1 milhão como lucro líquido. O proprietário confirmou: faturamento bruto.',
      current_status:
        'Contradição RESOLVIDA: a meta vale como faturamento bruto mensal (receita, antes de custos).',
      growth_consequence:
        'Cenários (conservador/moderado/agressivo) projetam RECEITA mensal; custos e margem ficam em KPIs separados.',
      period: 'Decisão do proprietário (2026-11)',
    })

    // Registro antigo "Meta de R$ 1 milhão mensais de lucro" (hipotese) —
    // atualizado para refletir a decisão, sem virar segunda meta.
    let old = null
    try {
      old = app.findRecordById('decision_matrix', 'n6ebft9g06pif9e')
    } catch (_) {}
    if (old && old.getString('subject') === 'Meta de R$ 1 milhão mensais de lucro') {
      old.set('subject', 'Meta de R$ 1 milhão mensais — FATURAMENTO BRUTO')
      old.set(
        'decision',
        'Meta de R$ 1 milhão mensais definida como FATURAMENTO BRUTO (não lucro líquido) — decisão do proprietário.',
      )
      old.set('classification', 'vigente')
      old.set(
        'growth_consequence',
        'Plano de execução em 4 fases (Estruturação, Validação, Otimização, Escala) só avança de fase com processo validado; cenários projetam receita mensal.',
      )
      old.set('current_status', 'Meta confirmada como faturamento bruto pelo proprietário.')
      app.save(old)
    }
  },
  (app) => {
    // Revert: volta as duas contradições a "pendencia" (texto original).
    const revert = (id, subject, decision, current, consequence) => {
      try {
        const rec = app.findRecordById('decision_matrix', id)
        rec.set('classification', 'pendencia')
        rec.set('subject', subject)
        rec.set('decision', decision)
        rec.set('current_status', current)
        rec.set('growth_consequence', consequence)
        app.save(rec)
      } catch (_) {}
    }
    revert(
      '8upezyj2xcwr9jj',
      'Capital disponível — R$ 1.000 (contradição com trecho de R$ 0)',
      'R$ 1.000 de capital disponível em um trecho; em outro trecho aparece R$ 0. AMBOS registrados; contradição a confirmar.',
      'Contradição insolúvel pelos registros disponíveis — aguarda confirmação explícita do proprietário.',
      'Nenhum plano de investimento de mídia/ferramenta deve ser orçado antes de confirmar o capital real.',
    )
    revert(
      'd8vwixjkz2xlpen',
      'Meta de R$ 1 milhão por mês — faturamento bruto × lucro líquido (contradição)',
      'A meta de R$ 1 milhão mensais aparece como FATURAMENTO BRUTO em um trecho e como LUCRO LÍQUIDO em outro. Contradição registrada; pendente de confirmação do proprietário.',
      'Tratada como CENÁRIO com premissas explícitas (conservador/moderado/agressivo) — nunca como previsão garantida.',
      'A diferença entre faturamento e lucro muda em ordens de grandeza o volume de clientes exigido — cenários não fecham antes da confirmação.',
    )
  },
)
