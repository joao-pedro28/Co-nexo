import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { Aluno, Agendamento, Consultor, EntradaDiarioDeBordo } from '../types';
import { normalizeConsultorId } from '../context/AppContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  EmptyState,
  Input,
  StatCard,
} from './ui';
import { cn, formatarDataBR, formatarStatusAgendamento, formatarTipoSessao } from '../lib/utils';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  Eye,
  Filter,
  Layers,
  PieChart as PieChartIcon,
  RotateCcw,
  Search,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

interface RegisMetricasBIProps {
  alunos: Aluno[];
  agendamentos: Agendamento[];
  consultores: Consultor[];
  diarios: EntradaDiarioDeBordo[];
}

// Paleta executiva inspirada na identidade Co.Nexo / SENAC SAJ + Power BI
const CORES_MEI: Record<string, string> = {
  'MEI Aberto e Ativo': '#10B981',
  'Em Análise / Documentação': '#F59E0B',
  'Informal / Sem CNPJ': '#64748B',
  'Desistência / Sem Interesse': '#F43F5E',
};

const CORES_TRILHA: Record<string, string> = {
  'Trilha 1: Estruturando o Plano do Negócio': '#004B8D',
  'Trilha 2: Empreendendo um Pequeno Negócio': '#84CC16',
  'Sem Trilha Definida': '#94A3B8',
};

const CORES_FUNIL: Record<string, string> = {
  'Inscritos / Triagem': '#0EA5E9',
  'Em Trilha': '#004B8D',
  'Concluídos': '#8B5CF6',
  'MEI Formalizado': '#10B981',
  'Desligados': '#F43F5E',
};

const CORES_RAMOS = ['#004B8D', '#0EA5E9', '#10B981', '#84CC16', '#F59E0B', '#8B5CF6', '#EC4899', '#64748B'];

type EtapaFunil = 'Inscritos / Triagem' | 'Em Trilha' | 'Concluídos' | 'MEI Formalizado' | 'Desligados';

const getEtapaFunil = (a: Aluno): EtapaFunil => {
  if (a.statusPrograma === 'Desligado') return 'Desligados';
  if (a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado') return 'MEI Formalizado';
  if (a.statusPrograma === 'Concluído') return 'Concluídos';
  if (a.statusPrograma.startsWith('Em Trilha')) return 'Em Trilha';
  return 'Inscritos / Triagem';
};

export const RegisMetricasBI: React.FC<RegisMetricasBIProps> = ({
  alunos,
  agendamentos,
  consultores,
  diarios,
}) => {
  // Slicers interativos estilo Power BI (cross-filtering)
  const [filtroMei, setFiltroMei] = useState<string | null>(null);
  const [filtroTrilha, setFiltroTrilha] = useState<string | null>(null);
  const [filtroRamo, setFiltroRamo] = useState<string | null>(null);
  const [filtroFunil, setFiltroFunil] = useState<EtapaFunil | null>(null);
  const [filtroConsultoraId, setFiltroConsultoraId] = useState<string | null>(null);
  const [buscaMicro, setBuscaMicro] = useState('');

  // Drill-down Micro: Ficha detalhada do mentorado
  const [alunoDetalhe, setAlunoDetalhe] = useState<Aluno | null>(null);

  const toggleFiltro = <T,>(atual: T | null, valor: T, setter: (v: T | null) => void) => {
    setter(atual === valor ? null : valor);
  };

  const limparTodosFiltros = () => {
    setFiltroMei(null);
    setFiltroTrilha(null);
    setFiltroRamo(null);
    setFiltroFunil(null);
    setFiltroConsultoraId(null);
    setBuscaMicro('');
  };

  const temFiltroAtivo = Boolean(
    filtroMei || filtroTrilha || filtroRamo || filtroFunil || filtroConsultoraId || buscaMicro.trim()
  );

  // Mapa de consultora principal por aluno (baseado em agendamentos/diários)
  const consultorasPorAluno = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    agendamentos.forEach((ag) => {
      const cId = normalizeConsultorId(ag.consultorId);
      if (!map[ag.alunoId]) map[ag.alunoId] = new Set();
      map[ag.alunoId].add(cId);
    });
    diarios.forEach((d) => {
      const cId = normalizeConsultorId(d.consultorId);
      if (!map[d.alunoId]) map[d.alunoId] = new Set();
      map[d.alunoId].add(cId);
    });
    return map;
  }, [agendamentos, diarios]);

  // Base filtrada por todos os slicers ativos (Cross-filtering)
  const alunosFiltrados = useMemo(() => {
    const q = buscaMicro.trim().toLowerCase();
    return alunos.filter((a) => {
      if (filtroMei && (a.statusMei || 'Informal / Sem CNPJ') !== filtroMei) return false;
      if (filtroTrilha && (a.trilha || 'Sem Trilha Definida') !== filtroTrilha) return false;
      if (filtroRamo && (a.ramo || 'Outros') !== filtroRamo) return false;
      if (filtroFunil && getEtapaFunil(a) !== filtroFunil) return false;
      if (filtroConsultoraId) {
        const setCons = consultorasPorAluno[a.id];
        if (!setCons || !setCons.has(filtroConsultoraId)) return false;
      }
      if (
        q &&
        !a.nome.toLowerCase().includes(q) &&
        !a.negocio.toLowerCase().includes(q) &&
        !(a.ramo || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [alunos, filtroMei, filtroTrilha, filtroRamo, filtroFunil, filtroConsultoraId, buscaMicro, consultorasPorAluno]);

  const idsAlunosFiltrados = useMemo(() => new Set(alunosFiltrados.map((a) => a.id)), [alunosFiltrados]);

  const agendamentosFiltrados = useMemo(
    () =>
      agendamentos.filter((ag) => {
        if (!idsAlunosFiltrados.has(ag.alunoId)) return false;
        if (filtroConsultoraId && normalizeConsultorId(ag.consultorId) !== filtroConsultoraId) return false;
        return true;
      }),
    [agendamentos, idsAlunosFiltrados, filtroConsultoraId]
  );

  // Helpers por aluno
  const getHorasAluno = (alunoId: string): number =>
    agendamentos
      .filter((ag) => ag.alunoId === alunoId && ag.status === 'realizado')
      .reduce((acc, curr) => acc + (curr.tipo === 'triagem' || curr.tipo === 'diagnostico_1h' ? 1 : 2), 0);

  // KPIs MACRO dinâmicos (reagem aos filtros clicados)
  const totalFiltrados = alunosFiltrados.length;
  const meisAtivosFiltrados = alunosFiltrados.filter(
    (a) => a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado'
  ).length;
  const taxaMeiFiltrada = totalFiltrados > 0 ? ((meisAtivosFiltrados / totalFiltrados) * 100).toFixed(1) : '0.0';

  const horasFiltradas = agendamentosFiltrados
    .filter((ag) => ag.status === 'realizado')
    .reduce((acc, curr) => acc + (curr.tipo === 'triagem' || curr.tipo === 'diagnostico_1h' ? 1 : 2), 0);
  const mediaHorasFiltrada = totalFiltrados > 0 ? (horasFiltradas / totalFiltrados).toFixed(1) : '0.0';

  const realizadasCount = agendamentosFiltrados.filter((ag) => ag.status === 'realizado').length;
  const faltasCount = agendamentosFiltrados.filter(
    (ag) => ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h'
  ).length;
  const sessoesEncerradas = realizadasCount + faltasCount;
  const taxaAssiduidadeFiltrada =
    sessoesEncerradas > 0 ? ((realizadasCount / sessoesEncerradas) * 100).toFixed(1) : '100.0';

  const ativosFiltrados = alunosFiltrados.filter((a) => a.statusPrograma !== 'Desligado').length;
  const taxaRetencaoFiltrada = totalFiltrados > 0 ? ((ativosFiltrados / totalFiltrados) * 100).toFixed(1) : '100.0';

  // Dados para Gráfico 1: Pizza / Donut de Formalização MEI
  const dadosMei = useMemo(() => {
    const counts: Record<string, number> = {};
    alunosFiltrados.forEach((a) => {
      const k = a.statusMei || 'Informal / Sem CNPJ';
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        shortName:
          name === 'MEI Aberto e Ativo'
            ? 'MEI Ativo'
            : name === 'Em Análise / Documentação'
            ? 'Em Análise'
            : name === 'Informal / Sem CNPJ'
            ? 'Informal'
            : 'Sem Interesse',
        value,
        color: CORES_MEI[name] || '#64748B',
      }))
      .sort((a, b) => b.value - a.value);
  }, [alunosFiltrados]);

  // Dados para Gráfico 2: Pizza / Donut de Trilhas
  const dadosTrilhas = useMemo(() => {
    const counts: Record<string, number> = {};
    alunosFiltrados.forEach((a) => {
      const k = a.trilha || 'Sem Trilha Definida';
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        shortName: name.startsWith('Trilha 1')
          ? 'Trilha 1 · Plano do Negócio'
          : name.startsWith('Trilha 2')
          ? 'Trilha 2 · Pequeno Negócio'
          : 'Sem Trilha',
        value,
        color: CORES_TRILHA[name] || '#94A3B8',
      }))
      .sort((a, b) => b.value - a.value);
  }, [alunosFiltrados]);

  // Dados para Gráfico 3: Barras Horizontais por Ramo de Atividade
  const dadosRamos = useMemo(() => {
    const counts: Record<string, number> = {};
    alunosFiltrados.forEach((a) => {
      const ramo = a.ramo || 'Outros';
      counts[ramo] = (counts[ramo] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value], idx) => ({
        name,
        shortName: name.length > 22 ? `${name.slice(0, 20)}…` : name,
        value,
        color: CORES_RAMOS[idx % CORES_RAMOS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [alunosFiltrados]);

  // Dados para Gráfico 4: Barras de Funil do Programa
  const dadosFunil = useMemo(() => {
    const ordem: EtapaFunil[] = ['Inscritos / Triagem', 'Em Trilha', 'Concluídos', 'MEI Formalizado', 'Desligados'];
    return ordem.map((etapa) => ({
      name: etapa,
      value: alunosFiltrados.filter((a) => getEtapaFunil(a) === etapa).length,
      color: CORES_FUNIL[etapa],
    }));
  }, [alunosFiltrados]);

  // Dados para Gráfico 5: Produtividade por Consultora (Aline vs Laize)
  const dadosConsultoras = useMemo(() => {
    const ativas = consultores.filter((c) => c.id === 'c1' || c.id === 'c2');
    return ativas.map((c) => {
      const agsCons = agendamentosFiltrados.filter((ag) => normalizeConsultorId(ag.consultorId) === c.id);
      return {
        id: c.id,
        name: c.nome.split(' ')[0],
        nomeCompleto: c.nome,
        Realizadas: agsCons.filter((ag) => ag.status === 'realizado').length,
        Agendadas: agsCons.filter((ag) => ag.status === 'agendado' || ag.status === 'confirmado').length,
        Faltas: agsCons.filter((ag) => ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h').length,
      };
    });
  }, [consultores, agendamentosFiltrados]);

  const consultoraFiltroObj = filtroConsultoraId
    ? consultores.find((c) => c.id === filtroConsultoraId)
    : null;

  // Dados do modal Drill-Down Micro do mentorado
  const agendamentosDetalhe = useMemo(
    () =>
      alunoDetalhe
        ? agendamentos
            .filter((ag) => ag.alunoId === alunoDetalhe.id)
            .sort((a, b) => b.data.localeCompare(a.data))
        : [],
    [alunoDetalhe, agendamentos]
  );

  const diariosDetalhe = useMemo(
    () =>
      alunoDetalhe
        ? diarios
            .filter((d) => d.alunoId === alunoDetalhe.id)
            .sort((a, b) => b.numeroEncontro - a.numeroEncontro)
        : [],
    [alunoDetalhe, diarios]
  );

  return (
    <div className="space-y-5">
      {/* BARRA DE SLICERS / FILTROS INTERATIVOS ESTILO POWER BI */}
      <Card className="p-3.5 border-border-subtle bg-surface">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Filter className="w-3.5 h-3.5 text-accent-soft-text" strokeWidth={1.75} />
              Filtros Interativos (BI):
            </span>

            {!temFiltroAtivo ? (
              <span className="text-xs text-foreground-muted">
                Clique em qualquer fatia de pizza ou barra nos gráficos abaixo para filtrar do macro ao micro.
              </span>
            ) : (
              <>
                {filtroMei && (
                  <button
                    type="button"
                    onClick={() => setFiltroMei(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text border border-accent-soft-border cursor-pointer hover:opacity-80"
                  >
                    <span>MEI: {filtroMei}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filtroTrilha && (
                  <button
                    type="button"
                    onClick={() => setFiltroTrilha(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text border border-accent-soft-border cursor-pointer hover:opacity-80"
                  >
                    <span>Trilha: {filtroTrilha.split(':')[0]}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filtroRamo && (
                  <button
                    type="button"
                    onClick={() => setFiltroRamo(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text border border-accent-soft-border cursor-pointer hover:opacity-80"
                  >
                    <span>Ramo: {filtroRamo}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filtroFunil && (
                  <button
                    type="button"
                    onClick={() => setFiltroFunil(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text border border-accent-soft-border cursor-pointer hover:opacity-80"
                  >
                    <span>Etapa: {filtroFunil}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {consultoraFiltroObj && (
                  <button
                    type="button"
                    onClick={() => setFiltroConsultoraId(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text border border-accent-soft-border cursor-pointer hover:opacity-80"
                  >
                    <span>Consultora: {consultoraFiltroObj.nome}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="accent" className="tabular-nums">
              {totalFiltrados} de {alunos.length} mentorados
            </Badge>
            {temFiltroAtivo && (
              <Button variant="outline" size="xs" onClick={limparTodosFiltros}>
                <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
                Limpar Filtros
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* CAMADA MACRO: 4 KPIs DINÂMICOS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Empreendedores no Recorte"
          value={totalFiltrados}
          meta={`${alunos.length > 0 ? Math.round((totalFiltrados / alunos.length) * 100) : 0}% da base total (${alunos.length})`}
          tone="accent"
          icon={<Users className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Conversão MEI (Recorte)"
          value={`${taxaMeiFiltrada}%`}
          meta={`${meisAtivosFiltrados} MEIs formalizados`}
          tone="success"
          icon={<Building2 className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Horas Executadas"
          value={`${horasFiltradas}h`}
          meta={`Média de ${mediaHorasFiltrada}h por mentorado`}
          tone="neutral"
          icon={<Clock className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Assiduidade / Retenção"
          value={`${taxaAssiduidadeFiltrada}%`}
          meta={`Retenção: ${taxaRetencaoFiltrada}% · ${faltasCount} faltas`}
          tone={Number(taxaAssiduidadeFiltrada) >= 85 ? 'success' : 'warning'}
          icon={<Activity className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* CAMADA INTERMEDIÁRIA — LINHA 1: 2 GRÁFICOS DE PIZZA/DONUT INTERATIVOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Gráfico 1: Donut MEI */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <PieChartIcon className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
                Formalização MEI
              </CardTitle>
              <CardDescription>Clique em uma fatia para filtrar os empreendedores por situação MEI.</CardDescription>
            </div>
            {filtroMei && (
              <Button variant="ghost" size="xs" onClick={() => setFiltroMei(null)}>
                Limpar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {dadosMei.length === 0 ? (
              <EmptyState title="Sem dados para este recorte" description="Remova filtros ativos para visualizar o gráfico." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-7 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosMei}
                        dataKey="value"
                        nameKey="shortName"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                        onClick={(entry) => {
                          if (entry?.name) toggleFiltro(filtroMei, entry.name, setFiltroMei);
                        }}
                        className="cursor-pointer outline-none"
                      >
                        {dadosMei.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                            opacity={filtroMei && filtroMei !== item.name ? 0.35 : 1}
                            stroke={filtroMei === item.name ? '#0F172A' : 'transparent'}
                            strokeWidth={filtroMei === item.name ? 2 : 0}
                          />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value) => [`${value} empreendedor(es)`, 'Total']}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle, #e2e8f0)',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-5 space-y-2 text-xs tabular-nums">
                  {dadosMei.map((item) => {
                    const ativo = filtroMei === item.name;
                    const pct = totalFiltrados > 0 ? Math.round((item.value / totalFiltrados) * 100) : 0;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => toggleFiltro(filtroMei, item.name, setFiltroMei)}
                        className={cn(
                          'w-full flex items-center justify-between gap-2 p-2 rounded-control border text-left transition-colors cursor-pointer',
                          ativo
                            ? 'border-accent bg-accent-soft/50'
                            : 'border-border-subtle bg-subtle/30 hover:bg-subtle/60'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="truncate font-medium text-foreground">{item.shortName}</span>
                        </span>
                        <span className="font-semibold text-foreground shrink-0">
                          {item.value} <span className="text-foreground-muted font-normal">({pct}%)</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfico 2: Donut Trilhas */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
                Distribuição por Trilhas Co.Nexo
              </CardTitle>
              <CardDescription>Clique em uma trilha para filtrar todos os indicadores e a tabela.</CardDescription>
            </div>
            {filtroTrilha && (
              <Button variant="ghost" size="xs" onClick={() => setFiltroTrilha(null)}>
                Limpar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {dadosTrilhas.length === 0 ? (
              <EmptyState title="Sem dados para este recorte" description="Remova filtros ativos para visualizar o gráfico." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-6 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosTrilhas}
                        dataKey="value"
                        nameKey="shortName"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                        onClick={(entry) => {
                          if (entry?.name) toggleFiltro(filtroTrilha, entry.name, setFiltroTrilha);
                        }}
                        className="cursor-pointer outline-none"
                      >
                        {dadosTrilhas.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                            opacity={filtroTrilha && filtroTrilha !== item.name ? 0.35 : 1}
                            stroke={filtroTrilha === item.name ? '#0F172A' : 'transparent'}
                            strokeWidth={filtroTrilha === item.name ? 2 : 0}
                          />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value) => [`${value} empreendedor(es)`, 'Total']}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle, #e2e8f0)',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-6 space-y-2 text-xs tabular-nums">
                  {dadosTrilhas.map((item) => {
                    const ativo = filtroTrilha === item.name;
                    const pct = totalFiltrados > 0 ? Math.round((item.value / totalFiltrados) * 100) : 0;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => toggleFiltro(filtroTrilha, item.name, setFiltroTrilha)}
                        className={cn(
                          'w-full flex items-center justify-between gap-2 p-2.5 rounded-control border text-left transition-colors cursor-pointer',
                          ativo
                            ? 'border-accent bg-accent-soft/50'
                            : 'border-border-subtle bg-subtle/30 hover:bg-subtle/60'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="truncate font-medium text-foreground">{item.shortName}</span>
                        </span>
                        <span className="font-semibold text-foreground shrink-0">
                          {item.value} <span className="text-foreground-muted font-normal">({pct}%)</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* CAMADA INTERMEDIÁRIA — LINHA 2: 3 GRÁFICOS DE BARRAS INTERATIVOS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Gráfico 3: Funil do Programa (Barras Verticais) */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
                Funil de Evolução
              </CardTitle>
              <CardDescription>Clique em uma etapa para detalhar os mentorados.</CardDescription>
            </div>
            {filtroFunil && (
              <Button variant="ghost" size="xs" onClick={() => setFiltroFunil(null)}>
                Limpar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosFunil} margin={{ top: 8, right: 8, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <RechartsTooltip
                    formatter={(value) => [`${value} mentorado(s)`, 'Quantidade']}
                    contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.name) toggleFiltro(filtroFunil, data.name as EtapaFunil, setFiltroFunil);
                    }}
                  >
                    {dadosFunil.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        opacity={filtroFunil && filtroFunil !== entry.name ? 0.35 : 1}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Gráfico 4: Ramos de Atividade (Barras Horizontais) */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
                Empreendedores por Ramo
              </CardTitle>
              <CardDescription>Clique em um segmento para filtrar o dashboard.</CardDescription>
            </div>
            {filtroRamo && (
              <Button variant="ghost" size="xs" onClick={() => setFiltroRamo(null)}>
                Limpar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {dadosRamos.length === 0 ? (
              <EmptyState title="Sem ramos neste recorte" description="Limpe os filtros para visualizar os segmentos." />
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dadosRamos}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={115}
                      tick={{ fontSize: 10 }}
                    />
                    <RechartsTooltip
                      formatter={(value, _name, props) => [`${value} mentorado(s)`, props?.payload?.name || 'Ramo']}
                      contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[0, 6, 6, 0]}
                      className="cursor-pointer"
                      onClick={(data) => {
                        if (data?.name) toggleFiltro(filtroRamo, data.name, setFiltroRamo);
                      }}
                    >
                      {dadosRamos.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                          opacity={filtroRamo && filtroRamo !== entry.name ? 0.35 : 1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfico 5: Produtividade por Consultora */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <Target className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
                Atendimentos por Consultora
              </CardTitle>
              <CardDescription>Clique na consultora para filtrar os mentorados atendidos.</CardDescription>
            </div>
            {filtroConsultoraId && (
              <Button variant="ghost" size="xs" onClick={() => setFiltroConsultoraId(null)}>
                Limpar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosConsultoras} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="Realizadas"
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.id) toggleFiltro(filtroConsultoraId, data.id, setFiltroConsultoraId);
                    }}
                  />
                  <Bar
                    dataKey="Agendadas"
                    fill="#004B8D"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.id) toggleFiltro(filtroConsultoraId, data.id, setFiltroConsultoraId);
                    }}
                  />
                  <Bar
                    dataKey="Faltas"
                    fill="#F43F5E"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.id) toggleFiltro(filtroConsultoraId, data.id, setFiltroConsultoraId);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CAMADA MICRO: TABELA ANALÍTICA DE MENTORADOS COM DRILL-DOWN */}
      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-accent-soft-text" strokeWidth={1.75} />
              Detalhamento Micro — Mentorados ({alunosFiltrados.length})
            </CardTitle>
            <CardDescription>
              Clique em qualquer empreendedor para abrir a ficha completa com histórico de sessões e diário de bordo.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
            <Input
              value={buscaMicro}
              onChange={(e) => setBuscaMicro(e.target.value)}
              placeholder="Buscar mentorado, negócio ou ramo..."
              className="pl-8 h-8"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {alunosFiltrados.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Nenhum mentorado corresponde aos filtros atuais"
                description="Clique em 'Limpar Filtros' para retornar à visão macro completa."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                  <tr>
                    <th className="py-2.5 px-4">Mentorado &amp; Negócio</th>
                    <th className="py-2.5 px-4">Ramo</th>
                    <th className="py-2.5 px-4">Trilha</th>
                    <th className="py-2.5 px-4">Status MEI</th>
                    <th className="py-2.5 px-4">Progresso</th>
                    <th className="py-2.5 px-4 text-right">Horas</th>
                    <th className="py-2.5 px-4 text-right">Faltas</th>
                    <th className="py-2.5 px-4 text-right">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {alunosFiltrados.map((a) => {
                    const horas = getHorasAluno(a.id);
                    const pctProg = Math.min(100, Math.round((a.encontrosRealizados / 6) * 100));
                    return (
                      <tr
                        key={a.id}
                        onClick={() => setAlunoDetalhe(a)}
                        className="hover:bg-subtle/50 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 max-w-[220px]">
                          <div className="font-semibold text-foreground truncate">{a.nome}</div>
                          <div className="text-[11px] text-foreground-muted truncate">{a.negocio}</div>
                        </td>
                        <td className="py-3 px-4 text-foreground-secondary max-w-[150px] truncate">
                          {a.ramo || '—'}
                        </td>
                        <td className="py-3 px-4 max-w-[180px]">
                          <span className="text-[11px] text-foreground-secondary truncate block">
                            {a.trilha ? a.trilha.split(':')[0] : 'Sem trilha'}
                          </span>
                          <Badge
                            variant={
                              a.statusPrograma === 'Desligado'
                                ? 'danger'
                                : a.statusPrograma === 'Concluído' || a.statusPrograma === 'MEI Formalizado'
                                ? 'success'
                                : 'neutral'
                            }
                            className="mt-0.5"
                          >
                            {a.statusPrograma}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge
                            variant={
                              a.statusMei === 'MEI Aberto e Ativo'
                                ? 'success'
                                : a.statusMei === 'Em Análise / Documentação'
                                ? 'warning'
                                : 'neutral'
                            }
                            dot
                          >
                            {a.statusMei}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 w-32">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-medium text-foreground">{a.encontrosRealizados}/6</span>
                            <span className="text-foreground-muted">{pctProg}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${pctProg}%` }} />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-foreground-secondary whitespace-nowrap">
                          {horas}h
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Badge variant={a.totalFaltas >= 2 ? 'danger' : a.totalFaltas === 1 ? 'warning' : 'success'}>
                            {a.totalFaltas}/2
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAlunoDetalhe(a);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Detalhar
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL DRILL-DOWN MICRO: FICHA ANALÍTICA DO MENTORADO */}
      <Dialog
        open={!!alunoDetalhe}
        onOpenChange={(open) => !open && setAlunoDetalhe(null)}
        title={alunoDetalhe ? `${alunoDetalhe.nome} — Detalhamento Analítico` : 'Detalhamento'}
        description={
          alunoDetalhe
            ? `${alunoDetalhe.negocio} · ${alunoDetalhe.ramo} · ${alunoDetalhe.trilha || 'Sem trilha'}`
            : ''
        }
        maxWidth="2xl"
        footer={
          <Button variant="outline" size="sm" onClick={() => setAlunoDetalhe(null)}>
            Fechar
          </Button>
        }
      >
        {alunoDetalhe && (
          <div className="space-y-4 text-xs">
            {/* Resumo numérico individual */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
              <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
                <div className="text-[10px] uppercase text-foreground-muted">Encontros</div>
                <div className="text-base font-semibold text-foreground mt-0.5">{alunoDetalhe.encontrosRealizados}/6</div>
              </div>
              <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
                <div className="text-[10px] uppercase text-foreground-muted">Horas Executadas</div>
                <div className="text-base font-semibold text-foreground mt-0.5">{getHorasAluno(alunoDetalhe.id)}h</div>
              </div>
              <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
                <div className="text-[10px] uppercase text-foreground-muted">Faltas / Reag.</div>
                <div className="text-base font-semibold text-foreground mt-0.5">
                  {alunoDetalhe.totalFaltas}/2 · {alunoDetalhe.totalReagendamentos}/3
                </div>
              </div>
              <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
                <div className="text-[10px] uppercase text-foreground-muted">Situação MEI</div>
                <div className="text-xs font-semibold text-foreground mt-1 truncate">{alunoDetalhe.statusMei}</div>
              </div>
            </div>

            {/* Dados cadastrais */}
            <div className="p-3 rounded-card border border-border-subtle bg-surface grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-foreground-muted">WhatsApp:</span>{' '}
                <strong className="font-mono text-foreground">{alunoDetalhe.whatsapp || '—'}</strong>
              </div>
              <div>
                <span className="text-foreground-muted">E-mail:</span>{' '}
                <strong className="text-foreground">{alunoDetalhe.email || '—'}</strong>
              </div>
              <div>
                <span className="text-foreground-muted">Cadastro:</span>{' '}
                <strong className="font-mono text-foreground">{formatarDataBR(alunoDetalhe.dataCadastro)}</strong>
              </div>
              <div>
                <span className="text-foreground-muted">Turma SIG:</span>{' '}
                <strong className="font-mono text-foreground">{alunoDetalhe.codigoTurmaSIG || '—'}</strong>
              </div>
              {alunoDetalhe.dataConclusao && (
                <div>
                  <span className="text-foreground-muted">Conclusão:</span>{' '}
                  <strong className="font-mono text-foreground">{formatarDataBR(alunoDetalhe.dataConclusao)}</strong>
                </div>
              )}
              {alunoDetalhe.dataFollowUp30d && (
                <div>
                  <span className="text-foreground-muted">Follow-up 30d / 60d:</span>{' '}
                  <strong className="font-mono text-foreground">
                    {formatarDataBR(alunoDetalhe.dataFollowUp30d)} · {formatarDataBR(alunoDetalhe.dataFollowUp60d)}
                  </strong>
                </div>
              )}
            </div>

            {/* Sessões agendadas/realizadas */}
            <div>
              <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <Calendar className="w-3.5 h-3.5 text-accent-soft-text" strokeWidth={1.75} />
                Histórico de Sessões ({agendamentosDetalhe.length})
              </h4>
              {agendamentosDetalhe.length === 0 ? (
                <div className="p-3 rounded-control border border-border-subtle bg-subtle/30 text-foreground-muted">
                  Nenhuma sessão registrada para este mentorado.
                </div>
              ) : (
                <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
                  {agendamentosDetalhe.map((ag) => {
                    const cons = consultores.find((c) => c.id === normalizeConsultorId(ag.consultorId));
                    return (
                      <div key={ag.id} className="px-3 py-2 flex items-center justify-between gap-2 bg-surface">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground">
                            {formatarTipoSessao(ag.tipo)} · {cons?.nome || 'Consultora'}
                          </div>
                          <div className="text-[11px] text-foreground-muted font-mono">
                            {formatarDataBR(ag.data)} · {ag.horarioInicio}–{ag.horarioFim} · {ag.sala}
                          </div>
                        </div>
                        <Badge
                          variant={
                            ag.status === 'realizado' || ag.status === 'confirmado'
                              ? 'success'
                              : ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h'
                              ? 'danger'
                              : 'warning'
                          }
                          dot
                        >
                          {formatarStatusAgendamento(ag.status)}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Registros do Diário de Bordo */}
            <div>
              <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <BookOpen className="w-3.5 h-3.5 text-accent-soft-text" strokeWidth={1.75} />
                Prontuário &amp; Diário de Bordo ({diariosDetalhe.length})
              </h4>
              {diariosDetalhe.length === 0 ? (
                <div className="p-3 rounded-control border border-border-subtle bg-subtle/30 text-foreground-muted">
                  Nenhum registro no diário de bordo ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {diariosDetalhe.map((d) => (
                    <div key={d.id} className="p-3 rounded-control border border-border-subtle bg-subtle/30 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">
                          <Award className="w-3 h-3 mr-1" />
                          {d.numeroEncontro === 0 ? 'Triagem' : `Encontro ${d.numeroEncontro}`}
                        </Badge>
                        <span className="font-mono text-[11px] text-foreground-muted">{formatarDataBR(d.data)}</span>
                      </div>
                      <p className="text-foreground leading-relaxed">{d.diagnosticoResumo}</p>
                      {d.tarefaProximoEncontro && (
                        <p className="text-[11px] text-foreground-secondary">
                          <strong>Tarefa:</strong> {d.tarefaProximoEncontro} ({d.tarefaStatusAnterior})
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
