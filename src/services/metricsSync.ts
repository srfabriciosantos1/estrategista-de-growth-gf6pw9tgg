// Serviço de sincronização de métricas REAIS das redes conectadas
// (Instagram/Facebook por API; LinkedIn/TikTok/YouTube/X continuam manuais).
import pb from '@/lib/pocketbase/client'
import type { SocialNetwork } from '@/types/growth'
import type { MetricRecord } from '@/types/growth'
import { NETWORK_LABELS } from '@/lib/networks'

export interface SyncNetworkResult {
  network: SocialNetwork
  ok: boolean
  error?: string
  warning?: string
  followers?: number
  reach?: number
  engagement?: number
  username?: string
  page?: string
}

export interface MetricsSyncResponse {
  synced_at: string
  results: SyncNetworkResult[]
}

/** Dispara a sincronização sob demanda (botão "sincronizar agora"). */
export async function syncMetricsNow(): Promise<MetricsSyncResponse> {
  return await pb.send<MetricsSyncResponse>('/backend/v1/metrics/sync', {
    method: 'POST',
  })
}

/** Estado de exibição de uma rede na UI — nunca há número inventado. */
export type NetworkMetricState =
  | 'not_connected' // IG/FB sem conta conectada → aviso, sem número
  | 'connected_no_data' // conectada, mas ainda sem métrica sincronizada
  | 'data' // métrica real sincronizada disponível
  | 'manual' // TikTok/YouTube/X (e LinkedIn): lançamento à mão

/**
 * Classifica cada rede a partir das conexões do usuário e das métricas
 * gravadas. `connectedToolkits` vem do estado dos app connectors.
 */
export function classifyNetwork(
  network: SocialNetwork,
  connectedToolkits: Record<string, boolean>,
  metrics: MetricRecord[],
): NetworkMetricState {
  // Redes sem API de métricas aqui (LinkedIn + manuais): lançamento à mão.
  if (network === 'linkedin' || network === 'tiktok' || network === 'youtube' || network === 'x') {
    return 'manual'
  }
  if (!connectedToolkits[network]) return 'not_connected'
  return metrics.some((m) => m.network === network) ? 'data' : 'connected_no_data'
}

/** Textos e estilos de cada estado (tema noturno). */
export const NETWORK_STATE_TEXT: Record<NetworkMetricState, string> = {
  not_connected: 'não conectada — conecte em Relatórios',
  connected_no_data: 'conectada — sincronize para trazer os dados',
  data: 'dados reais sincronizados',
  manual: 'métricas lançadas manualmente',
}

/**
 * Resume a resposta do endpoint de sincronização em duas mensagens curtas
 * (uma com o que veio, outra com o que falhou) para os toasts das telas.
 */
export function summarizeSyncResults(results: SyncNetworkResult[]): {
  okText?: string
  errorText?: string
} {
  const oks = results.filter((r) => r.ok)
  const fails = results.filter((r) => !r.ok)
  const okPart = (r: SyncNetworkResult) => {
    const bits: string[] = []
    if (r.followers !== undefined) bits.push(`${r.followers.toLocaleString('pt-BR')} seguidores`)
    if (r.reach !== undefined) bits.push(`alcance ${r.reach.toLocaleString('pt-BR')}`)
    return `${NETWORK_LABELS[r.network]}: ${bits.join(' · ') || 'sem número novo'}${
      r.warning ? ` (${r.warning})` : ''
    }`
  }
  const failPart = (r: SyncNetworkResult) => `${NETWORK_LABELS[r.network]}: ${r.error ?? 'falhou'}`
  return {
    okText: oks.length > 0 ? oks.map(okPart).join(' — ') : undefined,
    errorText: fails.length > 0 ? fails.map(failPart).join(' — ') : undefined,
  }
}
