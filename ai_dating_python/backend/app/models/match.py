"""
匹配相关模型
"""

from sqlalchemy import Column, Integer, String, Float, Text, Boolean, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Match(Base):
    """匹配记录表"""
    __tablename__ = "matches"
    
    id = Column(Integer, primary_key=True, index=True)
    user1_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    user2_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    match_score = Column(Float, nullable=False)
    match_reasons = Column(Text, default="[]")  # JSON字符串数组
    status = Column(String(20), default="pending")  # pending, accepted, rejected, matched
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # 唯一约束：确保user1_id < user2_id
    __table_args__ = (
        CheckConstraint("user1_id < user2_id", name="check_user_order"),
        ('unique_match_pair', 'user1_id', 'user2_id'),
    )
    
    # 关系
    user1 = relationship("User", foreign_keys=[user1_id], back_populates="matches_as_user1")
    user2 = relationship("User", foreign_keys=[user2_id], back_populates="matches_as_user2")
    
    def __repr__(self):
        return f"<Match(user1_id={self.user1_id}, user2_id={self.user2_id}, score={self.match_score})>"


class Interaction(Base):
    """用户交互记录表"""
    __tablename__ = "interactions"
    
    id = Column(Integer, primary_key=True, index=True)
    from_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    to_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(20), nullable=False)  # view, like, super_like, skip, message
    content = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    from_user = relationship("User", foreign_keys=[from_user_id], back_populates="interactions_sent")
    to_user = relationship("User", foreign_keys=[to_user_id], back_populates="interactions_received")
    
    def __repr__(self):
        return f"<Interaction(from={self.from_user_id}, to={self.to_user_id}, action={self.action})>"


class RecommendationCache(Base):
    """推荐缓存表"""
    __tablename__ = "recommendation_cache"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    recommended_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Float, nullable=False)
    reasons = Column(Text, default="[]")  # JSON字符串数组
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True))
    
    # 唯一约束
    __table_args__ = (('unique_user_recommendation', 'user_id', 'recommended_user_id'),)
    
    # 关系
    user = relationship("User", foreign_keys=[user_id])
    recommended_user = relationship("User", foreign_keys=[recommended_user_id])
    
    def __repr__(self):
        return f"<RecommendationCache(user_id={self.user_id}, recommended_id={self.recommended_user_id})>"