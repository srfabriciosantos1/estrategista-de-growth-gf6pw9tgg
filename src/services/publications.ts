import pb from '@/lib/pocketbase/client'
import { PublicationRecord, SocialNetwork } from '@/types/growth'

export async function listPublications(): Promise<PublicationRecord[]> {
  const records = await pb.collection('publications').getFullList({
    sort: 'scheduled_date',
  })

  return records.map((r) => {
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
    return {
      ...r,
      networks,
    } as unknown as PublicationRecord
  })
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

  // Check if scheduled_date is in the past or immediately ready
  const isPast = new Date(data.scheduled_date).getTime() <= Date.now()
  const initialStatus = isPast ? 'pronta' : 'agendada'

  const record = await pb.collection('publications').create({
    user_id: userId,
    strategy_id: data.strategy_id || null,
    caption: data.caption,
    scheduled_date: data.scheduled_date,
    networks: JSON.stringify(data.networks),
    status: initialStatus,
    image_url: data.image_url || '',
    notified: isPast,
  })

  if (isPast) {
    await pb
      .collection('notifications')
      .create({
        user_id: userId,
        title: 'Publicação pronta para publicar',
        message: `O horário programado para o post "${data.caption.slice(0, 45)}..." chegou. Pronto para postar!`,
        type: 'publication',
        read: false,
        link: '/agenda',
      })
      .catch(() => {})
  }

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
  const record = await pb.collection('publications').update(id, payload)
  return record as unknown as PublicationRecord
}

export async function deletePublication(id: string): Promise<boolean> {
  await pb.collection('publications').delete(id)
  return true
}

// Sync check: promotes past 'agendada' to 'pronta' and generates notification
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
