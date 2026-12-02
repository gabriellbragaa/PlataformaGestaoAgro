import os
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

import httpx
from fastapi import APIRouter, HTTPException

from db import get_connection

router = APIRouter()


# ============================================================
# AUXILIARES: cada consulta falha sem derrubar as outras
# ============================================================

def _rodar(conn, sqls, params=None):
    """Tenta cada SQL da lista e devolve as linhas da primeira que funcionar."""
    if isinstance(sqls, str):
        sqls = [sqls]
    for sql in sqls:
        try:
            with conn.cursor() as cur:
                if params is not None:
                    cur.execute(sql, params)
                else:
                    cur.execute(sql)
                return cur.fetchall()
        except Exception:
            conn.rollback()
    return None


def _numero(conn, sqls, params=None):
    rows = _rodar(conn, sqls, params)
    if not rows:
        return None
    valor = rows[0][0]
    return float(valor) if hasattr(valor, "as_tuple") else valor


def _linhas(conn, sqls, campos, params=None):
    rows = _rodar(conn, sqls, params)
    if rows is None:
        return None
    return [
        {c: (float(v) if hasattr(v, "as_tuple") else v) for c, v in zip(campos, r)}
        for r in rows
    ]


# ============================================================
# MAPA
# ============================================================

@router.get("/cooperativas-mapa")
async def cooperativas_mapa():
    conn = get_connection()
    try:
        rows = _rodar(
            conn,
            """
            SELECT id_cooperativa, nome, endereco, bairro, cidade, estado
            FROM cooperativa
            WHERE cidade IS NOT NULL
            ORDER BY nome
            """,
        )
        if rows is None:
            raise HTTPException(status_code=500, detail="Erro ao listar cooperativas.")
        return [
            {
                "id": r[0],
                "nome": r[1],
                "endereco": r[2],
                "bairro": r[3],
                "cidade": r[4],
                "estado": r[5],
            }
            for r in rows
        ]
    finally:
        conn.close()


# ============================================================
# RESUMO COM DADOS REAIS
# ============================================================

@router.get("/resumo")
async def resumo():
    conn = get_connection()
    try:
        totais = {
            "cooperativas": _numero(conn, "SELECT COUNT(*) FROM cooperativa"),
            "associados": _numero(
                conn, "SELECT COALESCE(SUM(quantidade_associados),0) FROM cooperativa"
            ),
            "produtores": _numero(conn, "SELECT COUNT(*) FROM produtor"),
            "agricultores": _numero(
                conn, "SELECT COUNT(*) FROM produtor WHERE tipo = 'Agricultor'"
            ),
            "pecuaristas": _numero(
                conn, "SELECT COUNT(*) FROM produtor WHERE tipo = 'Pecuarista'"
            ),
            "empresas": _numero(conn, "SELECT COUNT(*) FROM empresa"),
            "parcerias": _numero(conn, "SELECT COUNT(*) FROM parceria"),
            "recursos": _numero(conn, "SELECT COUNT(*) FROM recurso"),
            "produtos": _numero(conn, "SELECT COUNT(*) FROM produto_cooperativa"),
            "clientes": _numero(conn, "SELECT COUNT(*) FROM cliente"),
            "funcionarios": _numero(
                conn,
                ["SELECT COUNT(*) FROM funcionario", "SELECT COUNT(*) FROM funcionarios"],
            ),
        }

        pessoas = _linhas(
            conn,
            [
                """
                SELECT c.id_cooperativa, c.nome, c.cidade,
                       COALESCE(c.quantidade_associados, 0),
                       (SELECT COUNT(DISTINCT pc.id_produtor)
                          FROM produto_cooperativa pc
                         WHERE pc.id_cooperativa = c.id_cooperativa),
                       (SELECT COUNT(*) FROM recurso r
                         WHERE r.id_cooperativa = c.id_cooperativa)
                FROM cooperativa c
                ORDER BY 4 DESC, c.nome
                """,
                """
                SELECT c.id_cooperativa, c.nome, c.cidade,
                       COALESCE(c.quantidade_associados, 0),
                       (SELECT COUNT(DISTINCT pc.id_produtor)
                          FROM produto_cooperativa pc
                         WHERE pc.id_cooperativa = c.id_cooperativa),
                       0
                FROM cooperativa c
                ORDER BY 4 DESC, c.nome
                """,
            ],
            ["id", "nome", "cidade", "associados", "produtores", "recursos"],
        )

        recursos_status = _linhas(
            conn,
            """
            SELECT COALESCE(status, 'Sem status'), COUNT(*), COALESCE(SUM(valor), 0)
            FROM recurso GROUP BY 1 ORDER BY 2 DESC
            """,
            ["status", "quantidade", "valor"],
        )
        recursos_tipo = _linhas(
            conn,
            """
            SELECT COALESCE(tipo_recurso, 'Outro'), COUNT(*)
            FROM recurso GROUP BY 1 ORDER BY 2 DESC
            """,
            ["tipo", "quantidade"],
        )

        produtos = _linhas(
            conn,
            [
                """
                SELECT pc.nome, pc.unidade, COALESCE(SUM(pc.quantidade_vendida), 0),
                       ROUND(AVG(pc.qualidade)::numeric, 1), COUNT(*)
                FROM produto_cooperativa pc
                GROUP BY pc.nome, pc.unidade ORDER BY 3 DESC LIMIT 10
                """,
                """
                SELECT pc.nome_produto, pc.unidade, COALESCE(SUM(pc.quantidade_vendida), 0),
                       ROUND(AVG(pc.qualidade)::numeric, 1), COUNT(*)
                FROM produto_cooperativa pc
                GROUP BY pc.nome_produto, pc.unidade ORDER BY 3 DESC LIMIT 10
                """,
            ],
            ["nome", "unidade", "quantidade_vendida", "qualidade_media", "registros"],
        )

        empresas = _linhas(
            conn,
            """
            SELECT e.id_empresa, e.nome_fantasia, e.tempo_atuacao,
                   COUNT(p.id_cooperativa)
            FROM empresa e
            LEFT JOIN parceria p ON p.id_empresa = e.id_empresa
            GROUP BY e.id_empresa, e.nome_fantasia, e.tempo_atuacao
            ORDER BY 4 DESC, e.nome_fantasia LIMIT 10
            """,
            ["id", "nome", "tempo_atuacao", "parcerias"],
        )
        empresas_resumo = {
            "com_parceria": _numero(
                conn, "SELECT COUNT(DISTINCT id_empresa) FROM parceria"
            ),
            "tempo_medio": _numero(
                conn, "SELECT ROUND(AVG(tempo_atuacao)::numeric, 1) FROM empresa"
            ),
        }

        secoes = {
            "pessoas_por_cooperativa": pessoas,
            "recursos_status": recursos_status,
            "recursos_tipo": recursos_tipo,
            "produtos": produtos,
            "empresas": empresas,
        }
        avisos = [k for k, v in secoes.items() if v is None]
        avisos += [f"total:{k}" for k, v in totais.items() if v is None]

        return {
            "gerado_em": datetime.now(timezone.utc).isoformat(),
            "totais": totais,
            "pessoas_por_cooperativa": pessoas or [],
            "recursos_status": recursos_status or [],
            "recursos_tipo": recursos_tipo or [],
            "produtos": produtos or [],
            "empresas": empresas or [],
            "empresas_resumo": empresas_resumo,
            "avisos": avisos,
        }
    finally:
        conn.close()


# ============================================================
# NOTÍCIAS REAIS (Google News RSS, com cache de 15 minutos)
# ============================================================

TEMAS = {
    "agro": "agricultura familiar Nordeste",
    "cooperativismo": "cooperativismo agrícola",
    "mercado": "preços agricultura Brasil safra",
    "clima": "seca chuvas Ceará agricultura",
}
TTL = 900
_cache = {}


def _data(texto):
    try:
        return parsedate_to_datetime(texto)
    except Exception:
        return datetime.fromtimestamp(0, tz=timezone.utc)


@router.get("/noticias")
async def noticias(tema: str = "agro", limite: int = 8):
    if tema not in TEMAS:
        raise HTTPException(status_code=400, detail="Tema inválido.")
    limite = max(1, min(limite, 15))

    agora = time.time()
    guardado = _cache.get(tema)
    if guardado and agora - guardado["t"] < TTL:
        return guardado["itens"][:limite]

    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as http:
            resp = await http.get(
                "https://news.google.com/rss/search",
                params={
                    "q": f"{TEMAS[tema]} when:30d",
                    "hl": "pt-BR",
                    "gl": "BR",
                    "ceid": "BR:pt-419",
                },
                headers={"User-Agent": "Mozilla/5.0"},
            )
            resp.raise_for_status()

        itens = []
        for item in ET.fromstring(resp.content).iter("item"):
            titulo = (item.findtext("title") or "").strip()
            fonte_el = item.find("source")
            fonte = (fonte_el.text if fonte_el is not None else "") or ""
            if fonte and titulo.endswith(f" - {fonte}"):
                titulo = titulo[: -len(fonte) - 3]
            publicado = _data(item.findtext("pubDate") or "")
            itens.append(
                {
                    "titulo": titulo,
                    "link": (item.findtext("link") or "").strip(),
                    "fonte": fonte,
                    "publicado_em": publicado.isoformat(),
                    "_ts": publicado.timestamp(),
                }
            )

        itens.sort(key=lambda i: i["_ts"], reverse=True)
        for i in itens:
            i.pop("_ts")

        _cache[tema] = {"t": agora, "itens": itens}
        return itens[:limite]

    except Exception:
        if guardado:
            return guardado["itens"][:limite]
        raise HTTPException(status_code=502, detail="Não foi possível obter as notícias.")


@router.get("/noticias/clima")
async def obter_clima(cidade: str = "Quixada,CE,Brazil"):
    try:
        local = cidade.replace(" ", "%20")

        url = (
            "https://weather.visualcrossing.com/"
            f"VisualCrossingWebServices/rest/services/timeline/{local}"
        )

        parametros = {
            "unitGroup": "metric",
            "include": "current,days",
            "lang": "pt",
            "contentType": "json",
        }

        chave = os.getenv("VISUAL_CROSSING_API_KEY")
        if chave:
            parametros["key"] = chave

        async with httpx.AsyncClient(timeout=20) as client:
            resposta = await client.get(url, params=parametros)
            resposta.raise_for_status()
            dados = resposta.json()

        atual = dados.get("currentConditions", {})

        return {
            "cidade": dados.get("resolvedAddress", cidade),
            "temperatura": atual.get("temp"),
            "sensacao": atual.get("feelslike"),
            "umidade": atual.get("humidity"),
            "vento": atual.get("windspeed"),
            "condicao": atual.get("conditions"),
            "icone": atual.get("icon"),
            "previsao": [
                {
                    "data": dia.get("datetime"),
                    "temp_max": dia.get("tempmax"),
                    "temp_min": dia.get("tempmin"),
                    "chuva": dia.get("precipprob"),
                    "condicao": dia.get("conditions"),
                    "icone": dia.get("icon"),
                }
                for dia in dados.get("days", [])[:7]
            ],
        }

    except httpx.HTTPStatusError as erro:
        raise HTTPException(
            status_code=erro.response.status_code,
            detail="Erro retornado pelo serviço de clima.",
        )
    except Exception as erro:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar clima: {str(erro)}",
        )


# ============================================================
# BUSINESS INTELLIGENCE — INDICADORES GERENCIAIS
# ============================================================

@router.get("/bi")
async def business_intelligence(dias: int = 30):
    conn = get_connection()

    try:
        indicadores = {
            "total_cooperativas": _numero(
                conn, "SELECT COUNT(*) FROM cooperativa"
            ),
            "total_associados": _numero(
                conn,
                """
                SELECT COALESCE(SUM(quantidade_associados), 0)
                FROM cooperativa
                """,
            ),
            "total_produtores": _numero(
                conn, "SELECT COUNT(*) FROM produtor"
            ),
            "total_produtos": _numero(
                conn, "SELECT COUNT(*) FROM produto_cooperativa"
            ),
            "total_recursos": _numero(
                conn, "SELECT COUNT(*) FROM recurso"
            ),
            "volume_vendido": _numero(
                conn,
                """
                SELECT COALESCE(SUM(quantidade_vendida), 0)
                FROM produto_cooperativa
                """,
            ),
            "qualidade_media": _numero(
                conn,
                """
                SELECT ROUND(AVG(qualidade)::numeric, 1)
                FROM produto_cooperativa
                """,
            ),
            "total_empresas": _numero(
                conn, "SELECT COUNT(*) FROM empresa"
            ),
            "total_parcerias": _numero(
                conn, "SELECT COUNT(*) FROM parceria"
            ),
        }

        produtos = _linhas(
            conn,
            [
                """
                SELECT
                    pc.nome,
                    COALESCE(SUM(pc.quantidade_vendida), 0),
                    COALESCE(SUM(pc.quantidade_vendida * COALESCE(pc.valor, 0)), 0)
                FROM produto_cooperativa pc
                GROUP BY pc.nome
                ORDER BY 2 DESC
                LIMIT 10
                """,
                """
                SELECT
                    pc.nome_produto,
                    COALESCE(SUM(pc.quantidade_vendida), 0),
                    COALESCE(SUM(pc.quantidade_vendida * COALESCE(pc.valor, 0)), 0)
                FROM produto_cooperativa pc
                GROUP BY pc.nome_produto
                ORDER BY 2 DESC
                LIMIT 10
                """,
            ],
            ["produto", "quantidade", "faturamento"],
        )

        produtores_comprados = _linhas(
            conn,
            """
            SELECT
                p.id_produtor,
                p.nome,
                p.tipo,
                p.endereco,
                COALESCE(SUM(pc.quantidade_vendida), 0),
                COALESCE(SUM(pc.quantidade_vendida * COALESCE(pc.valor, 0)), 0)
            FROM produtor p
            INNER JOIN produto_cooperativa pc
                ON pc.id_produtor = p.id_produtor
            GROUP BY p.id_produtor, p.nome, p.tipo, p.endereco
            ORDER BY 5 DESC, p.nome
            LIMIT 10
            """,
            ["id_produtor", "produtor", "tipo", "endereco", "quantidade", "faturamento"],
        )

        cooperativas = _linhas(
            conn,
            """
            SELECT
                c.nome,
                COALESCE(c.quantidade_associados, 0),
                COUNT(DISTINCT pc.id_produtor),
                COALESCE(SUM(pc.quantidade_vendida), 0)
            FROM cooperativa c
            LEFT JOIN produto_cooperativa pc
                ON pc.id_cooperativa = c.id_cooperativa
            GROUP BY
                c.id_cooperativa,
                c.nome,
                c.quantidade_associados
            ORDER BY 4 DESC, c.nome
            """,
            [
                "cooperativa",
                "associados",
                "produtores",
                "volume_vendido",
            ],
        )

        recursos = _linhas(
            conn,
            """
            SELECT
                COALESCE(status, 'Sem status'),
                COUNT(*)
            FROM recurso
            GROUP BY 1
            ORDER BY 2 DESC
            """,
            ["status", "quantidade"],
        )

        municipios = _linhas(
            conn,
            """
            SELECT
                COALESCE(cidade, 'Não informado'),
                COUNT(*),
                COALESCE(SUM(quantidade_associados), 0)
            FROM cooperativa
            GROUP BY 1
            ORDER BY 2 DESC
            """,
            ["municipio", "cooperativas", "associados"],
        )

        regioes = _linhas(
            conn,
            """
            SELECT
                COALESCE(
                    NULLIF(TRIM(split_part(COALESCE(c.cidade, p.endereco), '-', 2)), ''),
                    COALESCE(c.cidade, p.endereco, 'Não informado')
                ) AS regiao,
                COALESCE(SUM(pc.quantidade_vendida), 0),
                COALESCE(SUM(pc.quantidade_vendida * COALESCE(pc.valor, 0)), 0)
            FROM produto_cooperativa pc
            LEFT JOIN cooperativa c
                ON c.id_cooperativa = pc.id_cooperativa
            INNER JOIN produtor p
                ON p.id_produtor = pc.id_produtor
            GROUP BY 1
            ORDER BY 2 DESC
            """,
            ["regiao", "volume_vendido", "faturamento"],
        )

        qualidade = _linhas(
            conn,
            [
                """
                SELECT
                    pc.nome,
                    ROUND(AVG(pc.qualidade)::numeric, 1),
                    COUNT(*)
                FROM produto_cooperativa pc
                GROUP BY pc.nome
                ORDER BY 2 DESC
                LIMIT 10
                """,
                """
                SELECT
                    pc.nome_produto,
                    ROUND(AVG(pc.qualidade)::numeric, 1),
                    COUNT(*)
                FROM produto_cooperativa pc
                GROUP BY pc.nome_produto
                ORDER BY 2 DESC
                LIMIT 10
                """,
            ],
            ["produto", "qualidade_media", "registros"],
        )

        rotas = _linhas(
            conn,
            [
                """
                SELECT
                    CONCAT(COALESCE(c.id_cooperativa::text, '0'), '-', p.id_produtor::text) AS id_rota,
                    COALESCE(c.nome, 'Sem cooperativa') AS cooperativa,
                    p.nome AS produtor,
                    p.endereco AS endereco,
                    COALESCE(c.cidade, p.endereco, '—') AS regiao,
                    STRING_AGG(DISTINCT pc.nome, ', ') AS produtos,
                    COALESCE(SUM(pc.quantidade_vendida), 0) AS volume_total,
                    CONCAT(
                        COALESCE(c.nome, 'Coleta avulsa'),
                        ' (', COALESCE(c.cidade, 'Base'), ') -> ',
                        p.nome,
                        ' (', COALESCE(p.endereco, 'Sem endereço'), ')'
                    ) AS rota_sugerida
                FROM produto_cooperativa pc
                LEFT JOIN cooperativa c
                    ON c.id_cooperativa = pc.id_cooperativa
                INNER JOIN produtor p
                    ON p.id_produtor = pc.id_produtor
                GROUP BY c.id_cooperativa, c.nome, c.cidade, p.id_produtor, p.nome, p.endereco
                ORDER BY volume_total DESC, cooperativa, produtor
                LIMIT 25
                """,
                """
                SELECT
                    CONCAT(COALESCE(c.id_cooperativa::text, '0'), '-', p.id_produtor::text) AS id_rota,
                    COALESCE(c.nome, 'Sem cooperativa') AS cooperativa,
                    p.nome AS produtor,
                    p.endereco AS endereco,
                    COALESCE(c.cidade, p.endereco, '—') AS regiao,
                    STRING_AGG(DISTINCT pc.nome_produto, ', ') AS produtos,
                    COALESCE(SUM(pc.quantidade_vendida), 0) AS volume_total,
                    CONCAT(
                        COALESCE(c.nome, 'Coleta avulsa'),
                        ' (', COALESCE(c.cidade, 'Base'), ') -> ',
                        p.nome,
                        ' (', COALESCE(p.endereco, 'Sem endereço'), ')'
                    ) AS rota_sugerida
                FROM produto_cooperativa pc
                LEFT JOIN cooperativa c
                    ON c.id_cooperativa = pc.id_cooperativa
                INNER JOIN produtor p
                    ON p.id_produtor = pc.id_produtor
                GROUP BY c.id_cooperativa, c.nome, c.cidade, p.id_produtor, p.nome, p.endereco
                ORDER BY volume_total DESC, cooperativa, produtor
                LIMIT 25
                """,
            ],
            [
                "id_rota",
                "cooperativa",
                "produtor",
                "endereco",
                "regiao",
                "produtos",
                "volume_total",
                "rota_sugerida",
            ],
        )

        secoes = {
            "produtos_mais_vendidos": produtos,
            "produtos_mais_comprados": produtos,
            "produtores_mais_comprados": produtores_comprados,
            "regioes_mais_vendem": regioes,
            "rotas_coleta": rotas,
            "cooperativas_desempenho": cooperativas,
            "recursos_por_status": recursos,
            "cooperativas_por_municipio": municipios,
            "qualidade_produtos": qualidade,
        }

        avisos = [
            nome for nome, resultado in secoes.items()
            if resultado is None
        ]

        return {
            "gerado_em": datetime.now(timezone.utc).isoformat(),
            "periodo_dias": dias,
            "indicadores": indicadores,
            "produtos_mais_vendidos": produtos or [],
            "produtos_mais_comprados": produtos or [],
            "produtores_mais_comprados": produtores_comprados or [],
            "regioes_mais_vendem": regioes or [],
            "rotas_coleta": rotas or [],
            "cooperativas_desempenho": cooperativas or [],
            "recursos_por_status": recursos or [],
            "cooperativas_por_municipio": municipios or [],
            "qualidade_produtos": qualidade or [],
            "avisos": avisos,
        }

    finally:
        conn.close()