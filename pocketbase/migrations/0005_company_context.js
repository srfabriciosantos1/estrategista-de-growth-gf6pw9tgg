/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Nova coleção company_context (dados da empresa, editáveis pelo usuário)
    const collection = new Collection({
      name: 'company_context',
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
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        // Braços da empresa
        { name: 'arms', type: 'json', maxSize: 200000 },
        // Produtos e iscas do braço em foco
        { name: 'products', type: 'json', maxSize: 200000 },
        { name: 'lead_magnets', type: 'json', maxSize: 100000 },
        // Textos estratégicos (ICP, gate, escada, exclusões)
        { name: 'icp_description', type: 'text', maxSize: 8000 },
        { name: 'icp_core_problem', type: 'text', maxSize: 4000 },
        { name: 'icp_symptoms', type: 'json', maxSize: 60000 },
        { name: 'icp_desired_state', type: 'json', maxSize: 60000 },
        { name: 'icp_essential_condition', type: 'text', maxSize: 2000 },
        { name: 'icp_ideal_profile', type: 'json', maxSize: 60000 },
        { name: 'icp_not_indicated', type: 'json', maxSize: 60000 },
        { name: 'icp_exclusions', type: 'text', maxSize: 4000 },
        { name: 'gate_fields', type: 'json', maxSize: 100000 },
        { name: 'product_ladder', type: 'json', maxSize: 100000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_company_context_user ON company_context (user_id)'],
    })
    app.save(collection)

    // 2. Campos de braço/produto da Maestria em strategies (opcionais)
    const strategies = app.findCollectionByNameOrId('strategies')
    if (!strategies.fields.getByName('company_arm')) {
      strategies.fields.add(new TextField({ name: 'company_arm', max: 120 }))
    }
    if (!strategies.fields.getByName('company_product')) {
      strategies.fields.add(new TextField({ name: 'company_product', max: 200 }))
    }
    app.save(strategies)

    // 3. Seed idempotente: um registro de contexto Maestria por usuário existente
    const users = app.findRecordsByFilter('users', '', '', 200, 0)
    for (const u of users) {
      const existing = app.findRecordsByFilter('company_context', `user_id = "${u.id}"`, '', 1, 0)
      if (existing.length > 0) continue

      const rec = new Record(collection)
      rec.set('user_id', u.id)
      rec.set(
        'arms',
        JSON.stringify([
          {
            name: 'Maestria Conjugal',
            status: 'foco',
            focus: 'Braço com operação e ofertas ativas hoje.',
          },
          {
            name: 'Jornada da Metamorfose',
            status: 'ativo',
            focus: 'Braço ativo da Maestria Educação.',
          },
          {
            name: 'Colégio Maestria',
            status: 'futuro',
            focus: 'Será criado posteriormente.',
          },
          {
            name: 'Instituto Maestria',
            status: 'futuro',
            focus: 'Será criado posteriormente.',
          },
        ]),
      )
      rec.set(
        'products',
        JSON.stringify([
          {
            name: 'Curso MAPA',
            type: 'produto',
            description:
              'Curso da Maestria Conjugal, produto de entrada consolidado do método MAPA.',
          },
          {
            name: 'Jornada Maestria Conjugal',
            type: 'produto',
            description:
              'Mentoria em grupo, ao vivo e online — programa estruturado para casais em conflito.',
          },
          {
            name: 'Mentoria Maestria Conjugal',
            type: 'produto',
            description:
              'Acompanhamento personalizado do casal, topo da escada atual da Maestria Conjugal.',
          },
        ]),
      )
      rec.set(
        'lead_magnets',
        JSON.stringify([
          {
            name: 'MAPA dos conflitos conjugais',
            description: 'Iscas digitais de captura para casais em conflito recorrente.',
          },
          {
            name: 'Primeiros Passos para um Casamento Extraordinário',
            description: 'Iscas digitais de captura para casais no início da jornada.',
          },
        ]),
      )
      rec.set(
        'icp_description',
        'Casais cristãos formados por homem e mulher, casados, com ou sem filhos e independentemente do tempo de casamento, que vivem conflitos conjugais recorrentes, afastamento emocional ou até ameaças de separação, mas ainda desejam preservar/restaurar o casamento e não conseguem conversar de maneira produtiva para resolver seus problemas. A situação financeira não fará parte da comunicação pública. Ela aparecerá posteriormente na qualificação comercial, porque não adianta criar uma marca parecendo falar apenas com determinada faixa de renda.',
      )
      rec.set(
        'icp_core_problem',
        'Casais cristãos que não conseguem conversar e resolver conflitos.',
      )
      rec.set(
        'icp_symptoms',
        JSON.stringify([
          'Discussões recorrentes',
          'Conversas que escalam rapidamente',
          'Um fala e o outro se fecha',
          'Silêncio depois das brigas',
          'Mesmos assuntos voltando repetidamente',
          'Ressentimentos acumulados',
          'Afastamento emocional',
          'Sensação de não ser ouvido',
          'Ameaças de separação em casos mais avançados',
        ]),
      )
      rec.set(
        'icp_desired_state',
        JSON.stringify([
          'Conversar sem destruir a relação',
          'Compreender e ser compreendido',
          'Resolver assuntos pendentes',
          'Recuperar segurança emocional',
          'Reconstruir conexão',
          'Fortalecer a aliança',
          'Construir um casamento extraordinário',
        ]),
      )
      rec.set(
        'icp_essential_condition',
        'Ainda existe desejo de preservar/restaurar o casamento. Não direcionar o programa para casais LGBTQIA+.',
      )
      rec.set(
        'icp_ideal_profile',
        JSON.stringify([
          'Ainda desejam permanecer juntos',
          'Reconhecem os problemas',
          'Enfrentam conflitos recorrentes',
          'Têm dificuldade de conversar',
          'Aceitam mudanças',
          'Participam conscientemente',
        ]),
      )
      rec.set(
        'icp_not_indicated',
        JSON.stringify([
          'Violência física/sexual ou coerção grave',
          'Risco imediato à segurança',
          'Transtorno psiquiátrico descompensado',
          'Dependência química grave ativa',
          'Casos que exijam intervenção clínica/médica/jurídica prioritária',
        ]),
      )
      rec.set(
        'icp_exclusions',
        'Isso também protege Fabrício, cliente e empresa: casos de violência, risco imediato ou que exijam intervenção clínica/médica/jurídica prioritária não são direcionados ao programa.',
      )
      rec.set(
        'gate_fields',
        JSON.stringify([
          { field: 'Mercado', value: 'Casamento/desenvolvimento conjugal' },
          { field: 'Nicho', value: 'Casamentos cristãos' },
          { field: 'Recorte', value: 'Homem + mulher' },
          { field: 'Problema dominante', value: 'Conflitos conjugais mal administrados' },
          { field: 'Mecanismo de entrada', value: 'Comunicação e resolução de conflitos' },
          { field: 'Intensidade', value: 'De conflitos recorrentes até ameaça de separação' },
          { field: 'Condição', value: 'Ainda querer preservar/restaurar o casamento' },
          { field: 'Tempo de casamento', value: 'Sem restrição' },
          { field: 'Filhos', value: 'Com ou sem' },
          { field: 'Renda', value: 'Fora do posicionamento, só na qualificação' },
          { field: 'Cliente', value: 'Casal' },
          {
            field: 'Iniciadora de compra provável',
            value: 'Esposa, até dados futuros mostrarem diferente',
          },
        ]),
      )
      rec.set(
        'product_ladder',
        JSON.stringify([
          { step: 1, name: 'Conteúdo gratuito', detail: 'Redes, lives, aulas e palestras' },
          { step: 2, name: 'Captura', detail: 'Diagnóstico, aula, desafio ou material gratuito' },
          { step: 3, name: 'Produtos de entrada', detail: 'Ebook, DESAFIO 33D e MAPA' },
          { step: 4, name: 'Jornada Maestria Conjugal', detail: 'Programa estruturado em grupo' },
          {
            step: 5,
            name: 'Mentoria Maestria Conjugal',
            detail: 'Acompanhamento personalizado do casal',
          },
          {
            step: 6,
            name: 'Futuro',
            detail: 'Imersão presencial, mastermind, experiência premium, retiros',
          },
        ]),
      )
      app.save(rec)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('company_context')
      app.delete(col)
    } catch (_) {}
    const strategies = app.findCollectionByNameOrId('strategies')
    if (strategies.fields.getByName('company_arm')) strategies.fields.removeByName('company_arm')
    if (strategies.fields.getByName('company_product'))
      strategies.fields.removeByName('company_product')
    app.save(strategies)
  },
)
