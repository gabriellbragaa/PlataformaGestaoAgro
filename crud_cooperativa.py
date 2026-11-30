
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional

from db import get_connection

import pandas as pd
from io import BytesIO
import re
import unicodedata


router = APIRouter()


# ============================================================
# FUNÇÕES AUXILIARES
# ============================================================

def normalizar_texto(texto: str) -> str:
    if not texto:
        return ""

    texto = str(texto).replace("\ufeff", "")
    texto_norm = unicodedata.normalize("NFD", texto)

    sem_acento = "".join(
        c for c in texto_norm
        if unicodedata.category(c) != "Mn"
    )

    return " ".join(sem_acento.split()).upper()


def tratar_cep(valor):
    if valor is None or pd.isna(valor):
        return None

    try:
        if isinstance(valor, float):
            cep = str(int(valor))
        else:
            cep = str(valor).strip()

            if "E" in cep.upper():
                cep = str(int(float(cep.replace(",", "."))))

        cep = "".join(c for c in cep if c.isdigit())

        if not cep:
            return None

        return cep.zfill(8)

    except Exception:
        return None


def extrair_localizacao(regiao):
    if regiao is None or pd.isna(regiao):
        return None, None, None

    regiao = str(regiao).strip()

    if not regiao:
        return None, None, None

    partes = [
        parte.strip()
        for parte in re.split(r"(?:\s+-)+\s+", regiao)
        if parte.strip().strip("-").strip()
    ]

    if len(partes) == 1:
        return partes[0], None, None

    if len(partes) == 2:
        return partes[0], None, partes[-1]

    cidade = partes[-1]
    bairro = partes[-2]
    endereco = " - ".join(partes[:-2])

    return endereco, bairro, cidade


def tratar_telefone(valor):
    if valor is None or pd.isna(valor):
        return None

    return str(valor).strip()


def limpar_cnpj(cnpj: str) -> str:
    cnpj = re.sub(r"\D", "", cnpj or "")

    if len(cnpj) != 14:
        raise HTTPException(
            status_code=400,
            detail="CNPJ deve conter 14 dígitos."
        )

    return cnpj


# ============================================================
# IMPORTAÇÃO EXCEL / CSV
# ============================================================

COLUNAS_OBRIGATORIAS = [
    "NOME",
    "TELEFONE",
    "REGIAO",
    "CEP"
]


def ler_arquivo(conteudo: bytes, extensao: str):

    if extensao == "xlsx":
        return pd.read_excel(
            BytesIO(conteudo),
            engine="openpyxl",
            dtype=str,
            header=None
        )

    if extensao == "xls":
        return pd.read_excel(
            BytesIO(conteudo),
            engine="xlrd",
            dtype=str,
            header=None
        )

    for encoding in ("utf-8-sig", "latin1"):
        try:
            return pd.read_csv(
                BytesIO(conteudo),
                encoding=encoding,
                sep=None,
                engine="python",
                dtype=str,
                header=None
            )
        except Exception:
            continue

    raise HTTPException(
        status_code=400,
        detail="Não foi possível ler o arquivo CSV."
    )


def localizar_cabecalho(df_bruto):

    for idx in range(min(len(df_bruto), 30)):

        valores = {
            normalizar_texto(v)
            for v in df_bruto.iloc[idx].tolist()
            if not pd.isna(v)
        }

        if all(c in valores for c in COLUNAS_OBRIGATORIAS):
            return idx

    primeiras = [
        [
            str(v)
            for v in df_bruto.iloc[i].tolist()
            if not pd.isna(v)
        ]
        for i in range(min(len(df_bruto), 5))
    ]

    raise HTTPException(
        status_code=400,
        detail=(
            "Não encontrei a linha de cabeçalho com NOME, "
            "TELEFONE, REGIÃO e CEP. "
            f"Primeiras linhas lidas: {primeiras}"
        )
    )


@router.post("/importar")
async def importar_cooperativas(
    arquivo: UploadFile = File(...)
):

    if not arquivo.filename:
        raise HTTPException(
            status_code=400,
            detail="Nenhum arquivo enviado."
        )

    extensao = arquivo.filename.lower().split(".")[-1]

    if extensao not in ["xlsx", "xls", "csv"]:
        raise HTTPException(
            status_code=400,
            detail="Envie um arquivo Excel ou CSV."
        )

    try:

        conteudo = await arquivo.read()

        df_bruto = ler_arquivo(conteudo, extensao)

        idx_cab = localizar_cabecalho(df_bruto)

        df = df_bruto.iloc[idx_cab + 1:].copy()

        df.columns = [
            "" if pd.isna(c) else str(c)
            for c in df_bruto.iloc[idx_cab]
        ]

        df = df.reset_index(drop=True)

        colunas_originais = {
            normalizar_texto(col): col
            for col in df.columns if col
        }

        col_nome = colunas_originais["NOME"]
        col_tel = colunas_originais["TELEFONE"]
        col_reg = colunas_originais["REGIAO"]
        col_cep = colunas_originais["CEP"]

        conn = get_connection()

        inseridos = 0
        ignorados = 0
        erros = []

        try:

            with conn.cursor() as cur:

                for indice, row in df.iterrows():

                    linha = idx_cab + indice + 2

                    try:

                        nome = row[col_nome]

                        if pd.isna(nome) or not str(nome).strip():
                            continue

                        nome = str(nome).strip()

                        telefone = tratar_telefone(row[col_tel])

                        endereco, bairro, cidade = extrair_localizacao(
                            row[col_reg]
                        )

                        cep = tratar_cep(row[col_cep])

                        # Verificar duplicidade
                        cur.execute(
                            """
                            SELECT id_cooperativa
                            FROM cooperativa
                            WHERE LOWER(TRIM(nome)) = LOWER(TRIM(%s))
                            """,
                            (nome,)
                        )

                        if cur.fetchone():
                            ignorados += 1
                            continue

                        # Inserir cooperativa
                        cur.execute(
                            """
                            INSERT INTO cooperativa (
                                nome,
                                telefone,
                                cep,
                                endereco,
                                bairro,
                                cidade,
                                estado
                            )
                            VALUES (%s, %s, %s, %s, %s, %s, %s)
                            """,
                            (
                                nome,
                                telefone,
                                cep,
                                endereco,
                                bairro,
                                cidade,
                                "CE"
                            )
                        )

                        conn.commit()
                        inseridos += 1

                    except Exception as erro:

                        conn.rollback()

                        erros.append({
                            "linha": linha,
                            "nome": str(row.get(col_nome, "")),
                            "erro": str(erro)
                        })

        finally:
            conn.close()

        return {
            "msg": "Importação concluída.",
            "total_linhas": len(df),
            "inseridos": inseridos,
            "ignorados": ignorados,
            "erros": len(erros),
            "detalhes_erros": erros
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao processar arquivo: {str(e)}"
        )


# ============================================================
# SCHEMAS PYDANTIC
# ============================================================

class ParceriaCreate(BaseModel):
    id_empresa: int


class CooperativaCreate(BaseModel):

    nome: str

    cnpj: Optional[str] = None
    telefone: Optional[str] = None
    cep: Optional[str] = None
    endereco: Optional[str] = None
    bairro: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None

    capacidade_producao: Optional[int] = None
    anos_servico: Optional[int] = None
    quantidade_associados: Optional[int] = None

    latitude: Optional[float] = None
    longitude: Optional[float] = None

    associados_masculino: Optional[int] = None
    associados_feminino: Optional[int] = None
    associados_pf: Optional[int] = None
    associados_pj: Optional[int] = None

    parcerias: List[ParceriaCreate] = Field(
        default_factory=list
    )


class ProdutoCreate(BaseModel):

    id_cooperativa: int
    nome: str
    qualidade: int = Field(ge=1, le=5)
    unidade: str
    quantidade_vendida: float
    id_produtor: int


class CooperativaCnpjUpdate(BaseModel):
    cnpj: str


# ============================================================
# GET - LISTAR TODAS AS COOPERATIVAS
# ============================================================

@router.get("")
async def listar_cooperativas():

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                SELECT
                    c.id_cooperativa,
                    c.nome,
                    c.cnpj,
                    c.telefone,
                    c.cep,
                    c.endereco,
                    c.bairro,
                    c.cidade,
                    c.estado,
                    c.anos_servico,
                    c.quantidade_associados,
                    c.capacidade_producao,
                    c.latitude,
                    c.longitude,
                    c.associados_masculino,
                    c.associados_feminino,
                    c.associados_pf,
                    c.associados_pj,

                    COUNT(DISTINCT p.id_empresa) AS total_parcerias,

                    COUNT(DISTINCT pc.id_produto) AS total_produtos

                FROM cooperativa c

                LEFT JOIN parceria p
                    ON p.id_cooperativa = c.id_cooperativa

                LEFT JOIN produto_cooperativa pc
                    ON pc.id_cooperativa = c.id_cooperativa

                GROUP BY
                    c.id_cooperativa,
                    c.nome,
                    c.cnpj,
                    c.telefone,
                    c.cep,
                    c.endereco,
                    c.bairro,
                    c.cidade,
                    c.estado,
                    c.anos_servico,
                    c.quantidade_associados,
                    c.capacidade_producao,
                    c.latitude,
                    c.longitude,
                    c.associados_masculino,
                    c.associados_feminino,
                    c.associados_pf,
                    c.associados_pj

                ORDER BY c.id_cooperativa
            """)

            rows = cur.fetchall()

            return [
                {
                    "id_cooperativa": row[0],
                    "nome": row[1],
                    "cnpj": row[2],
                    "telefone": row[3],
                    "cep": row[4],
                    "endereco": row[5],
                    "bairro": row[6],
                    "cidade": row[7],
                    "estado": row[8],
                    "anos_servico": row[9],
                    "quantidade_associados": row[10],
                    "capacidade_producao": row[11],
                    "latitude": row[12],
                    "longitude": row[13],
                    "associados_masculino": row[14],
                    "associados_feminino": row[15],
                    "associados_pf": row[16],
                    "associados_pj": row[17],
                    "total_parcerias": row[18],
                    "total_produtos": row[19]
                }
                for row in rows
            ]

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Erro ao listar cooperativas: {str(e)}"
        )

    finally:
        conn.close()


# ============================================================
# POST - CADASTRAR COOPERATIVA
# ============================================================

@router.post("")
async def criar_cooperativa(coop: CooperativaCreate):

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                INSERT INTO cooperativa (
                    nome,
                    cnpj,
                    telefone,
                    cep,
                    endereco,
                    bairro,
                    cidade,
                    estado,
                    anos_servico,
                    quantidade_associados,
                    capacidade_producao,
                    latitude,
                    longitude,
                    associados_masculino,
                    associados_feminino,
                    associados_pf,
                    associados_pj
                )
                VALUES (
                    %s, %s, %s, %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s, %s, %s
                )
                RETURNING id_cooperativa
            """, (
                coop.nome,
                coop.cnpj,
                coop.telefone,
                coop.cep,
                coop.endereco,
                coop.bairro,
                coop.cidade,
                coop.estado,
                coop.anos_servico,
                coop.quantidade_associados,
                coop.capacidade_producao,
                coop.latitude,
                coop.longitude,
                coop.associados_masculino,
                coop.associados_feminino,
                coop.associados_pf,
                coop.associados_pj
            ))

            id_cooperativa = cur.fetchone()[0]

            for parceria in coop.parcerias:

                cur.execute("""
                    INSERT INTO parceria (
                        id_empresa,
                        id_cooperativa
                    )
                    VALUES (%s, %s)
                """, (
                    parceria.id_empresa,
                    id_cooperativa
                ))

            conn.commit()

            return {
                "msg": "Cooperativa cadastrada com sucesso",
                "id_cooperativa": id_cooperativa
            }

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail=f"Erro ao cadastrar cooperativa: {str(e)}"
        )

    finally:
        conn.close()


# ============================================================
# GET - LISTAR PRODUTOS DE UMA COOPERATIVA
# ============================================================

@router.get("/produtos/{id_cooperativa}")
async def listar_produtos(id_cooperativa: int):

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                SELECT
                    pc.id_produto,
                    pc.nome,
                    pc.qualidade,
                    pc.unidade,
                    pc.quantidade_vendida,
                    p.id_produtor,
                    p.nome

                FROM produto_cooperativa pc

                INNER JOIN produtor p
                    ON p.id_produtor = pc.id_produtor

                WHERE pc.id_cooperativa = %s

                ORDER BY pc.id_produto
            """, (id_cooperativa,))

            rows = cur.fetchall()

            return [
                {
                    "id_produto": row[0],
                    "nome": row[1],
                    "qualidade": row[2],
                    "unidade": row[3],
                    "quantidade_vendida": float(row[4]),
                    "id_produtor": row[5],
                    "produtor": row[6]
                }
                for row in rows
            ]

    finally:
        conn.close()


# ============================================================
# POST - CADASTRAR PRODUTO
# ============================================================

@router.post("/produtos")
async def criar_produto(produto: ProdutoCreate):

    if produto.unidade not in ["kg", "litro", "unidade"]:

        raise HTTPException(
            status_code=400,
            detail="Unidade deve ser kg, litro ou unidade."
        )

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                SELECT id_cooperativa
                FROM cooperativa
                WHERE id_cooperativa = %s
            """, (produto.id_cooperativa,))

            if not cur.fetchone():

                raise HTTPException(
                    status_code=404,
                    detail="Cooperativa não encontrada."
                )

            cur.execute("""
                SELECT id_produtor
                FROM produtor
                WHERE id_produtor = %s
            """, (produto.id_produtor,))

            if not cur.fetchone():

                raise HTTPException(
                    status_code=404,
                    detail="Produtor não encontrado."
                )

            cur.execute("""
                INSERT INTO produto_cooperativa (
                    id_cooperativa,
                    nome,
                    qualidade,
                    unidade,
                    quantidade_vendida,
                    id_produtor
                )
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id_produto
            """, (
                produto.id_cooperativa,
                produto.nome,
                produto.qualidade,
                produto.unidade,
                produto.quantidade_vendida,
                produto.id_produtor
            ))

            id_produto = cur.fetchone()[0]

            conn.commit()

            return {
                "msg": "Produto cadastrado com sucesso",
                "id_produto": id_produto
            }

    except HTTPException:

        conn.rollback()
        raise

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail=f"Erro ao cadastrar produto: {str(e)}"
        )

    finally:
        conn.close()


# ============================================================
# GET - COOPERATIVAS PARA O MAPA
# ============================================================

@router.get("/cooperativas-mapa")
async def cooperativas_mapa():

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                SELECT
                    id_cooperativa,
                    nome,
                    endereco,
                    bairro,
                    cidade,
                    estado,
                    latitude,
                    longitude

                FROM cooperativa

                WHERE cidade IS NOT NULL

                ORDER BY nome
            """)

            return [
                {
                    "id": row[0],
                    "nome": row[1],
                    "endereco": row[2],
                    "bairro": row[3],
                    "cidade": row[4],
                    "estado": row[5],
                    "latitude": row[6],
                    "longitude": row[7]
                }
                for row in cur.fetchall()
            ]

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Erro ao listar cooperativas no mapa: {e}"
        )

    finally:
        conn.close()


# ============================================================
# GET - SITUAÇÃO CAF
# ============================================================

@router.get("/{id_cooperativa}/situacao-caf")
async def situacao_caf_cooperativa(id_cooperativa: int):

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                SELECT
                    nome,
                    cnpj,
                    quantidade_associados

                FROM cooperativa

                WHERE id_cooperativa = %s
            """, (id_cooperativa,))

            row = cur.fetchone()

    finally:
        conn.close()

    if not row:

        raise HTTPException(
            status_code=404,
            detail="Cooperativa não encontrada."
        )

    nome, cnpj, qtd_associados = row

    if not cnpj:

        raise HTTPException(
            status_code=400,
            detail=(
                "Cooperativa sem CNPJ cadastrado. "
                "Informe o CNPJ para consultar o CAF."
            )
        )

    # Mantenha a implementação da consulta CAF
    # já existente no seu projeto.
    caf = await consultar_organizacao_caf(cnpj)

    return {
        "id_cooperativa": id_cooperativa,
        "cooperativa": nome,
        "quantidade_associados_local": qtd_associados,
        **caf
    }


# ============================================================
# PATCH - ATUALIZAR CNPJ
# ============================================================

@router.patch("/{id_cooperativa}/cnpj")
async def atualizar_cnpj(
    id_cooperativa: int,
    dados: CooperativaCnpjUpdate
):

    cnpj = limpar_cnpj(dados.cnpj)

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                UPDATE cooperativa

                SET cnpj = %s

                WHERE id_cooperativa = %s

                RETURNING id_cooperativa
            """, (cnpj, id_cooperativa))

            if not cur.fetchone():

                raise HTTPException(
                    status_code=404,
                    detail="Cooperativa não encontrada."
                )

            conn.commit()

            return {
                "msg": "CNPJ atualizado.",
                "cnpj": cnpj
            }

    except HTTPException:

        conn.rollback()
        raise

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail=f"Erro ao atualizar CNPJ: {e}"
        )

    finally:
        conn.close()


# ============================================================
# PATCH - ATUALIZAR QUANTIDADE DE ASSOCIADOS
# ============================================================

@router.patch("/{id_cooperativa}/Atualizar-quantidade-associados")
async def atualizar_quantidade_associados(
    id_cooperativa: int,
    quantidade: int
):

    if quantidade < 0:

        raise HTTPException(
            status_code=400,
            detail="Quantidade de associados não pode ser negativa."
        )

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                UPDATE cooperativa

                SET quantidade_associados = %s

                WHERE id_cooperativa = %s

                RETURNING id_cooperativa
            """, (quantidade, id_cooperativa))

            if not cur.fetchone():

                raise HTTPException(
                    status_code=404,
                    detail="Cooperativa não encontrada."
                )

            conn.commit()

            return {
                "msg": "Quantidade de associados atualizada.",
                "quantidade_associados": quantidade
            }

    except HTTPException:

        conn.rollback()
        raise

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail=(
                "Erro ao atualizar quantidade de associados: "
                f"{e}"
            )
        )

    finally:
        conn.close()


# ============================================================
# DELETE - EXCLUIR COOPERATIVA
# ============================================================

@router.delete("/{id_cooperativa}")
async def deletar_cooperativa(id_cooperativa: int):

    conn = get_connection()

    try:

        with conn.cursor() as cur:

            cur.execute("""
                DELETE FROM cooperativa

                WHERE id_cooperativa = %s

                RETURNING id_cooperativa
            """, (id_cooperativa,))

            if not cur.fetchone():

                raise HTTPException(
                    status_code=404,
                    detail="Cooperativa não encontrada."
                )

            conn.commit()

            return {
                "msg": "Cooperativa deletada com sucesso."
            }

    except HTTPException:

        conn.rollback()
        raise

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=400,
            detail=f"Erro ao deletar cooperativa: {e}"
        )

    finally:
        conn.close()
