# Release 0.0.24 — Publicação em Produção

**Data:** 2026-12-03
**Ambiente de produção:** https://estrategista-de-growth-b4ee1.goskip.app
**Escopo:** apenas publicação do que já estava validado no preview. Nenhuma alteração de código ou schema nesta release.

## O que foi publicado

| Item            | Estado em produção                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Frontend 0.0.24 | Servido — app completo (home, login/cadastro, Agenda, Chat IA, Relatórios) respondendo                                            |
| Hooks pb_hooks  | `growth_api`, `metrics_sync`, `post_ideas_api`, `publications_autopublish`, `publish_selftest` — implantados via `deploy_backend` |
| Migrations      | 0001 a 0016 — todas aplicadas (inclui `0016_publication_test_fields`)                                                             |

## Verificação (evidências coletadas nos logs de produção, 15:19–15:24 UTC)

- **Rotas /backend/v1/** — `POST /backend/v1/publications/sync-status` retornou **200** (15:20 e 15:23 UTC). Esta app não expõe rota `/backend/v1/health`; o sync-status é a rota real de prova de vida usada pelo frontend. As demais rotas (`/backend/v1/metrics/sync`, `/backend/v1/agent/chat`, `/backend/v1/post-ideas`) estão registradas nos hooks ativos.
- **Agendador/publicador** — cron `autopublish_publications` executando a cada 2 min, última execução 15:24 UTC, status **ok**; cron `metrics_sync` ok às 15:23 UTC.
- **Login e telas** — tráfego real de usuário logado em produção: CompanyPage (PATCH company_context 200), Ideias de Post (mês 2026-12), Estratégias, Publicações e Notificações — todas as chamadas 200.

## Pendências fora do escopo desta release

- Prova ponta a ponta do self-test: publicação `[AUTO-TESTE]` deve aparecer como "Teste verificado" na Agenda após o ciclo 09:23/09:43 UTC.
- Conta Facebook do usuário ainda sem Página gerenciada: publicação nela falha com aviso explicativo (comportamento conhecido, não é bug).
