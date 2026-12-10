
from fastapi import APIRouter, HTTPException, Depends
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone
from jose import jwt

from db import get_connection
from security import (
    SECRET_KEY,
    ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from Auth import get_current_user, require_admin

from schemas import UsuarioCreate, UsuarioLogin

router = APIRouter(tags=["Usuários"])

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


def criar_access_token(user_id: int):
    expiracao = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expiracao
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


@router.post("/")
def criar_usuario(usuario: UsuarioCreate):

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "SELECT id FROM usuario WHERE cpf = %s",
            (usuario.cpf,)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="CPF já cadastrado."
            )

        senha_hash = pwd_context.hash(usuario.senha)

        cursor.execute("""
            INSERT INTO usuario (
                name,
                age,
                telefone,
                cpf,
                senha_hash,
                tipo_usuario
            )
            VALUES (%s, %s, %s, %s, %s, 'usuario')
            RETURNING id
        """, (
            usuario.name,
            usuario.age,
            usuario.telefone,
            usuario.cpf,
            senha_hash
        ))

        user_id = cursor.fetchone()[0]

        conn.commit()

        return {
            "mensagem": "Usuário cadastrado com sucesso.",
            "id": user_id
        }

    except HTTPException:
        conn.rollback()
        raise

    except Exception:
        conn.rollback()
        raise HTTPException(
            status_code=500,
            detail="Erro ao cadastrar usuário."
        )

    finally:
        cursor.close()
        conn.close()


@router.post("/login")
def login_usuario(dados: UsuarioLogin):

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT
                id,
                name,
                age,
                telefone,
                cpf,
                senha_hash,
                tipo_usuario,
                id_produtor
            FROM usuario
            WHERE cpf = %s
        """, (dados.cpf,))

        usuario = cursor.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=401,
                detail="CPF ou senha incorretos."
            )

        if not pwd_context.verify(dados.senha, usuario[5]):
            raise HTTPException(
                status_code=401,
                detail="CPF ou senha incorretos."
            )

        token = criar_access_token(usuario[0])

        return {
            "access_token": token,
            "token_type": "bearer",
            "usuario": {
                "id": usuario[0],
                "name": usuario[1],
                "age": usuario[2],
                "telefone": usuario[3],
                "cpf": usuario[4],
                "tipo_usuario": usuario[6],
                "id_produtor": usuario[7]
            }
        }

    finally:
        cursor.close()
        conn.close()


@router.get("/")
def listar_usuarios(
    admin=Depends(require_admin)
):

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT id, name, age, telefone, cpf,
                   tipo_usuario, id_produtor
            FROM usuario
            ORDER BY id
        """)

        usuarios = cursor.fetchall()

        return [
            {
                "id": u[0],
                "name": u[1],
                "age": u[2],
                "telefone": u[3],
                "cpf": u[4],
                "tipo_usuario": u[5],
                "id_produtor": u[6]
            }
            for u in usuarios
        ]

    finally:
        cursor.close()
        conn.close()


@router.get("/{id_usuario}")
def obter_usuario(
    id_usuario: int,
    usuario=Depends(get_current_user)
):

    if (
        usuario["tipo_usuario"] != "admin"
        and usuario["id"] != id_usuario
    ):
        raise HTTPException(
            status_code=403,
            detail="Você não pode acessar os dados de outro usuário."
        )

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT id, name, age, telefone, cpf,
                   tipo_usuario, id_produtor
            FROM usuario
            WHERE id = %s
        """, (id_usuario,))

        u = cursor.fetchone()

        if not u:
            raise HTTPException(
                status_code=404,
                detail="Usuário não encontrado."
            )

        return {
            "id": u[0],
            "name": u[1],
            "age": u[2],
            "telefone": u[3],
            "cpf": u[4],
            "tipo_usuario": u[5],
            "id_produtor": u[6]
        }

    finally:
        cursor.close()
        conn.close()


@router.delete("/{id_usuario}")
def deletar_usuario(
    id_usuario: int,
    admin=Depends(require_admin)
):

    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM usuario WHERE id = %s RETURNING id",
            (id_usuario,)
        )

        resultado = cursor.fetchone()

        if not resultado:
            raise HTTPException(
                status_code=404,
                detail="Usuário não encontrado."
            )

        conn.commit()

        return {"mensagem": "Usuário excluído com sucesso."}

    except HTTPException:
        conn.rollback()
        raise

    except Exception:
        conn.rollback()
        raise HTTPException(
            status_code=500,
            detail="Erro ao excluir usuário."
        )

    finally:
        cursor.close()
        conn.close()
