from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError

from db import get_connection
from crud_usuario import SECRET_KEY, ALGORITHM
from security import SECRET_KEY, ALGORITHM

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        usuario_id = payload.get("sub")

        if not usuario_id:
            raise HTTPException(
                status_code=401,
                detail="Token inválido."
            )

    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Token inválido ou expirado."
        )

    conn = get_connection()
    cur = conn.cursor()

    try:
        cur.execute(
            """
            SELECT id, name, cpf, tipo_usuario, id_produtor
            FROM usuario
            WHERE id = %s
            """,
            (int(usuario_id),)
        )

        usuario = cur.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=401,
                detail="Usuário não encontrado."
            )

        return {
            "id": usuario[0],
            "nome": usuario[1],
            "cpf": usuario[2],
            "tipo_usuario": usuario[3],
            "id_produtor": usuario[4]
        }

    finally:
        cur.close()
        conn.close()


def require_admin(
    usuario: dict = Depends(get_current_user)
):
    if usuario["tipo_usuario"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Acesso permitido somente para administradores."
        )

    return usuario


def verificar_propriedade(
    id_produtor: int,
    usuario: dict
):
    if usuario["tipo_usuario"] == "admin":
        return

    if usuario["id_produtor"] != id_produtor:
        raise HTTPException(
            status_code=403,
            detail="Você não tem permissão para acessar este cadastro."
        )