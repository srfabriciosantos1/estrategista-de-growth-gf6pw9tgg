// Serviço de sincronização de métricas REAIS das redes conectadas
// (Instagram/Facebook por API; LinkedIn/TikTok/YouTube/X continuam manuais).
import pb from '@/lib/pocketbase/client'
import { CONNECTED_NETWORKS, type SocialNetwork } from '@/types/growth'
import type { MetricRecord } from '@/types/growth'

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
  return await pb.send<MetricsSyncResponse>('/api/backend/v1/metrics/sync', {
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
