"""
CRUDs de RF06 a RF10: safras, manejos, insumos, lotes, movimentações,
máquinas, uso, agendamentos, manutenções, irrigações e recebimentos.

No main.py:

    from crud_operacoes import ROUTERS as operacoes_routers

    for prefixo, router, tag in operacoes_routers:
        app.include_router(router, prefix=prefixo, tags=[tag])
"""

from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

from crud_base import build_crud_router


# ============================================================
# RF06 - SAFRAS E MANEJOS
# ============================================================

class SafraIn(BaseModel):
    id_produtor: int
    id_cooperativa: Optional[int] = None
    cultura: str = Field(min_length=1, max_length=120)
    variedade: Optional[str] = Field(None, max_length=120)
    area_ha: float = Field(gt=0)
    data_plantio: Optional[date] = None
    data_prevista_colheita: Optional[date] = None
    data_colheita: Optional[date] = None
    producao_estimada: Optional[float] = Field(None, ge=0)
    producao_real: Optional[float] = Field(None, ge=0)
    unidade: Literal["kg", "tonelada", "saca", "litros", "unidade"] = "kg"
    status: Literal[
        "planejada", "plantada", "em_manejo", "colhida", "encerrada", "cancelada"
    ] = "planejada"
    observacoes: Optional[str] = None


class ManejoIn(BaseModel):
    id_safra: int
    tipo: Literal[
        "plantio", "adubacao", "aplicacao_defensivo", "capina", "poda", "colheita", "outro"
    ]
    data_manejo: date
    descricao: Optional[str] = None
    id_insumo: Optional[int] = None
    quantidade_insumo: Optional[float] = Field(None, ge=0)
    custo: Optional[float] = Field(None, ge=0)
    responsavel: Optional[str] = Field(None, max_length=120)


# ============================================================
# RF07 - INSUMOS
# ============================================================

class InsumoIn(BaseModel):
    id_cooperativa: Optional[int] = None
    nome: str = Field(min_length=1, max_length=150)
    categoria: Literal[
        "semente", "adubo", "defensivo", "racao", "medicamento", "combustivel", "outro"
    ]
    unidade: Literal["kg", "litros", "unidade", "saco"] = "kg"
    fabricante: Optional[str] = Field(None, max_length=150)
    estoque_minimo: float = Field(0, ge=0)
    ativo: bool = True


class LoteInsumoIn(BaseModel):
    id_insumo: int
    codigo_lote: str = Field(min_length=1, max_length=60)
    fornecedor: Optional[str] = Field(None, max_length=150)
    data_fabricacao: Optional[date] = None
    data_validade: Optional[date] = None
    data_entrada: Optional[date] = None
    quantidade_inicial: float = Field(gt=0)
    custo_unitario: Optional[float] = Field(None, ge=0)


class MovimentacaoInsumoIn(BaseModel):
    id_lote: int
    id_safra: Optional[int] = None
    tipo: Literal["entrada", "saida", "perda", "ajuste"]
    quantidade: float            # "ajuste" aceita valor negativo
    data_movimentacao: Optional[datetime] = None
    valor_unitario: Optional[float] = Field(None, ge=0)
    responsavel: Optional[str] = Field(None, max_length=120)
    motivo: Optional[str] = None


# ============================================================
# RF08 - MAQUINAS
# ============================================================

class MaquinaIn(BaseModel):
    id_cooperativa: Optional[int] = None
    nome: str = Field(min_length=1, max_length=150)
    tipo: Literal[
        "trator", "colheitadeira", "pulverizador", "plantadeira",
        "implemento", "caminhao", "outro",
    ]
    marca: Optional[str] = Field(None, max_length=100)
    modelo: Optional[str] = Field(None, max_length=100)
    ano_fabricacao: Optional[int] = Field(None, ge=1950, le=2100)
    identificacao: Optional[str] = Field(None, max_length=60)
    horimetro_atual: float = Field(0, ge=0)
    status: Literal["disponivel", "em_uso", "manutencao", "inativa"] = "disponivel"
    observacoes: Optional[str] = None


class UsoMaquinaIn(BaseModel):
    id_maquina: int
    id_safra: Optional[int] = None
    operador: Optional[str] = Field(None, max_length=120)
    atividade: Optional[str] = Field(None, max_length=150)
    data_inicio: datetime
    data_fim: Optional[datetime] = None
    horimetro_inicial: Optional[float] = Field(None, ge=0)
    horimetro_final: Optional[float] = Field(None, ge=0)
    combustivel_litros: Optional[float] = Field(None, ge=0)
    observacoes: Optional[str] = None


class AgendamentoMaquinaIn(BaseModel):
    id_maquina: int
    id_safra: Optional[int] = None
    solicitante: str = Field(min_length=1, max_length=120)
    data_inicio: datetime
    data_fim: datetime
    finalidade: Optional[str] = Field(None, max_length=200)
    status: Literal["agendado", "em_andamento", "concluido", "cancelado"] = "agendado"
    observacoes: Optional[str] = None


class ManutencaoMaquinaIn(BaseModel):
    id_maquina: int
    tipo: Literal["preventiva", "corretiva", "revisao"]
    descricao: str = Field(min_length=1)
    data_manutencao: date
    data_prevista_proxima: Optional[date] = None
    horimetro: Optional[float] = Field(None, ge=0)
    custo: Optional[float] = Field(None, ge=0)
    oficina: Optional[str] = Field(None, max_length=150)
    status: Literal["agendada", "em_andamento", "concluida", "cancelada"] = "agendada"


# ============================================================
# RF09 - IRRIGACAO
# ============================================================

class IrrigacaoIn(BaseModel):
    id_safra: int
    id_maquina: Optional[int] = None
    data_inicio: datetime
    data_fim: Optional[datetime] = None
    metodo: Literal["Gotejamento", "Microaspersão", "Aspersão", "Pivô central", "Sulcos", "Manual / mangueira"]
    fonte_agua: Optional[Literal["Poço", "Cisterna", "Açude", "Rio / riacho", "Barragem", "Reúso", "Rede pública"]] = None
    volume_litros: Optional[float] = Field(None, ge=0)
    area_irrigada_ha: Optional[float] = Field(None, gt=0)
    responsavel: Optional[str] = Field(None, max_length=120)
    observacoes: Optional[str] = None


# ============================================================
# RF10 - RECEBIMENTOS
# ============================================================

class RecebimentoIn(BaseModel):
    numero_nota: Optional[str] = Field(None, max_length=30)   # gerado se omitido
    id_cooperativa: int
    id_produtor: int
    id_safra: Optional[int] = None
    produto: str = Field(min_length=1, max_length=150)
    data_recebimento: Optional[datetime] = None
    placa_veiculo: Optional[str] = Field(None, max_length=12)
    peso_bruto: float = Field(gt=0)
    tara: float = Field(0, ge=0)
    desconto_kg: float = Field(0, ge=0)
    umidade_percentual: Optional[float] = Field(None, ge=0, le=100)
    impureza_percentual: Optional[float] = Field(None, ge=0, le=100)
    classificacao: Optional[Literal["A", "B", "C", "fora_padrao"]] = None
    preco_unitario: Optional[float] = Field(None, ge=0)       # por kg
    status: Literal["pendente", "conferido", "cancelado"] = "pendente"
    observacoes: Optional[str] = None


# ============================================================
# ROUTERS
# ============================================================

safras_router = build_crud_router(
    tabela="safra", pk="id_safra", modelo=SafraIn, rotulo="Safra",
    select_sql="""
        SELECT t.*, p.nome AS produtor, c.nome AS cooperativa
        FROM safra t
        JOIN produtor p ON p.id_produtor = t.id_produtor
        LEFT JOIN cooperativa c ON c.id_cooperativa = t.id_cooperativa
    """,
    ordem="t.data_plantio DESC NULLS LAST, t.id_safra DESC",
    filtros={
        "id_produtor": "t.id_produtor",
        "id_cooperativa": "t.id_cooperativa",
        "status": "t.status",
        "cultura": "t.cultura",
    },
)

manejos_router = build_crud_router(
    tabela="manejo", pk="id_manejo", modelo=ManejoIn, rotulo="Manejo",
    select_sql="""
        SELECT t.*, s.cultura AS safra_cultura, i.nome AS insumo
        FROM manejo t
        JOIN safra s ON s.id_safra = t.id_safra
        LEFT JOIN insumo i ON i.id_insumo = t.id_insumo
    """,
    ordem="t.data_manejo DESC, t.id_manejo DESC",
    filtros={"id_safra": "t.id_safra", "tipo": "t.tipo", "id_insumo": "t.id_insumo"},
)

insumos_router = build_crud_router(
    tabela="insumo", pk="id_insumo", modelo=InsumoIn, rotulo="Insumo",
    select_sql="""
        SELECT t.*,
               COALESCE((SELECT SUM(l.quantidade_atual)
                           FROM lote_insumo l
                          WHERE l.id_insumo = t.id_insumo), 0) AS estoque_atual,
               COALESCE((SELECT SUM(l.quantidade_atual)
                           FROM lote_insumo l
                          WHERE l.id_insumo = t.id_insumo), 0) < t.estoque_minimo AS abaixo_minimo,
               c.nome AS cooperativa
        FROM insumo t
        LEFT JOIN cooperativa c ON c.id_cooperativa = t.id_cooperativa
    """,
    ordem="t.nome",
    filtros={
        "categoria": "t.categoria",
        "id_cooperativa": "t.id_cooperativa",
        "ativo": "t.ativo",
    },
)

lotes_router = build_crud_router(
    tabela="lote_insumo", pk="id_lote", modelo=LoteInsumoIn, rotulo="Lote",
    select_sql="""
        SELECT t.*, i.nome AS insumo, i.unidade AS unidade_insumo,
               (t.data_validade IS NOT NULL AND t.data_validade < CURRENT_DATE) AS vencido
        FROM lote_insumo t
        JOIN insumo i ON i.id_insumo = t.id_insumo
    """,
    ordem="t.data_validade NULLS LAST, t.id_lote",
    filtros={"id_insumo": "t.id_insumo"},
)

# Movimentação é um histórico: não pode ser editada, só criada ou excluída
# (a exclusão desfaz o efeito no estoque via trigger).
movimentacoes_router = build_crud_router(
    tabela="movimentacao_insumo", pk="id_movimentacao", modelo=MovimentacaoInsumoIn,
    rotulo="Movimentação", permitir_atualizar=False,
    select_sql="""
        SELECT t.*, l.codigo_lote, i.id_insumo, i.nome AS insumo,
               i.unidade AS unidade_insumo, s.cultura AS safra_cultura
        FROM movimentacao_insumo t
        JOIN lote_insumo l ON l.id_lote = t.id_lote
        JOIN insumo i ON i.id_insumo = l.id_insumo
        LEFT JOIN safra s ON s.id_safra = t.id_safra
    """,
    ordem="t.data_movimentacao DESC, t.id_movimentacao DESC",
    filtros={
        "id_lote": "t.id_lote",
        "id_insumo": "i.id_insumo",
        "id_safra": "t.id_safra",
        "tipo": "t.tipo",
    },
)

maquinas_router = build_crud_router(
    tabela="maquina", pk="id_maquina", modelo=MaquinaIn, rotulo="Máquina",
    select_sql="""
        SELECT t.*, c.nome AS cooperativa,
               (SELECT MIN(m.data_prevista_proxima)
                  FROM manutencao_maquina m
                 WHERE m.id_maquina = t.id_maquina
                   AND m.data_prevista_proxima >= CURRENT_DATE) AS proxima_manutencao
        FROM maquina t
        LEFT JOIN cooperativa c ON c.id_cooperativa = t.id_cooperativa
    """,
    ordem="t.nome",
    filtros={"status": "t.status", "tipo": "t.tipo", "id_cooperativa": "t.id_cooperativa"},
)

uso_maquinas_router = build_crud_router(
    tabela="uso_maquina", pk="id_uso", modelo=UsoMaquinaIn, rotulo="Uso de máquina",
    select_sql="""
        SELECT t.*, m.nome AS maquina, s.cultura AS safra_cultura
        FROM uso_maquina t
        JOIN maquina m ON m.id_maquina = t.id_maquina
        LEFT JOIN safra s ON s.id_safra = t.id_safra
    """,
    ordem="t.data_inicio DESC, t.id_uso DESC",
    filtros={"id_maquina": "t.id_maquina", "id_safra": "t.id_safra"},
)

agendamentos_router = build_crud_router(
    tabela="agendamento_maquina", pk="id_agendamento", modelo=AgendamentoMaquinaIn,
    rotulo="Agendamento",
    select_sql="""
        SELECT t.*, m.nome AS maquina, s.cultura AS safra_cultura
        FROM agendamento_maquina t
        JOIN maquina m ON m.id_maquina = t.id_maquina
        LEFT JOIN safra s ON s.id_safra = t.id_safra
    """,
    ordem="t.data_inicio DESC, t.id_agendamento DESC",
    filtros={"id_maquina": "t.id_maquina", "status": "t.status", "id_safra": "t.id_safra"},
)

manutencoes_router = build_crud_router(
    tabela="manutencao_maquina", pk="id_manutencao", modelo=ManutencaoMaquinaIn,
    rotulo="Manutenção",
    select_sql="""
        SELECT t.*, m.nome AS maquina
        FROM manutencao_maquina t
        JOIN maquina m ON m.id_maquina = t.id_maquina
    """,
    ordem="t.data_manutencao DESC, t.id_manutencao DESC",
    filtros={"id_maquina": "t.id_maquina", "status": "t.status", "tipo": "t.tipo"},
)

irrigacoes_router = build_crud_router(
    tabela="irrigacao", pk="id_irrigacao", modelo=IrrigacaoIn, rotulo="Irrigação",
    select_sql="""
        SELECT t.*, s.cultura AS safra_cultura, m.nome AS maquina
        FROM irrigacao t
        JOIN safra s ON s.id_safra = t.id_safra
        LEFT JOIN maquina m ON m.id_maquina = t.id_maquina
    """,
    ordem="t.data_inicio DESC, t.id_irrigacao DESC",
    filtros={"id_safra": "t.id_safra", "id_maquina": "t.id_maquina", "metodo": "t.metodo"},
)

recebimentos_router = build_crud_router(
    tabela="recebimento", pk="id_recebimento", modelo=RecebimentoIn, rotulo="Recebimento",
    select_sql="""
        SELECT t.*, c.nome AS cooperativa, p.nome AS produtor, s.cultura AS safra_cultura
        FROM recebimento t
        JOIN cooperativa c ON c.id_cooperativa = t.id_cooperativa
        JOIN produtor p ON p.id_produtor = t.id_produtor
        LEFT JOIN safra s ON s.id_safra = t.id_safra
    """,
    ordem="t.data_recebimento DESC, t.id_recebimento DESC",
    filtros={
        "id_cooperativa": "t.id_cooperativa",
        "id_produtor": "t.id_produtor",
        "id_safra": "t.id_safra",
        "status": "t.status",
        "classificacao": "t.classificacao",
    },
)


# (prefixo, router, tag) — os prefixos batem com o services/api.js
ROUTERS = [
    ("/safras", safras_router, "Safras"),
    ("/manejos", manejos_router, "Manejos"),
    ("/insumos", insumos_router, "Insumos"),
    ("/lotes-insumo", lotes_router, "Lotes de Insumo"),
    ("/movimentacoes-insumo", movimentacoes_router, "Movimentações de Insumo"),
    ("/maquinas", maquinas_router, "Máquinas"),
    ("/uso-maquinas", uso_maquinas_router, "Uso de Máquinas"),
    ("/agendamentos-maquinas", agendamentos_router, "Agendamentos de Máquinas"),
    ("/manutencoes-maquinas", manutencoes_router, "Manutenções de Máquinas"),
    ("/irrigacoes", irrigacoes_router, "Irrigações"),
    ("/recebimentos", recebimentos_router, "Recebimentos"),
]
