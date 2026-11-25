// Tipos da área "Minha Empresa" (Maestria Educação) — persistidos em company_context

export type ArmStatus = 'foco' | 'ativo' | 'futuro'

export interface CompanyArm {
  name: string
  status: ArmStatus
  focus: string
}

export interface CompanyProduct {
  name: string
  type: 'produto' | 'isca'
  description: string
}

export interface GateField {
  field: string
  value: string
}

export interface LadderStep {
  step: number
  name: string
  detail: string
}

export interface CompanyContextRecord {
  id: string
  user_id: string
  arms: CompanyArm[]
  products: CompanyProduct[]
  lead_magnets: CompanyProduct[]
  icp_description: string
  icp_core_problem: string
  icp_symptoms: string[]
  icp_desired_state: string[]
  icp_essential_condition: string
  icp_ideal_profile: string[]
  icp_not_indicated: string[]
  icp_exclusions: string
  gate_fields: GateField[]
  product_ladder: LadderStep[]
  created: string
  updated: string
}

/** Normaliza um valor de campo JSON da PocketBase para array de objetos (nunca confia). */
export function asObjectArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? (parsed as T[]) : []
    } catch {
      return []
    }
  }
  return []
}
