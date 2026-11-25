import pb from '@/lib/pocketbase/client'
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

  return { ...r, networks, publish_results: publishResults } as unknown as PublicationRecord
}

export async function createPublication(data: {
  caption: string
  scheduled_date: string
  networks: SocialNetwork[]
  strategy_id?: string
  image_url?: string
}): Promise<PublicationRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const record = await pb.collection('publications').create({
    user_id: userId,
    strategy_id: data.strategy_id || null,
    caption: data.caption,
    scheduled_date: data.scheduled_date,
    networks: JSON.stringify(data.networks),
    status: 'agendada',
    image_url: data.image_url || '',
    notified: false,
  })

  return record as unknown as PublicationRecord
}

export async function updatePublication(
  id: string,
  data: Partial<PublicationRecord>,
): Promise<PublicationRecord> {
  const payload: any = { ...data }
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
