import pb from '@/lib/pocketbase/client'
import type { MediaFileInput } from '@/lib/publicationMedia'
import { PublicationRecord, SocialNetwork } from '@/types/growth'

export async function listPublications(): Promise<PublicationRecord[]> {
  const records = await pb.collection('publications').getFullList({
    sort: 'scheduled_date',
  })

  return records.map(parsePublication)
}

function parsePublication(r: any): PublicationRecord {
  let networks: SocialNetwork[] = []
  if (typeof r.networks === 'string') {
    try {
      networks = JSON.parse(r.networks)
    } catch {
      networks = [r.networks as SocialNetwork]
    }
  } else if (Array.isArray(r.networks)) {
    networks = r.networks
  }

  let publishResults = null
  if (r.publish_results) {
    try {
      publishResults =
        typeof r.publish_results === 'string' ? JSON.parse(r.publish_results) : r.publish_results
    } catch {
      publishResults = null
    }
  }

  // Campo file multi-select do PocketBase chega como array de nomes de arquivo.
  const media: string[] = Array.isArray(r.media)
    ? r.media.filter((m: unknown): m is string => typeof m === 'string')
    : []

  return { ...r, networks, publish_results: publishResults, media } as unknown as PublicationRecord
}

export async function createPublication(data: {
  caption: string
  scheduled_date: string
  networks: SocialNetwork[]
  strategy_id?: string
  image_url?: string
  /** Arquivos de mídia (imagens carrossel ou 1 vídeo) — multipart com o campo 'media'. */
  media?: MediaFileInput[]
}): Promise<PublicationRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const form = new FormData()
  form.append('user_id', userId)
  form.append('strategy_id', data.strategy_id || '')
  form.append('caption', data.caption)
  form.append('scheduled_date', data.scheduled_date)
  form.append('networks', JSON.stringify(data.networks))
  form.append('status', 'agendada')
  form.append('image_url', data.image_url || '')
  form.append('notified', 'false')
  for (const item of data.media || []) {
    form.append('media', item.file)
  }

  const record = await pb.collection('publications').create(form)

  return parsePublication(record)
}

export async function updatePublication(
  id: string,
  data: Partial<PublicationRecord>,
  /** Novos arquivos de mídia — multipart quando presentes. */
  media?: MediaFileInput[],
): Promise<PublicationRecord> {
  // Com mídia nova vai multipart; sem, JSON simples (não toca nos arquivos).
  if (media && media.length > 0) {
    const form = new FormData()
    const payload: Record<string, unknown> = { ...data }
    delete payload.media
    if (data.networks) payload.networks = JSON.stringify(data.networks)
    if (data.publish_results !== undefined) {
      payload.publish_results = JSON.stringify(data.publish_results)
    }
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined || value === null) continue
      form.append(key, typeof value === 'string' ? value : String(value))
    }
    for (const item of media) {
      form.append('media+', item.file)
    }
    const record = await pb.collection('publications').update(id, form)
    return parsePublication(record)
  }

  const payload: any = { ...data }
  delete payload.media
  if (data.networks) {
    payload.networks = JSON.stringify(data.networks)
  }
  if (data.publish_results !== undefined) {
    payload.publish_results = JSON.stringify(data.publish_results)
  }
  const record = await pb.collection('publications').update(id, payload)
  return parsePublication(record)
}

export async function deletePublication(id: string): Promise<boolean> {
  await pb.collection('publications').delete(id)
  return true
}

// Fallback manual: verifica publicações vencidas no backend (agora o cron
// autopublish faz o trabalho pesado em produção; isso cobre o clique manual).
export async function syncPendingPublications(): Promise<number> {
  const token = pb.authStore.token
  if (!token) return 0

  try {
    const res = await fetch(
      `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/publications/sync-status`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
      },
    )
    if (res.ok) {
      const data = await res.json()
      return data.updated || 0
    }
  } catch (err) {
    console.error('Failed to sync publications:', err)
  }
  return 0
}
