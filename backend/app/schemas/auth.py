from pydantic import BaseModel,EmailStr,Field

# 注册接口请求体格式
class RegisterRequest(BaseModel):
    username : str = Field(min_length=3,max_length=50)
    email : EmailStr
    password : str = Field(min_length=8,max_length=128)
    display_name : str = Field(default="",max_length=50)

# 登录接口请求体格式
class LoginRequest(BaseModel):
    username:str
    password:str

# 登录成功返回给前端的数据格式
class TokenResponse(BaseModel):
    access_token : str
    token_type: str = "bearer"