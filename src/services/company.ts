import pb from '@/lib/pocketbase/client'
import { CompanyContextRecord, asObjectArray } from '@/types/company'

const COLLECTION = 'company_context'

/** Busca o registro de contexto da empresa do usuário (cria com defaults se não existir). */
export async function getCompanyContext(): Promise<CompanyContextRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  try {
    const record = await pb.collection(COLLECTION).getFirstListItem(`user_id = "${userId}"`)
    return normalize(record)
  } catch (err: any) {
    if (err?.status !== 404) throw err
    const created = await pb.collection(COLLECTION).create({ user_id: userId })
    return normalize(created)
  }
}

export async function updateCompanyContext(
  id: string,
  data: Partial<CompanyContextRecord>,
): Promise<CompanyContextRecord> {
  const payload: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) payload[key] = JSON.stringify(value)
    else payload[key] = value
  }
  const updated = await pb.collection(COLLECTION).update(id, payload)
  return normalize(updated)
}

/** Parse seguro dos campos JSON vindos da PocketBase (string ou array). */
function normalize(record: any): CompanyContextRecord {
  return {
    ...record,
    arms: asObjectArray(record.arms),
    products: asObjectArray(record.products),
    lead_magnets: asObjectArray(record.lead_magnets),
    icp_symptoms: asObjectArray(record.icp_symptoms),
    icp_desired_state: asObjectArray(record.icp_desired_state),
    icp_ideal_profile: asObjectArray(record.icp_ideal_profile),
    icp_not_indicated: asObjectArray(record.icp_not_indicated),
    gate_fields: asObjectArray(record.gate_fields),
    product_ladder: asObjectArray(record.product_ladder),
  } as CompanyContextRecord
}
