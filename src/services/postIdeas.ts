import pb from '@/lib/pocketbase/client'
import type { SocialNetwork } from '@/types/growth'
import type { PostIdeaRecord } from '@/types/postIdeas'

const COLLECTION = 'post_ideas'

function parseIdea(r: any): PostIdeaRecord {
  let networks: SocialNetwork[] = []
  if (typeof r.networks === 'string') {
    try {
      networks = JSON.parse(r.networks)
    } catch {
      networks = []
    }
  } else if (Array.isArray(r.networks)) {
    networks = r.networks
  }
  return { ...r, networks } as PostIdeaRecord
}

export async function listPostIdeas(referenceMonth?: string): Promise<PostIdeaRecord[]> {
  const filter = referenceMonth ? `reference_month = "${referenceMonth}"` : ''
  const records = await pb.collection(COLLECTION).getFullList({
    filter,
    sort: 'suggested_day, -created',
  })
  return records.map(parseIdea)
}

/** Meses (YYYY-MM) que já têm ideias geradas para o usuário logado. */
export async function listPostIdeaMonths(): Promise<string[]> {
  const records = await pb.collection(COLLECTION).getFullList({
    fields: 'reference_month',
  })
  return Array.from(new Set(records.map((r) => r.reference_month)))
}

export async function updatePostIdea(
  id: string,
  data: Partial<PostIdeaRecord>,
): Promise<PostIdeaRecord> {
  const payload: any = { ...data }
  if (data.networks) {
    payload.networks = JSON.stringify(data.networks)
  }
  const record = await pb.collection(COLLECTION).update(id, payload)
  return parseIdea(record)
}

export async function deletePostIdea(id: string): Promise<boolean> {
  await pb.collection(COLLECTION).delete(id)
  return true
}

export interface GenerateIdeasResult {
  month: string
  created: number
  attempts: number
  total_after: number | null
  warning?: string
  error?: string
  sample_titles?: string[]
}

/**
 * Chama o backend (hook pb_hooks) que conversa com o agente nativo
 * 'estrategista-growth' e persiste 30+ ideias do mês na coleção post_ideas.
 */
export async function generatePostIdeas(referenceMonth: string): Promise<GenerateIdeasResult> {
  const token = pb.authStore.token
  if (!token) throw new Error('Usuário não autenticado')

  const res = await fetch(`${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/post-ideas/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify({ reference_month: referenceMonth }),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error || 'Falha ao gerar ideias com a IA.')
  }
  return data as GenerateIdeasResult
}

/**
 * Marca a ideia como 'agendada' — chamado pela tela da Agenda quando uma
 * publicação é criada a partir de uma ideia (o preenchimento do formulário
 * acontece por navegação com state; a marcação acontece aqui).
 */
export async function markIdeaAsScheduled(ideaId: string): Promise<void> {
  await updatePostIdea(ideaId, { status: 'agendada' })
}
