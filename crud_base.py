"""
Fabrica de CRUD generica (FastAPI + psycopg).

Cada recurso informa: tabela, chave primaria, modelo Pydantic, o SELECT
base (com JOINs, usando o alias "t" para a tabela principal) e os filtros
aceitos na listagem (?campo=valor).

Rotas geradas:
    GET    ""                 lista (com filtros, limit e offset)
    GET    "/{id}"            busca um
    POST   ""                 cria
    PUT    "/{id}"            atualiza parcialmente (so os campos enviados)
    PATCH  "/{id}"            idem
    DELETE "/{id}"            exclui

IMPORTANTE: nao use "from __future__ import annotations" neste arquivo.
"""

from contextlib import contextmanager
from decimal import Decimal
from typing import Any, Dict, Optional, Type

from fastapi import APIRouter, Body, HTTPException, Request
from pydantic import BaseModel, ValidationError

from db import get_connection


# Mensagens amigaveis para constraints nomeadas no schema_operacoes.sql
MENSAGENS = {
    "ck_estoque_lote_nao_negativo": "Estoque insuficiente: a operação deixaria o saldo do lote negativo.",
    "ck_mov_quantidade": "Quantidade inválida para o tipo de movimentação.",
    "ex_agend_sem_conflito": "Conflito de agenda: a máquina já está reservada nesse período.",
    "ck_agend_datas": "A data final deve ser posterior à data inicial.",
    "ck_uso_datas": "A data final não pode ser anterior à data inicial.",
    "ck_uso_horimetro": "O horímetro final não pode ser menor que o inicial.",
    "ck_irrig_datas": "A data final não pode ser anterior à data inicial.",
    "ck_receb_pesos": "Tara e descontos não podem superar o peso bruto.",
    "ck_safra_datas": "A colheita prevista não pode ser anterior ao plantio.",
    "ck_lote_validade": "A validade não pode ser anterior à fabricação.",
    "ck_manut_datas": "A próxima manutenção não pode ser anterior a esta.",
    "uq_lote_insumo_codigo": "Já existe um lote com esse código para este insumo.",
}


# ------------------------------------------------------------
# Utilitarios
# ------------------------------------------------------------

def _campos(modelo: Type[BaseModel]):
    """Nomes dos campos do modelo (pydantic v1 e v2)."""
    campos = getattr(modelo, "model_fields", None) or modelo.__fields__
    return list(campos.keys())


def _dump(obj: BaseModel, **kwargs) -> Dict[str, Any]:
    if hasattr(obj, "model_dump"):
        return obj.model_dump(**kwargs)
    return obj.dict(**kwargs)


def _linha(cur, registro) -> Dict[str, Any]:
    nomes = [getattr(c, "name", None) or c[0] for c in cur.description]
    return {
        nome: (float(valor) if isinstance(valor, Decimal) else valor)
        for nome, valor in zip(nomes, registro)
    }


def _erros_validacao(e: ValidationError):
    return [
        {"campo": ".".join(str(x) for x in err["loc"]), "erro": err["msg"]}
        for err in e.errors()
    ]


def _erro_http(e: Exception, acao: str) -> HTTPException:
    """Traduz erros do PostgreSQL em respostas HTTP claras."""
    codigo = getattr(e, "pgcode", None) or getattr(e, "sqlstate", None)
    constraint = getattr(getattr(e, "diag", None), "constraint_name", None)
    mensagem = MENSAGENS.get(constraint)

    if codigo == "23503":  # foreign key
        if acao == "excluir":
            return HTTPException(409, mensagem or "Não é possível excluir: existem registros vinculados.")
        return HTTPException(400, mensagem or "Registro relacionado não encontrado (verifique os IDs informados).")
    if codigo == "23505":  # unique
        return HTTPException(409, mensagem or "Já existe um registro com esses dados.")
    if codigo == "23P01":  # exclusion
        return HTTPException(409, mensagem or "Conflito com um registro existente.")
    if codigo == "23514":  # check
        return HTTPException(400, mensagem or f"Dados violam a regra '{constraint}'.")
    if codigo == "23502":  # not null
        return HTTPException(400, "Campo obrigatório não informado.")
    if codigo and codigo.startswith("22"):  # data exception (formato/intervalo)
        return HTTPException(400, f"Valor inválido: {e}")
    return HTTPException(500, f"Erro ao {acao}: {e}")


@contextmanager
def _sessao(acao: str):
    """Abre conexão/cursor, faz commit no sucesso e rollback em qualquer erro."""
    conn = get_connection()
    cur = conn.cursor()
    try:
        yield cur
        conn.commit()
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _erro_http(e, acao)
    finally:
        cur.close()
        conn.close()


# ------------------------------------------------------------
# Fabrica
# ------------------------------------------------------------

def build_crud_router(
    *,
    tabela: str,
    pk: str,
    modelo: Type[BaseModel],
    select_sql: str,
    ordem: str,
    filtros: Optional[Dict[str, str]] = None,
    rotulo: str = "Registro",
    permitir_atualizar: bool = True,
) -> APIRouter:
    """
    select_sql : SELECT com alias "t" na tabela principal, sem WHERE/ORDER BY.
    ordem      : expressão do ORDER BY (ex.: "t.id_safra DESC").
    filtros    : {parametro_query: "t.coluna"} aceitos na listagem.
    """
    router = APIRouter()
    campos = _campos(modelo)
    filtros = filtros or {}

    def _carregar(cur, registro_id: int):
        cur.execute(f"{select_sql}\nWHERE t.{pk} = %s", (registro_id,))
        r = cur.fetchone()
        return _linha(cur, r) if r else None

    # ---------------- LISTAR ----------------
    @router.get("")
    def listar(request: Request, limit: int = 500, offset: int = 0):
        limit = max(1, min(limit, 2000))
        offset = max(0, offset)

        where, params = [], []
        for parametro, coluna in filtros.items():
            valor = request.query_params.get(parametro)
            if valor not in (None, ""):
                where.append(f"{coluna} = %s")
                params.append(valor)
        clausula = ("WHERE " + " AND ".join(where)) if where else ""

        with _sessao("listar") as cur:
            cur.execute(
                f"{select_sql}\n{clausula}\nORDER BY {ordem}\nLIMIT %s OFFSET %s",
                params + [limit, offset],
            )
            return [_linha(cur, r) for r in cur.fetchall()]

    # ---------------- BUSCAR ----------------
    @router.get("/{registro_id}")
    def buscar(registro_id: int):
        with _sessao("buscar") as cur:
            registro = _carregar(cur, registro_id)
            if not registro:
                raise HTTPException(404, f"{rotulo} não encontrado.")
            return registro

    # ---------------- CRIAR ----------------
    @router.post("", status_code=201)
    def criar(dados: modelo):
        valores = _dump(dados, exclude_unset=True)
        if not valores:
            raise HTTPException(400, "Nenhum dado informado.")

        colunas = ", ".join(valores.keys())
        placeholders = ", ".join(["%s"] * len(valores))

        with _sessao("cadastrar") as cur:
            cur.execute(
                f"INSERT INTO {tabela} ({colunas}) VALUES ({placeholders}) RETURNING {pk}",
                list(valores.values()),
            )
            novo_id = cur.fetchone()[0]
            return _carregar(cur, novo_id)

    # ---------------- ATUALIZAR ----------------
    if permitir_atualizar:

        @router.put("/{registro_id}")
        @router.patch("/{registro_id}")
        def atualizar(registro_id: int, corpo: Dict[str, Any] = Body(...)):
            # Ignora chaves que não são colunas editáveis (id, campos de JOIN etc.)
            alteracoes = {k: v for k, v in corpo.items() if k in campos}
            if not alteracoes:
                raise HTTPException(400, "Nenhum campo válido para atualizar.")

            with _sessao("atualizar") as cur:
                atual = _carregar(cur, registro_id)
                if not atual:
                    raise HTTPException(404, f"{rotulo} não encontrado.")

                # Valida o registro completo (atual + alterações) com o modelo
                mesclado = {c: atual[c] for c in campos if c in atual}
                mesclado.update(alteracoes)
                try:
                    validado = modelo(**mesclado)
                except ValidationError as e:
                    raise HTTPException(422, _erros_validacao(e))

                final = _dump(validado)
                sets = ", ".join(f"{c} = %s" for c in alteracoes)
                valores = [final[c] for c in alteracoes]

                cur.execute(
                    f"UPDATE {tabela} SET {sets} WHERE {pk} = %s",
                    valores + [registro_id],
                )
                return _carregar(cur, registro_id)

    # ---------------- EXCLUIR ----------------
    @router.delete("/{registro_id}")
    def excluir(registro_id: int):
        with _sessao("excluir") as cur:
            cur.execute(
                f"DELETE FROM {tabela} WHERE {pk} = %s RETURNING {pk}",
                (registro_id,),
            )
            if not cur.fetchone():
                raise HTTPException(404, f"{rotulo} não encontrado.")
            return {"msg": f"{rotulo} excluído com sucesso.", pk: registro_id}

    return router
