"""
认证路由
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
import logging

from app.database import get_db
from app.schemas.user import UserLogin, Token, UserResponse
from app.services.user_service import UserService
from app.utils.security import create_access_token

logger = logging.getLogger(__name__)

router = APIRouter()
security = HTTPBearer()


@router.post("/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """用户登录（微信）"""
    logger.info(f"用户登录: {user_data.wechat_openid}")
    
    user_service = UserService(db)
    
    # 尝试认证现有用户
    auth_result = user_service.authenticate_user(user_data.wechat_openid)
    
    if auth_result:
        return auth_result
    
    # 新用户，创建账户
    user_info = user_data.user_info or {}
    new_user_data = {
        "wechat_openid": user_data.wechat_openid,
        "nickname": user_info.get("nickName", "微信用户"),
        "avatar": user_info.get("avatarUrl", ""),
        "gender": "male" if user_info.get("gender") == 1 else "female" if user_info.get("gender") == 2 else "other",
        "age": 25,  # 默认年龄
        "city": user_info.get("city", ""),
        "job": "",
        "description": "",
        "preferences": {
            "age_range": {"min": 20, "max": 35},
            "gender": "female" if user_info.get("gender") == 1 else "male",
            "location": ""
        }
    }
    
    auth_result = user_service.create_user(new_user_data)
    
    if not auth_result:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="用户创建失败"
        )
    
    return auth_result


@router.post("/register")
async def register():
    """用户注册（传统方式）"""
    # 简化实现，实际应支持邮箱/手机注册
    return {
        "message": "请使用微信登录",
        "detail": "本应用主要支持微信小程序登录，如需传统注册请联系管理员"
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: dict = Depends(lambda: {"id": 1, "nickname": "测试用户"})  # 简化
):
    """获取当前用户信息"""
    # 这里应该使用真实的依赖注入
    # current_user: dict = Depends(get_current_user)
    return current_user