"""
用户相关的Pydantic模型
"""

from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, validator
from datetime import datetime


class UserBase(BaseModel):
    """用户基础模型"""
    nickname: str = Field(..., min_length=1, max_length=50, description="用户昵称")
    avatar: Optional[str] = Field(None, description="头像URL")
    gender: Optional[str] = Field("other", description="性别: male, female, other")
    age: Optional[int] = Field(None, ge=18, le=100, description="年龄")
    city: Optional[str] = Field(None, max_length=50, description="城市")
    job: Optional[str] = Field(None, max_length=100, description="职业")
    education: Optional[str] = Field(None, max_length=50, description="学历")
    height: Optional[float] = Field(None, ge=100, le=250, description="身高(cm)")
    weight: Optional[float] = Field(None, ge=30, le=200, description="体重(kg)")
    description: Optional[str] = Field(None, max_length=1000, description="个人描述")
    
    @validator("gender")
    def validate_gender(cls, v):
        if v not in ["male", "female", "other"]:
            raise ValueError("性别必须是 male, female 或 other")
        return v


class UserCreate(UserBase):
    """创建用户模型"""
    wechat_openid: str = Field(..., min_length=1, max_length=100, description="微信OpenID")
    preferences: Optional[Dict[str, Any]] = Field(default_factory=dict, description="偏好设置")


class UserUpdate(UserBase):
    """更新用户模型"""
    preferences: Optional[Dict[str, Any]] = Field(None, description="偏好设置")


class UserLogin(BaseModel):
    """用户登录模型"""
    wechat_openid: str = Field(..., description="微信OpenID")
    user_info: Optional[Dict[str, Any]] = Field(None, description="微信用户信息")


class UserResponse(UserBase):
    """用户响应模型"""
    id: int
    wechat_openid: str
    preferences: Dict[str, Any]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class UserWithTags(UserResponse):
    """用户响应模型（包含标签）"""
    tags: List[Dict[str, Any]] = Field(default_factory=list, description="用户标签")
    ai_tags: Dict[str, Any] = Field(default_factory=dict, description="AI生成的详细标签")
    photos: List[Dict[str, Any]] = Field(default_factory=list, description="用户照片")


class UserPhotoCreate(BaseModel):
    """创建用户照片模型"""
    photo_url: str = Field(..., description="照片URL")
    is_avatar: bool = Field(False, description="是否为头像")
    sort_order: int = Field(0, ge=0, description="排序顺序")


class UserPhotoResponse(UserPhotoCreate):
    """用户照片响应模型"""
    id: int
    user_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Token相关
class Token(BaseModel):
    """Token响应模型"""
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    """Token数据模型"""
    user_id: Optional[int] = None