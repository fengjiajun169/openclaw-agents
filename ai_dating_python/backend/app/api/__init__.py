"""
API路由
"""

from fastapi import APIRouter
from app.api.routers import auth, users, profile, ai, matching, chat

# 创建主路由
api_router = APIRouter()

# 包含子路由
api_router.include_router(auth.router, prefix="/auth", tags=["认证"])
api_router.include_router(users.router, prefix="/users", tags=["用户"])
api_router.include_router(profile.router, prefix="/profile", tags=["个人资料"])
api_router.include_router(ai.router, prefix="/ai", tags=["AI服务"])
api_router.include_router(matching.router, prefix="/matching", tags=["匹配推荐"])
api_router.include_router(chat.router, prefix="/chat", tags=["聊天"])

__all__ = ["api_router"]