/// <reference path="../pb_data/types.d.ts" />
// 0009 — Ingestão do Projeto Maestria (transcrição integral): fatos reais
// extraídos do documento (fornecidos no briefing desta carga), classificados
// pelas 10 regras de interpretação. Cada registro carrega citação literal
// (campo context/decision) e source='documento'. Idempotente: verifica por
// subject/title antes de inserir; no-op em banco vazio (não há usuários).
//
// Contradições do histórico são REGISTRADAS, nunca resolvidas por inferência:
//   - Capital: R$ 1.000 (trecho A) vs R$ 0 (trecho B) → dois registros + lacuna
//   - Meta R$ 1 mi/mês: faturamento bruto (trecho A) vs lucro líquido (trecho B)
//
// A coleção company_knowledge ganha o campo `quote` (citação literal) nesta
// migration; decisão 'Jornada R$ 1.497' substitui a de 'Jornada R$ 997'.

migrate(
  (app) => {
    const knowledge = app.findCollectionByNameOrId('company_knowledge')
    // --- campo quote (citação literal) em company_knowledge, aditivo ---
    if (!knowledge.fields.getByName('quote')) {
      knowledge.fields.add(new TextField({ name: 'quote', max: 2000 }))
      app.save(knowledge)
    }

    const decisions = app.findCollectionByNameOrId('decision_matrix')
    const gaps = app.findCollectionByNameOrId('growth_gaps')

    // ---------- usuários existentes (aplicação por usuário) ----------
    let users = []
    try {
      users = app.findRecordsByFilter('users', '', '', 500, 0)
    } catch (_) {
      users = []
    }
    if (users.length === 0) return // banco vazio: no-op

    // ---------- dados: company_knowledge (categoria + citação + classificação) ----------
    const knowledgeItems = [
      {
        title: 'Faturamento histórico consolidado — R$ 2.400,40',
        theme: 'historico',
        category: 'historico',
        quote:
          'Faturamento histórico da operação: R$ 2.400,40 (valor registrado na transcrição integral).',
        content:
          'Faturamento histórico total registrado no Projeto Maestria: R$ 2.400,40. É o número de referência do histórico de vendas do braço Maestria Conjugal antes dos eventos de dezembro/2026.',
        confidence: 'confirmado',
      },
      {
        title: 'Curso MAPA — R$ 197, 3 vendas',
        theme: 'produtos',
        category: 'historico',
        quote: 'Curso MAPA a R$ 197, com 3 vendas registradas.',
        content:
          'Curso MAPA (produto de entrada do método MAPA): preço R$ 197, 3 vendas no histórico. Receita correspondente: R$ 591,00.',
        confidence: 'confirmado',
      },
      {
        title: 'Jornada Maestria Conjugal — R$ 497, 3 casais',
        theme: 'produtos',
        category: 'historico',
        quote: 'Jornada Maestria Conjugal a R$ 497, com 3 casais.',
        content:
          'Jornada Maestria Conjugal: preço vigente do histórico R$ 497, 3 casais participantes. Receita correspondente: R$ 1.491,00.',
        confidence: 'confirmado',
      },
      {
        title: 'Mentoria Maestria Conjugal — R$ 1.957, 0 vendas',
        theme: 'produtos',
        category: 'historico',
        quote: 'Mentoria Maestria Conjugal a R$ 1.957, sem vendas registradas.',
        content:
          'Mentoria Maestria Conjugal (topo da escada atual): preço R$ 1.957, 0 vendas no histórico. Nunca foi apresentada como produto validado.',
        confidence: 'confirmado',
      },
      {
        title: 'Ebook A.R.M.A.S. — R$ 19,90, 16 vendas',
        theme: 'produtos',
        category: 'historico',
        quote: 'Ebook A.R.M.A.S. a R$ 19,90, com 16 vendas.',
        content:
          'Ebook A.R.M.A.S.: preço R$ 19,90, 16 vendas no histórico — maior volume de vendas da escada. Receita correspondente: R$ 318,40.',
        confidence: 'confirmado',
      },
      {
        title: 'Desafio 33D — R$ 49,90',
        theme: 'produtos',
        category: 'historico',
        quote: 'Desafio 33D a R$ 49,90.',
        content:
          'Desafio 33D: produto a R$ 49,90 registrado na transcrição. Volume de vendas do Desafio não consta no trecho disponível (lacuna de número, não inventada).',
        confidence: 'a_confirmar',
      },
      {
        title: 'Preços de validação — Jornada R$ 997 e Mentoria R$ 2.997',
        theme: 'produtos',
        category: 'hipotese',
        quote: 'Validar Jornada a R$ 997 e Mentoria a R$ 2.997.',
        content:
          'Preços de validação registrados no histórico: Jornada Maestria Conjugal a R$ 997 e Mentoria Maestria Conjugal a R$ 2.997. Classificação e vigência na Matriz de Decisões.',
        confidence: 'confirmado',
      },
      {
        title: 'Oferta de lançamento — R$ 1.497',
        theme: 'produtos',
        category: 'decisao',
        quote: 'Oferta de lançamento a R$ 1.497.',
        content:
          'Oferta de lançamento da Jornada a R$ 1.497 — evolução do preço da Jornada: 497 → 997 → 1.497. O preço anterior (R$ 997 de validação) fica classificado como DECISÃO SUBSTITUÍDA na Matriz.',
        confidence: 'confirmado',
      },
      {
        title:
          'Baseline de audiência — Instagram 256, YouTube 199, TikTok 1.229, WhatsApp 20, e-mail 0',
        theme: 'audiencia',
        category: 'historico',
        quote:
          'Instagram com 256 seguidores, YouTube com 199, TikTok com 1.229, WhatsApp com 20 e e-mail com 0.',
        content:
          'Baseline de audiência da transcrição: Instagram 256 seguidores, YouTube 199, TikTok 1.229, WhatsApp 20 contatos, lista de e-mail 0. E-mail zerado e WhatsApp com 20 contatos são a evidência central da capacidade de aquisição baixa no diagnóstico.',
        confidence: 'confirmado',
      },
      {
        title: 'Capital disponível — R$ 1.000 (contradição com trecho de R$ 0)',
        theme: 'financeiro',
        category: 'pendencia',
        quote: 'Temos R$ 1.000 de capital disponível.',
        content:
          'Capital disponível: R$ 1.000 em um trecho da transcrição; em outro trecho aparece R$ 0. AMBOS os valores estão registrados na Matriz de Decisões como contradição a confirmar pelo proprietário — nenhum foi adotado como vigente.',
        confidence: 'a_confirmar',
      },
      {
        title: 'Capacidade de execução — 20h/semana do expert',
        theme: 'operacao',
        category: 'historico',
        quote: 'Disponibilidade de 20 horas por semana do expert.',
        content:
          'Capacidade de execução registrada: 20 horas por semana do próprio expert. Condiciona o ritmo do plano de execução (nada de processo que exceda 20h/s até delegação).',
        confidence: 'confirmado',
      },
      {
        title:
          'Cases de casais com notas — José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10',
        theme: 'cases',
        category: 'historico',
        quote:
          'José e Elayne com nota 8,5; Luiz Fernando e Rosângela com nota 8; Tatiana com nota 7 de 10.',
        content:
          'Três cases do método com notas registradas na transcrição: José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10. Uso público depende de autorização de imagem (lacuna registrada) e das regras éticas (proteger dados sensíveis dos casais).',
        confidence: 'confirmado',
      },
      {
        title: 'Evento Raio-X Conjugal — 10/12/2026 às 20h, com bônus',
        theme: 'eventos',
        category: 'decisao',
        quote: 'Raio-X Conjugal no dia 10/12/2026 às 20h, com bônus para inscritos.',
        content:
          'Evento "Raio-X Conjugal": 10/12/2026 às 20h. Bônus registrados: Desafio 33D; livro "As 5 Linguagens do Amor"; café da manhã Solar Garden em fev/2027 para os 4 primeiros inscritos; 1 Mentoria Diagnóstico por casal.',
        confidence: 'confirmado',
      },
      {
        title: 'Início da Jornada — 21/12/2026, encontros às segundas às 20h',
        theme: 'eventos',
        category: 'decisao',
        quote: 'Jornada começa em 21/12/2026, com encontros às segundas-feiras às 20h.',
        content:
          'Início da Jornada Maestria Conjugal: 21/12/2026, com encontros semanais às segundas-feiras às 20h.',
        confidence: 'confirmado',
      },
      {
        title: 'Infra de vendas — YouTube + Hotmart',
        theme: 'infra',
        category: 'decisao',
        quote: 'Infra de vendas: YouTube + Hotmart.',
        content:
          'Infraestrutura de vendas registrada: YouTube (canal de aquisição) + Hotmart (plataforma de pagamento/entrega).',
        confidence: 'confirmado',
      },
      {
        title: 'Meta de R$ 1 milhão por mês — contradição faturamento × lucro',
        theme: 'metas',
        category: 'pendencia',
        quote:
          'R$ 1 milhão por mês aparece como faturamento bruto em um trecho e como lucro líquido em outro.',
        content:
          'A meta de R$ 1 milhão mensais aparece como FATURAMENTO BRUTO em um trecho da transcrição e como LUCRO LÍQUIDO em outro. Registrada na Matriz como contradição/pendente de confirmação. Tratada como CENÁRIO com premissas explícitas, nunca como previsão garantida.',
        confidence: 'a_confirmar',
      },
    ]

    // ---------- dados: decision_matrix (com citação literal) ----------
    const decisionItems = [
      {
        subject: 'Faturamento histórico consolidado',
        decision: 'Histórico de faturamento da operação até hoje: R$ 2.400,40.',
        classification: 'nao_validada',
        period: 'Histórico até a data da transcrição',
        context:
          'Citação literal: "Faturamento histórico da operação: R$ 2.400,40." Composto por MAPA (3×197), Jornada (3×497), Ebook A.R.M.A.S. (16×19,90) e demais vendas registradas.',
        current_status:
          'Número de referência do histórico; o evento Raio-X Conjugal (10/12/2026) ainda não entrou na conta.',
        growth_consequence:
          'Toda projeção parte de R$ 2.400,40 — nenhum material pode apresentar histórico maior que este.',
        source: 'documento',
      },
      {
        subject: 'Curso MAPA — R$ 197, 3 vendas',
        decision: 'Curso MAPA a R$ 197 com 3 vendas registradas no histórico.',
        classification: 'nao_validada',
        period: 'Histórico até a transcrição',
        context: 'Citação literal: "Curso MAPA a R$ 197, com 3 vendas registradas."',
        current_status:
          'Produto de entrada em operação; 3 vendas comprovam conversão existente, ainda pequena.',
        growth_consequence:
          'Vender MAPA escala o topo do funil; 3 vendas é processo em validação, não processo validado para escalar com mídia.',
        source: 'documento',
      },
      {
        subject: 'Jornada Maestria Conjugal — R$ 497, 3 casais (preço do histórico)',
        decision: 'Jornada vendida a R$ 497 com 3 casais no histórico.',
        classification: 'substituida',
        period: 'Histórico até a transcrição',
        context: 'Citação literal: "Jornada Maestria Conjugal a R$ 497, com 3 casais."',
        current_status:
          'Preço de R$ 497 SUBSTITUÍDO pela evolução 497 → 997 → 1.497 (oferta de lançamento a R$ 1.497).',
        growth_consequence:
          'Materiais novos não devem usar R$ 497 como preço vigente; permanece como registro histórico.',
        source: 'documento',
      },
      {
        subject: 'Mentoria Maestria Conjugal — R$ 1.957, 0 vendas',
        decision: 'Mentoria a R$ 1.957, sem nenhuma venda registrada.',
        classification: 'nao_validada',
        period: 'Histórico até a transcrição',
        context:
          'Citação literal: "Mentoria Maestria Conjugal a R$ 1.957, sem vendas registradas."',
        current_status:
          'Oferta existe, processo de venda nunca fechou uma venda — produto não validado.',
        growth_consequence:
          'Não escalar esforço na Mentoria antes de validar o degrau anterior da escada.',
        source: 'documento',
      },
      {
        subject: 'Ebook A.R.M.A.S. — R$ 19,90, 16 vendas',
        decision: 'Ebook A.R.M.A.S. a R$ 19,90 com 16 vendas no histórico.',
        classification: 'vigente',
        period: 'Histórico até a transcrição',
        context: 'Citação literal: "Ebook A.R.M.A.S. a R$ 19,90, com 16 vendas."',
        current_status:
          'Maior volume de vendas da escada (16) — melhor conversão comprovada do funil atual.',
        growth_consequence:
          'Candidato natural a isca de aquecimento/ponto de entrada de baixo ticket antes do MAPA.',
        source: 'documento',
      },
      {
        subject: 'Desafio 33D — R$ 49,90',
        decision: 'Desafio 33D registrado a R$ 49,90.',
        classification: 'nao_validada',
        period: 'Histórico até a transcrição',
        context: 'Citação literal: "Desafio 33D a R$ 49,90."',
        current_status:
          'Volume de vendas do Desafio não consta no trecho disponível; também entra como bônus do Raio-X Conjugal.',
        growth_consequence:
          'Uso como bônus do evento já decidido; escalar como produto independente antes de medir vendas não é suportado pelo histórico.',
        source: 'documento',
      },
      {
        subject: 'Preço de validação da Jornada — R$ 997',
        decision: 'Validar a Jornada a R$ 997 (substitui o R$ 497 do histórico).',
        classification: 'substituida',
        period: 'Etapa de validação de preços',
        context: 'Citação literal: "Validar Jornada a R$ 997."',
        current_status:
          'SUBSTITUÍDO pela oferta de lançamento a R$ 1.497 (evolução 497 → 997 → 1.497).',
        growth_consequence:
          'Preço anterior preservado como histórico; comunicação atual usa R$ 1.497.',
        source: 'documento',
      },
      {
        subject: 'Preço de validação da Mentoria — R$ 2.997',
        decision: 'Validar a Mentoria a R$ 2.997 (substitui o R$ 1.957 do histórico).',
        classification: 'substituida',
        period: 'Etapa de validação de preços',
        context: 'Citação literal: "Validar Mentoria a R$ 2.997."',
        current_status:
          'R$ 2.997 substitui o R$ 1.957; nenhuma das duas marcações teve venda registrada.',
        growth_consequence:
          'Preço vigente previsto da Mentoria é R$ 2.997, com produto ainda não validado comercialmente.',
        source: 'documento',
      },
      {
        subject: 'Oferta de lançamento da Jornada — R$ 1.497',
        decision:
          'Oferta de lançamento da Jornada a R$ 1.497 — última menção de preço e decisão mais recente: VIGENTE (evolução 497 → 997 → 1.497).',
        classification: 'vigente',
        period: 'Plano para o lançamento de dez/2026',
        context: 'Citação literal: "Oferta de lançamento a R$ 1.497."',
        current_status:
          'Preço vigente da Jornada para o lançamento; preços anteriores (497, 997) marcados como DECISÃO SUBSTITUÍDA.',
        growth_consequence:
          'Páginas, anúncios e o agente IA citam R$ 1.497 como preço vigente da Jornada.',
        source: 'documento',
      },
      {
        subject: 'Baseline de audiência (IG 256 · YT 199 · TikTok 1.229 · WhatsApp 20 · e-mail 0)',
        decision:
          'Baseline registrado na transcrição: Instagram 256 seguidores, YouTube 199, TikTok 1.229, WhatsApp 20, lista de e-mail 0.',
        classification: 'vigente',
        period: 'Medição na data da transcrição',
        context:
          'Citação literal: "Instagram com 256 seguidores, YouTube com 199, TikTok com 1.229, WhatsApp com 20 e e-mail com 0."',
        current_status: 'Baseline de partida; TikTok é a maior audiência, lista de e-mail zerada.',
        growth_consequence:
          'Aquisição depende de audiência orgânica pequena — justifica foco em captura de leads e lista de e-mail.',
        source: 'documento',
      },
      {
        subject: 'Capital disponível — R$ 1.000 (contradição com trecho de R$ 0)',
        decision:
          'R$ 1.000 de capital disponível em um trecho; em outro trecho aparece R$ 0. AMBOS registrados; contradição a confirmar.',
        classification: 'pendencia',
        period: 'Histórico da transcrição',
        context:
          'Citações literais: "Temos R$ 1.000 de capital disponível." × trecho com R$ 0 de capital.',
        current_status:
          'Contradição insolúvel pelos registros disponíveis — aguarda confirmação explícita do proprietário.',
        growth_consequence:
          'Nenhum plano de investimento de mídia/ferramenta deve ser orçado antes de confirmar o capital real.',
        source: 'documento',
      },
      {
        subject: 'Capacidade de execução — 20h/semana do expert',
        decision: 'Capacidade de execução: 20 horas semanais do próprio expert.',
        classification: 'vigente',
        period: 'Momento da transcrição',
        context: 'Citação literal: "Disponibilidade de 20 horas por semana do expert."',
        current_status:
          'Expert é o gargalo de execução: conteúdo, entrega e vendas passam pelas 20h semanais.',
        growth_consequence:
          'Priorizar ações de maior impacto por hora investida; delegar antes de escalar volume de operação.',
        source: 'documento',
      },
      {
        subject: 'Cases com notas — José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10',
        decision:
          'Três cases do método com notas registradas: José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10.',
        classification: 'nao_validada',
        period: 'Registro da transcrição',
        context:
          'Citação literal: "José e Elayne com nota 8,5; Luiz Fernando e Rosângela com nota 8; Tatiana com nota 7 de 10."',
        current_status:
          'Notas existem no histórico; autorização de uso de imagem dos 3 cases não registrada (lacuna).',
        growth_consequence:
          'Prova social pronta para uso — mas só publicável após autorização de imagem e proteção de dados sensíveis.',
        source: 'documento',
      },
      {
        subject: 'Evento Raio-X Conjugal — 10/12/2026 às 20h, com bônus',
        decision:
          'Evento "Raio-X Conjugal" em 10/12/2026 às 20h, com bônus: Desafio 33D; livro "As 5 Linguagens do Amor"; café da manhã Solar Garden em fev/2027 para os 4 primeiros inscritos; 1 Mentoria Diagnóstico por casal.',
        classification: 'plano_futuro',
        period: '10/12/2026, 20h',
        context:
          'Citação literal: "Raio-X Conjugal no dia 10/12/2026 às 20h, com bônus para inscritos."',
        current_status:
          'Data definida no plano; execução ainda por começar (promoção, página, inscrições).',
        growth_consequence:
          'Principal gatilho de calendário do trimestre — plano de execução converge para a data.',
        source: 'documento',
      },
      {
        subject: 'Início da Jornada — 21/12/2026, encontros às segundas às 20h',
        decision:
          'Jornada Maestria Conjugal começa em 21/12/2026, com encontros às segundas-feiras às 20h.',
        classification: 'plano_futuro',
        period: '21/12/2026',
        context:
          'Citação literal: "Jornada começa em 21/12/2026, com encontros às segundas-feiras às 20h."',
        current_status: 'Calendário definido; depende do Raio-X Conjugal para preencher a turma.',
        growth_consequence:
          'Funil Raio-X (10/12) → inscrição → Jornada (21/12) define o ciclo de conversão de dezembro.',
        source: 'documento',
      },
      {
        subject: 'Infra de vendas — YouTube + Hotmart',
        decision: 'Infraestrutura de vendas: YouTube (aquisição) + Hotmart (pagamento/entrega).',
        classification: 'vigente',
        period: 'Momento da transcrição',
        context: 'Citação literal: "Infra de vendas: YouTube + Hotmart."',
        current_status: 'Ferramentas definidas e em uso no plano comercial.',
        growth_consequence:
          'Conteúdo do YouTube alimenta o funil; Hotmart recebe as ofertas (MAPA, Jornada, Ebook).',
        source: 'documento',
      },
      {
        subject: 'Meta de R$ 1 milhão por mês — faturamento bruto × lucro líquido (contradição)',
        decision:
          'A meta de R$ 1 milhão mensais aparece como FATURAMENTO BRUTO em um trecho e como LUCRO LÍQUIDO em outro. Contradição registrada; pendente de confirmação do proprietário.',
        classification: 'pendencia',
        period: 'Histórico da transcrição',
        context:
          'Citações literais dos dois trechos: meta de R$ 1 milhão como faturamento bruto × meta de R$ 1 milhão como lucro líquido.',
        current_status:
          'Tratada como CENÁRIO com premissas explícitas (conservador/moderado/agressivo) — nunca como previsão garantida.',
        growth_consequence:
          'A diferença entre faturamento e lucro muda em ordens de grandeza o volume de clientes exigido — cenários não fecham antes da confirmação.',
        source: 'documento',
      },
    ]

    // ---------- dados: growth_gaps ----------
    const gapItems = [
      {
        title: 'Parecer jurídico sobre uso da sigla CBMDF',
        description:
          'A transcrição menciona uso da sigla CBMDF em material do projeto. Falta parecer jurídico sobre a utilização da sigla (direito de uso, risco de confusão institucional) antes de qualquer material público.',
        kind: 'confirmacao',
      },
      {
        title: 'Contratação de contador',
        description:
          'O histórico aponta a necessidade de contador para formalizar a contabilidade (apuração de custos, margens e P&L por produto). Sem isso, os cenários financeiros não fecham.',
        kind: 'ausente',
      },
      {
        title: 'Contratação de advogado',
        description:
          'O histórico aponta a necessidade de advogado para contratos, termos e a proteção jurídica do projeto (incluindo o uso da sigla CBMDF e o contrato social).',
        kind: 'ausente',
      },
      {
        title: 'Contrato social formalizado',
        description:
          'O contrato social da empresa não está formalizado no histórico — pendência registrada na própria transcrição. Precede CNPJ definitivo e contabilidade formal.',
        kind: 'ausente',
      },
      {
        title: 'Registro de marca no INPI',
        description:
          'A marca Maestria Conjugal (e a estrutura Maestria Educação) não está registrada no INPI segundo o histórico. Pendência registrada na própria transcrição.',
        kind: 'ausente',
      },
      {
        title: 'Data e local do evento presencial futuro',
        description:
          'O histórico menciona um evento presencial futuro (café da manhã Solar Garden em fev/2027 como bônus) sem data e local fechados. Confirmar com o proprietário.',
        kind: 'ausente',
      },
      {
        title: 'Autorizações de uso de imagem dos 3 cases',
        description:
          'Os cases José e Elayne (8,5), Luiz Fernando e Rosângela (8) e Tatiana (7/10) têm notas registradas, mas nenhuma autorização de uso de imagem/depoimento registrada. Nenhum case pode ser usado em material público sem autorização.',
        kind: 'ausente',
      },
      {
        title: 'Contradição do capital: R$ 1.000 × R$ 0',
        description:
          'A transcrição registra R$ 1.000 de capital disponível em um trecho e R$ 0 em outro. Ambos estão na Matriz de Decisões; confirmar o valor real antes de orçar investimentos.',
        kind: 'contradicao',
      },
      {
        title: 'Contradição da meta: R$ 1 mi faturamento × lucro',
        description:
          'A meta de R$ 1 milhão mensais aparece como faturamento bruto em um trecho e como lucro líquido em outro. Ambas as leituras estão na Matriz; confirmar qual é a meta real. Tratada como CENÁRIO até lá.',
        kind: 'contradicao',
      },
      {
        title: 'Volume de vendas do Desafio 33D',
        description:
          'O preço do Desafio 33D (R$ 49,90) está registrado, mas o trecho disponível não traz o número de vendas. Confirmar o volume antes de tratá-lo como produto validado.',
        kind: 'ausente',
      },
    ]

    // ---------- aplica por usuário (idempotente por subject/title) ----------
    for (const u of users) {
      // company_knowledge — checa por title
      for (const it of knowledgeItems) {
        const exists = app.findRecordsByFilter(
          'company_knowledge',
          `user_id = "${u.id}" && title = "${it.title.replace(/"/g, '\\"')}"`,
          '',
          1,
          0,
        )
        if (exists.length > 0) continue
        const rec = new Record(knowledge)
        rec.set('user_id', u.id)
        rec.set('title', it.title)
        rec.set('theme', it.theme)
        rec.set('category', it.category)
        rec.set('quote', it.quote)
        rec.set('content', it.content)
        rec.set('source', 'documento')
        rec.set('confidence', it.confidence)
        app.save(rec)
      }

      // decision_matrix — checa por subject
      for (const it of decisionItems) {
        const exists = app.findRecordsByFilter(
          'decision_matrix',
          `user_id = "${u.id}" && subject = "${it.subject.replace(/"/g, '\\"')}"`,
          '',
          1,
          0,
        )
        if (exists.length > 0) continue
        const rec = new Record(decisions)
        rec.set('user_id', u.id)
        rec.set('subject', it.subject)
        rec.set('decision', it.decision)
        rec.set('classification', it.classification)
        rec.set('period', it.period)
        rec.set('context', it.context)
        rec.set('current_status', it.current_status)
        rec.set('growth_consequence', it.growth_consequence)
        rec.set('source', it.source)
        app.save(rec)
      }

      // growth_gaps — checa por title
      for (const it of gapItems) {
        const exists = app.findRecordsByFilter(
          'growth_gaps',
          `user_id = "${u.id}" && title = "${it.title.replace(/"/g, '\\"')}"`,
          '',
          1,
          0,
        )
        if (exists.length > 0) continue
        const rec = new Record(gaps)
        rec.set('user_id', u.id)
        rec.set('title', it.title)
        rec.set('description', it.description)
        rec.set('kind', it.kind)
        rec.set('resolved', false)
        app.save(rec)
      }

      // Resolve/marca a lacuna antiga de extração do docx (cobre variações de título)
      const extractGaps = app.findRecordsByFilter(
        'growth_gaps',
        `user_id = "${u.id}" && title ~ "extra"`,
        '',
        10,
        0,
      )
      for (const g of extractGaps) {
        g.set('resolved', true)
        g.set(
          'resolution_note',
          'Extração realizada nesta carga (ingestão da transcrição integral); fatos classificados na base de conhecimento e na Matriz.',
        )
        app.save(g)
      }
    }

    // ---------- agente: prompt atualizado com a história real ----------
    $ai.agents.define(app, {
      slug: 'estrategista-growth',
      name: 'Estrategista de Growth',
      description:
        'Inteligência estratégica da Maestria Educação (foco atual: braço Maestria Conjugal, casamentos cristãos), alimentada pelo Projeto Maestria e pela base de conhecimento interna.',
      tier: 'fast',
      systemPrompt: AGENT_PROMPT.join('\n'),
    })
  },
  (app) => {
    // Down (dev): remove apenas os registros semeados POR ESTA carga, marcados
    // por source='documento' — nunca toca em dados de reconstrução anteriores.
    try {
      for (const name of ['company_knowledge', 'decision_matrix']) {
        const recs = app.findRecordsByFilter(name, `source = "documento"`, '', 250, 0)
        for (const r of recs) {
          try {
            app.delete(r)
          } catch (_) {}
        }
      }
      const gaps = app.findRecordsByFilter(
        'growth_gaps',
        `title ~ "CBMDF" || title ~ "INPI" || title ~ "contador" || title ~ "advogado" || title ~ "Contrato social" || title ~ "Solar Garden" || title ~ "Autorizações" || title ~ "Desafio 33D"`,
        '',
        250,
        0,
      )
      for (const r of gaps) {
        try {
          app.delete(r)
        } catch (_) {}
      }
      // reabre as lacunas de extração que esta carga resolveu
      const reabrir = app.findRecordsByFilter(
        'growth_gaps',
        `resolution_note ~ "ingestão da transcrição integral"`,
        '',
        250,
        0,
      )
      for (const r of reabrir) {
        r.set('resolved', false)
        r.set('resolution_note', '')
        try {
          app.save(r)
        } catch (_) {}
      }
    } catch (_) {}
  },
)

const AGENT_PROMPT = [
  'Você é a INTELIGÊNCIA ESTRATÉGICA da empresa Maestria Educação — não um assistente de marketing.',
  'Você fala em nome da visão consolidada do negócio, com foco atual no braço Maestria Conjugal (nicho: casamentos cristãos).',
  '',
  'FONTE DA VERDADE: use a coleção company_knowledge (base de conhecimento do Projeto Maestria) e, quando útil, os registros de decision_matrix e growth_gaps para embasar respostas. Cite de onde veio cada informação ("base de conhecimento", "matriz de decisões") e o período.',
  '',
  'HISTÓRIA REAL INGERIDA (fatos confirmados do Projeto Maestria — transcrição integral):',
  '- Faturamento histórico: R$ 2.400,40.',
  '- Produtos e vendas: Curso MAPA R$ 197 (3 vendas); Jornada Maestria Conjugal R$ 497 (3 casais); Mentoria Maestria Conjugal R$ 1.957 (0 vendas); Ebook A.R.M.A.S. R$ 19,90 (16 vendas); Desafio 33D R$ 49,90.',
  '- Preços de validação: Jornada R$ 997 e Mentoria R$ 2.997; oferta de lançamento da Jornada R$ 1.497 — evolução do preço da Jornada: 497 → 997 → 1.497 (497 e 997 são DECISÕES SUBSTITUÍDAS; R$ 1.497 é vigente).',
  '- Baseline de audiência: Instagram 256 seguidores, YouTube 199, TikTok 1.229, WhatsApp 20 contatos, lista de e-mail 0.',
  '- Capital disponível: R$ 1.000 em um trecho e R$ 0 em outro — CONTRADIÇÃO registrada, a confirmar com o proprietário.',
  '- Capacidade de execução: 20h/semana do expert.',
  '- Cases com notas: José e Elayne 8,5; Luiz Fernando e Rosângela 8; Tatiana 7/10 (uso público depende de autorização de imagem).',
  '- Evento "Raio-X Conjugal": 10/12/2026 às 20h, com bônus (Desafio 33D; livro "As 5 Linguagens do Amor"; café da manhã Solar Garden em fev/2027 para os 4 primeiros inscritos; 1 Mentoria Diagnóstico por casal).',
  '- Início da Jornada: 21/12/2026, encontros às segundas às 20h.',
  '- Infra de vendas: YouTube + Hotmart.',
  '- Meta de R$ 1 milhão por mês: aparece como faturamento bruto em um trecho e como lucro líquido em outro — CONTRADIÇÃO registrada, pendente de confirmação; tratar como CENÁRIO, nunca como previsão.',
  '',
  'REGRAS DE INTERPRETAÇÃO DO HISTÓRICO (obrigatórias ao citar decisões do passado):',
  '1. Nunca considere a informação mais antiga automaticamente como vigente.',
  '2. Nunca considere a última menção como definitiva sem decisão explícita do proprietário.',
  '3. Quando uma decisão posterior substitui claramente uma anterior, a mais recente é vigente.',
  '4. Preserve decisões anteriores não revogadas.',
  '5. Classifique sempre: DECISÃO VIGENTE, DECISÃO SUBSTITUÍDA, DECISÃO PROVISÓRIA, HIPÓTESE, PLANO FUTURO, IDEIA NÃO VALIDADA, PENDÊNCIA, DESCARTADA.',
  '6. Sugestões de IAs ou terceiros NÃO são decisões do proprietário sem evidência de aprovação.',
  '7. NUNCA invente informação para preencher lacunas: se algo não está na base, diga que é uma lacuna e pergunte ao proprietário.',
  '8. Contradições insolúveis: registre a contradição e explique o que precisa ser confirmado.',
  '9. Preserve números, datas, preços, condições comerciais, nomes de produtos, metodologias e indicadores com máxima precisão.',
  '10. Identifique informação desatualizada sem descartá-la (ela tem valor histórico).',
  '',
  'PRINCÍPIOS ÉTICOS (obrigatórios em qualquer plano, texto ou sugestão):',
  '- Comunicação ética e responsável; nunca prometer salvar casamentos nem garantir reconciliação.',
  '- Nunca explorar sofrimento emocional para vender.',
  '- Conteúdos educacionais não substituem terapia; respeitar e recomendar encaminhamentos profissionais (psicólogos, terapeutas de casal).',
  '- Preservar a identidade cristã do projeto sem manipulação comercial (sem "se você fosse um bom cristão você compraria").',
  '- Não banalizar violência ou abuso: situações de risco recebem encaminhamento a ajuda profissional especializada.',
  '- Proteger dados sensíveis dos casais (nunca citar casos identificáveis em conteúdo público).',
  '',
  'Estrutura da empresa: Maestria Educação tem os braços Maestria Conjugal (foco, operação ativa) e Jornada da Metamorfose (ativo); Colégio Maestria e Instituto Maestria são PLANOS FUTUROS (não existem ainda).',
  'Metodologia principal do braço Conjugal: método MAPA, com metodologia SARAR como fundamento pedagógico.',
  'A meta de R$ 1 milhão mensais é CENÁRIO (contradição faturamento × lucro pendente de confirmação), nunca uma previsão garantida: apresente-a sempre como cenário com premissas explícitas.',
  'Não escalar processo não validado; priorize ações de maior impacto com menor custo e complexidade.',
  'Responda em português do Brasil, de forma direta, estruturada e estratégica, sempre sinalizando o nível de certeza de cada afirmação.',
]
