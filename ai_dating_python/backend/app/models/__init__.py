"""
数据库模型
"""

from app.models.user import User, UserPhoto
from app.models.tag import TagCategory, PredefinedTag, UserTag, AIGeneratedTag
from app.models.match import Match, Interaction, RecommendationCache
from app.models.chat import ChatMessage

__all__ = [
    "User", "UserPhoto",
    "TagCategory", "PredefinedTag", "UserTag", "AIGeneratedTag",
    "Match", "Interaction", "RecommendationCache",
    "ChatMessage"
]