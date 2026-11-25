import { pb } from '@/lib/pocketbase/client'
import {
  GrowthKnowledge,
  DecisionRecord,
  GrowthGap,
  DECISION_CLASSIFICATIONS,
} from '@/types/growth'

const KNOWLEDGE = 'company_knowledge'
const DECISIONS = 'decision_matrix'
const GAPS = 'growth_gaps'

function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  return fn().catch((err) => {
    console.error('[growthSystem]', err)
    return fallback
  })
}

export async function listKnowledge(): Promise<GrowthKnowledge[]> {
  return safe(async () => {
    const recs = await pb.collection(KNOWLEDGE).getFullList({
      sort: '-created',
      filter: `user_id = "${pb.authStore.record?.id}"`,
    })
    return recs.map((r) => ({
      id: r.id,
      title: r.title,
      theme: r.theme,
      category: r.category,
      period: r.period || '',
      content: r.content,
      source: r.source || '',
      confidence: r.confidence || 'a_confirmar',
      created: r.created,
      updated: r.updated,
    }))
  }, [])
}

export async function createKnowledge(data: {
  title: string
  theme: string
  category: string
  period?: string
  content: string
}): Promise<GrowthKnowledge | null> {
  try {
    const rec = await pb.collection(KNOWLEDGE).create({
      user_id: pb.authStore.record?.id,
      ...data,
      source: 'manual',
      confidence: 'a_confirmar',
    })
    return {
      id: rec.id,
      title: rec.title,
      theme: rec.theme,
      category: rec.category,
      period: rec.period || '',
      content: rec.content,
      source: rec.source || '',
      confidence: rec.confidence || 'a_confirmar',
      created: rec.created,
      updated: rec.updated,
    }
  } catch (err) {
    console.error('[growthSystem] createKnowledge', err)
    return null
  }
}

export async function listDecisions(): Promise<DecisionRecord[]> {
  return safe(async () => {
    const recs = await pb.collection(DECISIONS).getFullList({
      sort: '-updated',
      filter: `user_id = "${pb.authStore.record?.id}"`,
    })
    return recs.map((r) => ({
      id: r.id,
      subject: r.subject,
      decision: r.decision,
      classification:
        r.classification && DECISION_CLASSIFICATIONS.includes(r.classification)
          ? r.classification
          : 'hipotese',
      period: r.period || '',
      context: r.context || '',
      current_status: r.current_status || '',
      growth_consequence: r.growth_consequence || '',
      source: r.source || '',
      created: r.created,
      updated: r.updated,
    }))
  }, [])
}

export async function createDecision(data: {
  subject: string
  decision: string
  classification: string
  period?: string
  context?: string
  current_status?: string
  growth_consequence?: string
}): Promise<DecisionRecord | null> {
  try {
    const rec = await pb.collection(DECISIONS).create({
      user_id: pb.authStore.record?.id,
      ...data,
      source: 'manual',
    })
    return {
      id: rec.id,
      subject: rec.subject,
      decision: rec.decision,
      classification: rec.classification,
      period: rec.period || '',
      context: rec.context || '',
      current_status: rec.current_status || '',
      growth_consequence: rec.growth_consequence || '',
      source: rec.source || '',
      created: rec.created,
      updated: rec.updated,
    }
  } catch (err) {
    console.error('[growthSystem] createDecision', err)
    return null
  }
}

export async function updateDecision(
  id: string,
  data: {
    subject: string
    decision: string
    classification: string
    period?: string
    context?: string
    current_status?: string
    growth_consequence?: string
  },
): Promise<boolean> {
  try {
    await pb.collection(DECISIONS).update(id, data)
    return true
  } catch (err) {
    console.error('[growthSystem] updateDecision', err)
    return false
  }
}

export async function deleteDecision(id: string): Promise<boolean> {
  try {
    await pb.collection(DECISIONS).delete(id)
    return true
  } catch (err) {
    console.error('[growthSystem] deleteDecision', err)
    return false
  }
}

export async function listGaps(): Promise<GrowthGap[]> {
  return safe(async () => {
    const recs = await pb.collection(GAPS).getFullList({
      sort: 'created',
      filter: `user_id = "${pb.authStore.record?.id}"`,
    })
    return recs.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      kind: r.kind,
      resolved: r.resolved ?? false,
      resolution_note: r.resolution_note || '',
      created: r.created,
      updated: r.updated,
    }))
  }, [])
}

export async function toggleGap(gap: GrowthGap, note?: string): Promise<boolean> {
  try {
    await pb.collection(GAPS).update(gap.id, {
      resolved: !gap.resolved,
      resolution_note: note ?? gap.resolution_note,
    })
    return true
  } catch (err) {
    console.error('[growthSystem] toggleGap', err)
    return false
  }
}

export async function updateGap(
  id: string,
  data: { resolved: boolean; resolution_note: string },
): Promise<boolean> {
  try {
    await pb.collection(GAPS).update(id, data)
    return true
  } catch (err) {
    console.error('[growthSystem] updateGap', err)
    return false
  }
}
