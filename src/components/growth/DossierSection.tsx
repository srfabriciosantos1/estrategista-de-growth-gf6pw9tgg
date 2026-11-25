import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { buildIdentity } from '@/lib/growthSystemData'

export default function DossierSection() {
  const identity = buildIdentity()
  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-lg font-semibold text-slate-100 mb-1">Identidade e propósito</h2>
        <p className="text-sm text-slate-400 mb-3">
          Reconstruído a partir do histórico de conversas e da transcrição integral do Projeto
          Maestria — itens marcados como "a confirmar" não devem ser usados em material público.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {identity.map((item) => (
            <Card key={item.title} className="bg-slate-900/60 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
                  {item.title}
                  <Badge
                    className={
                      item.status === 'confirmado'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-orange-500/15 text-orange-300 border-orange-500/30'
                    }
                  >
                    {item.status === 'confirmado' ? 'Confirmado' : 'A confirmar'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-300">{item.content}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-100 mb-1">Público e mercado</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-200">ICP 1.1 / Gate 1.2</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-300">
              As definições vigentes de cliente ideal, dores, desejos, objeções e não indicados
              estão versionadas na área Minha Empresa (ICP 1.1, Gate 1.2). Consulte lá — esta seção
              não duplica o dado.
            </CardContent>
          </Card>
          <Card className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-200">Metodologia SARAR</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-300">
              Fundamentos, etapas, ferramentas e ativos da metodologia estão registrados na base de
              conhecimento (aba abaixo, filtros por tema "Metodologia"). O dossiê referencia, a base
              de conhecimento preserva o texto integral.
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-100 mb-1">Produtos</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-200">Escada de produtos</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-300">
              Existentes, planejados e descontinuados — com preço, status e papel no funil — estão
              cadastrados em Minha Empresa &gt; Escada de produtos. Preços históricos e condições
              comerciais: confirmar em Lacunas e Pendências.
            </CardContent>
          </Card>
          <Card className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-200">Estrutura empresarial</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-300">
              Societária, jurídica/contábil, financeira e ferramentas: reconstruídas na base de
              conhecimento. Pendências de formalização estão em Lacunas e Pendências — nunca são
              apresentadas como resolvidas.
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
