import { useEffect, useState, useCallback } from 'react'
import { CompanyContextRecord } from '@/types/company'
import { getCompanyContext, updateCompanyContext } from '@/services/company'
import {
  DEFAULT_ARMS,
  DEFAULT_GATE_FIELDS,
  DEFAULT_LADDER,
  DEFAULT_PRODUCTS,
  DEFAULT_LEAD_MAGNETS,
} from '@/lib/maestriaDefaults'

/** Estado local do contexto da empresa (com defaults completos para edição). */
export interface CompanyForm {
  arms: typeof DEFAULT_ARMS
  products: typeof DEFAULT_PRODUCTS
  lead_magnets: typeof DEFAULT_LEAD_MAGNETS
  icp_description: string
  icp_core_problem: string
  icp_symptoms: string[]
  icp_desired_state: string[]
  icp_essential_condition: string
  icp_ideal_profile: string[]
  icp_not_indicated: string[]
  icp_exclusions: string
  gate_fields: typeof DEFAULT_GATE_FIELDS
  product_ladder: typeof DEFAULT_LADDER
}

const INITIAL: CompanyForm = {
  arms: DEFAULT_ARMS,
  products: DEFAULT_PRODUCTS,
  lead_magnets: DEFAULT_LEAD_MAGNETS,
  icp_description: '',
  icp_core_problem: '',
  icp_symptoms: [],
  icp_desired_state: [],
  icp_essential_condition: '',
  icp_ideal_profile: [],
  icp_not_indicated: [],
  icp_exclusions: '',
  gate_fields: DEFAULT_GATE_FIELDS,
  product_ladder: DEFAULT_LADDER,
}

export function useCompanyContext() {
  const [form, setForm] = useState<CompanyForm>(INITIAL)
  const [recordId, setRecordId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const ctx = await getCompanyContext()
        if (!active) return
        setRecordId(ctx.id)
        setForm({
          arms: ctx.arms.length ? ctx.arms : DEFAULT_ARMS,
          products: ctx.products.length ? ctx.products : DEFAULT_PRODUCTS,
          lead_magnets: ctx.lead_magnets.length ? ctx.lead_magnets : DEFAULT_LEAD_MAGNETS,
          icp_description: ctx.icp_description || '',
          icp_core_problem: ctx.icp_core_problem || '',
          icp_symptoms: ctx.icp_symptoms,
          icp_desired_state: ctx.icp_desired_state,
          icp_essential_condition: ctx.icp_essential_condition || '',
          icp_ideal_profile: ctx.icp_ideal_profile,
          icp_not_indicated: ctx.icp_not_indicated,
          icp_exclusions: ctx.icp_exclusions || '',
          gate_fields: ctx.gate_fields.length ? ctx.gate_fields : DEFAULT_GATE_FIELDS,
          product_ladder: ctx.product_ladder.length ? ctx.product_ladder : DEFAULT_LADDER,
        })
      } catch (err) {
        console.error(err)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const save = useCallback(
    async (patch?: Partial<CompanyForm>) => {
      if (!recordId) throw new Error('Contexto ainda não carregado')
      setSaving(true)
      try {
        const toSave = { ...form, ...patch }
        await updateCompanyContext(recordId, toSave as Partial<CompanyContextRecord>)
        setForm(toSave)
        return true
      } finally {
        setSaving(false)
      }
    },
    [form, recordId],
  )

  return { form, setForm, recordId, loading, saving, save }
}
