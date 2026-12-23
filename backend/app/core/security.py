# 密码哈希和 JWT 工具
# 把密码变成不可逆的哈希，并验证用户输入的密码
# 生成和解析 JWT 登录凭证

from datetime import datetime,timedelta,timezone

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

# PasswordHash.recommended() 当前使用 Argon2 算法。
# 同一个密码每次生成的哈希值都不同，因为内部会自动加随机盐。
# 数据库只保存这个哈希值，无法从哈希反向得到明文密码。
password_hasher = PasswordHash.recommended()

# 明文密码转换哈希字符串
def hash_password(password:str) -> str:
    return password_hasher.hash(password)

# 检查输入密码是否匹配
def verify_password(plain_password:str,hashed_password :str) -> bool:
    return password_hasher.verify(plain_password,hashed_password)

# 为指定用户签发 JWT 字符串，登录成功后返回给前端
# 过期时间 = 当前 UTC 时间 + 配置里的有效分钟数
def create_access_token(user_id:int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )

    # payload 是 Token 里保存的信息
    # sub 一般表示"这个 Token 属于谁"，这里存用户 id
    # PyJWT 要求 sub 必须是字符串，所以用 str(user_id)
    payload = {
        "sub" : str(user_id),
        "exp" : expire
    }

    # 使用 .env 中的 JWT_SECRET 和 JWT_ALGORITHM 对 pyload签名
    return jwt.encode(
        payload,
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )

# 解析校验 JWT:成功返回用户id，失败返回 None
def decode_access_token(token:str) -> int | None:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm]
        )
    except jwt.InvalidTokenError:
        return None

    subject = payload.get("sub")
    if subject is None:
        return None

    try:
        return int(subject)
    except (TypeError,ValueError):
        return None