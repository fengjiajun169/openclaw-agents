"""
Pydantic Schema模块
"""

from app.schemas.user import *
from app.schemas.tag import *
from app.schemas.match import *
from app.schemas.chat import *
from app.schemas.ai import *

__all__ = [
    # 用户相关
    "UserBase", "UserCreate", "UserUpdate", "UserLogin", "UserResponse", "UserWithTags",
    "UserPhotoCreate", "UserPhotoResponse",
    
    # 标签相关
    "TagCategoryBase", "TagCategoryCreate", "TagCategoryResponse",
    "PredefinedTagBase", "PredefinedTagCreate", "PredefinedTagResponse",
    "UserTagBase", "UserTagCreate", "UserTagResponse",
    "AIGeneratedTagBase", "AIGeneratedTagCreate", "AIGeneratedTagResponse",
    
    # 匹配相关
    "MatchBase", "MatchCreate", "MatchUpdate", "MatchResponse",
    "InteractionBase", "InteractionCreate", "InteractionResponse",
    "RecommendationBase", "RecommendationCreate", "RecommendationResponse",
    
    # 聊天相关
    "ChatMessageBase", "ChatMessageCreate", "ChatMessageResponse",
    
    # AI相关
    "AITagGenerationRequest", "AITagGenerationResponse",
    "RAGQuery", "RAGResponse",
    "MatchRecommendationRequest", "MatchRecommendationResponse"
]