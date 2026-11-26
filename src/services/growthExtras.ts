import pb from '@/lib/pocketbase/client'
import {
  SocialNetwork,
  SocialProfileRecord,
  MetricRecord,
  NotificationRecord,
  SubscriptionRecord,
} from '@/types/growth'

// Social Profiles
export async function listSocialProfiles(): Promise<SocialProfileRecord[]> {
  const records = await pb.collection('social_profiles').getFullList({
    sort: 'network',
  })
  return records as unknown as SocialProfileRecord[]
}

export async function upsertSocialProfile(data: {
  network: SocialNetwork
  username: string
  profile_url: string
}): Promise<SocialProfileRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const existing = await pb.collection('social_profiles').getFullList({
    filter: `network = "${data.network}"`,
  })

  if (existing.length > 0) {
    const updated = await pb.collection('social_profiles').update(existing[0].id, {
      username: data.username,
      profile_url: data.profile_url,
    })
    return updated as unknown as SocialProfileRecord
  }

  const created = await pb.collection('social_profiles').create({
    user_id: userId,
    network: data.network,
    username: data.username,
    profile_url: data.profile_url,
  })
  return created as unknown as SocialProfileRecord
}

// Metrics — últimos 120 registros bastam para o histórico da tela (a página
// agrega o mais recente por rede; carregar tudo pesava a abertura).
export async function listMetrics(): Promise<MetricRecord[]> {
  const records = await pb.collection('metrics').getList(1, 120, {
    sort: '-created',
  })
  return records.items as unknown as MetricRecord[]
}

export async function createMetric(data: {
  network: SocialNetwork
  period: string
  followers: number
  reach: number
  engagement: number
  notes?: string
}): Promise<MetricRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const record = await pb.collection('metrics').create({
    user_id: userId,
    ...data,
  })
  return record as unknown as MetricRecord
}

// Notifications
export async function listNotifications(): Promise<NotificationRecord[]> {
  // Os avisos mais recentes bastam para o feed da tela (50 itens).
  const records = await pb.collection('notifications').getList(1, 50, {
    sort: '-created',
  })
  return records.items as unknown as NotificationRecord[]
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await pb.collection('notifications').update(id, { read: true })
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const unread = await pb.collection('notifications').getFullList({
    filter: 'read = false',
  })
  for (const n of unread) {
    await pb.collection('notifications').update(n.id, { read: true })
  }
}

// Subscriptions (demonstration)
export async function getCurrentSubscription(): Promise<SubscriptionRecord | null> {
  try {
    const records = await pb.collection('subscriptions').getFullList({
      sort: '-created',
      filter: 'status = "ativo"',
    })
    return records.length > 0 ? (records[0] as unknown as SubscriptionRecord) : null
  } catch {
    return null
  }
}

export async function subscribePlan(
  plan: 'starter' | 'expert_pro' | 'growth_master',
  billing: 'mensal' | 'anual',
): Promise<SubscriptionRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const priceMap: Record<string, number> = {
    starter: billing === 'mensal' ? 97 : 970,
    expert_pro: billing === 'mensal' ? 197 : 1970,
    growth_master: billing === 'mensal' ? 397 : 3970,
  }

  const record = await pb.collection('subscriptions').create({
    user_id: userId,
    plan,
    status: 'ativo',
    price: priceMap[plan] || 197,
    billing_cycle: billing,
  })

  await pb
    .collection('notifications')
    .create({
      user_id: userId,
      title: 'Assinatura confirmada (Demonstração)',
      message: `Seu plano ${plan.replace('_', ' ').toUpperCase()} (${billing}) está ativo no ambiente de demonstração!`,
      type: 'system',
      read: false,
      link: '/planos',
    })
    .catch(() => {})

  return record as unknown as SubscriptionRecord
}
