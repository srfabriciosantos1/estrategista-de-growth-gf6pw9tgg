import { CompanyArm, CompanyProduct, GateField, LadderStep } from '@/types/company'

/** Braços da Maestria Educação (defaults — editáveis na tela Minha Empresa). */
export const DEFAULT_ARMS: CompanyArm[] = [
  {
    name: 'Maestria Conjugal',
    status: 'foco',
    focus: 'Braço com operação e ofertas ativas hoje.',
  },
  { name: 'Jornada da Metamorfose', status: 'ativo', focus: 'Braço ativo da Maestria Educação.' },
  { name: 'Colégio Maestria', status: 'futuro', focus: 'Será criado posteriormente.' },
  { name: 'Instituto Maestria', status: 'futuro', focus: 'Será criado posteriormente.' },
]

/** Produtos do braço Maestria Conjugal (defaults). */
export const DEFAULT_PRODUCTS: CompanyProduct[] = [
  {
    name: 'Curso MAPA',
    type: 'produto',
    description: 'Curso da Maestria Conjugal, produto de entrada consolidado do método MAPA.',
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
]

/** Iscas digitais (defaults). */
export const DEFAULT_LEAD_MAGNETS: CompanyProduct[] = [
  {
    name: 'MAPA dos conflitos conjugais',
    type: 'isca',
    description: 'Iscas digitais de captura para casais em conflito recorrente.',
  },
  {
    name: 'Primeiros Passos para um Casamento Extraordinário',
    type: 'isca',
    description: 'Iscas digitais de captura para casais no início da jornada.',
  },
]

/** Gate 1.2 — ICP em resumo (defaults). */
export const DEFAULT_GATE_FIELDS: GateField[] = [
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
]

/** Escada de produtos (defaults — degraus de 1 a 6). */
export const DEFAULT_LADDER: LadderStep[] = [
  { step: 1, name: 'Conteúdo gratuito', detail: 'Redes, lives, aulas e palestras' },
  { step: 2, name: 'Captura', detail: 'Diagnóstico, aula, desafio ou material gratuito' },
  { step: 3, name: 'Produtos de entrada', detail: 'Ebook, DESAFIO 33D e MAPA' },
  { step: 4, name: 'Jornada Maestria Conjugal', detail: 'Programa estruturado em grupo' },
  { step: 5, name: 'Mentoria Maestria Conjugal', detail: 'Acompanhamento personalizado do casal' },
  {
    step: 6,
    name: 'Futuro',
    detail: 'Imersão presencial, mastermind, experiência premium, retiros',
  },
]

/** Notas iniciais da etapa 1 (Posicionamento) — ICP 1.1 + Gate 1.2 como guia. */
export function buildPositioningNotes(ctx: {
  icp_description: string
  icp_core_problem: string
  icp_essential_condition: string
  icp_not_indicated: string[]
  gate_fields: GateField[]
  product_ladder: LadderStep[]
}): string {
  const gate = ctx.gate_fields.map((g) => `• ${g.field}: ${g.value}`).join('\n')
  const exclusoes = ctx.icp_not_indicated.map((n) => `• ${n}`).join('\n')
  const escada = ctx.product_ladder.map((s) => `${s.step}. ${s.name} — ${s.detail}`).join('\n')

  return `GUIA DE POSICIONAMENTO — ICP Maestria Conjugal (v1.1)

ICP: ${ctx.icp_description}

Problema central: ${ctx.icp_core_problem}
Condição essencial: ${ctx.icp_essential_condition}

Gate 1.2 (definições):
${gate}

NÃO indicado (exclusões):
${exclusoes}

Escada de produtos (onde esta estratégia entra):
${escada}`
}
