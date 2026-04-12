"""
AI相亲小程序 - AI处理服务
提供RAG检索和标签生成功能
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import json
import os
from datetime import datetime
import logging

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('app.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI相亲AI服务",
    description="提供RAG检索和用户标签生成服务",
    version="1.0.0"
)

# 数据模型
class ProfileRequest(BaseModel):
    """用户资料请求"""
    description: str
    age: Optional[int] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    job: Optional[str] = None
    interests: Optional[str] = None

class TagGenerationRequest(BaseModel):
    """标签生成请求"""
    profile: ProfileRequest
    rag_context: Optional[str] = None

class MatchRequest(BaseModel):
    """匹配计算请求"""
    user1_tags: Dict[str, Any]
    user2_tags: Dict[str, Any]
    context: Optional[Dict[str, Any]] = None

# RAG知识库（简化版）
RAG_KNOWLEDGE = [
    {
        "category": "personality",
        "content": "MBTI人格类型理论：ISTJ（检查员型）、ISFJ（保护者型）、INFJ（提倡者型）、INTJ（建筑师型）等16种类型。不同人格类型有不同匹配模式。"
    },
    {
        "category": "relationship",
        "content": "互补理论：性格互补的情侣更容易长久相处，如内向配外向，理性配感性。"
    },
    {
        "category": "values",
        "content": "价值观一致性是长期关系稳定的重要因素，包括家庭观、事业观、消费观等。"
    },
    {
        "category": "interests",
        "content": "共同兴趣能增进感情，但完全相同的兴趣可能导致缺乏新鲜感。适度的差异能带来互补。"
    },
    {
        "category": "communication",
        "content": "有效沟通是关系健康的关键。学会倾听和表达感受比解决问题更重要。"
    }
]

class RAGService:
    """RAG检索服务"""
    
    def __init__(self):
        self.knowledge_base = RAG_KNOWLEDGE
        logger.info("RAG服务初始化完成")
    
    def retrieve(self, query: str, top_k: int = 3) -> str:
        """检索相关相亲知识"""
        # 简化版：基于关键词匹配
        query_lower = query.lower()
        relevant_items = []
        
        for item in self.knowledge_base:
            content_lower = item["content"].lower()
            # 简单关键词匹配
            score = sum(1 for word in query_lower.split() if word in content_lower)
            if score > 0:
                relevant_items.append((score, item))
        
        # 按匹配度排序
        relevant_items.sort(key=lambda x: x[0], reverse=True)
        
        # 返回前top_k个
        results = [item[1]["content"] for _, item in relevant_items[:top_k]]
        
        logger.info(f"RAG检索: query='{query[:50]}...', results={len(results)}")
        return "\n\n".join(results) if results else "暂时没有相关相亲知识。"

rag_service = RAGService()

class TagGenerator:
    """标签生成服务"""
    
    def __init__(self):
        # 预定义标签体系
        self.tag_categories = {
            "personality": ["外向", "内向", "理性", "感性", "乐观", "稳重", "幽默", "严肃"],
            "interests": ["运动", "音乐", "旅行", "阅读", "美食", "电影", "游戏", "摄影", "艺术", "科技"],
            "values": ["家庭重要", "事业优先", "平衡生活", "自由独立", "传统保守", "开放创新"],
            "lifestyle": ["早睡早起", "夜猫子", "健康饮食", "美食家", "宅在家", "户外活动", "规律生活", "随性自由"]
        }
        logger.info("标签生成器初始化完成")
    
    def generate_tags(self, profile: ProfileRequest, rag_context: str = None) -> Dict[str, Any]:
        """生成用户标签（简化版）"""
        logger.info(f"开始生成标签: {profile.description[:50]}...")
        
        # 分析用户描述
        description = profile.description.lower()
        
        # 生成标签
        tags = {}
        
        # 性格标签
        personality_tags = []
        for tag in self.tag_categories["personality"]:
            if tag in description or (tag in ["外向", "内向"] and "活泼" in description):
                personality_tags.append(tag)
        
        # 兴趣标签
        interest_tags = []
        for tag in self.tag_categories["interests"]:
            if tag in description:
                interest_tags.append(tag)
        
        # 价值观标签
        value_tags = []
        for tag in self.tag_categories["values"]:
            if any(word in description for word in tag):
                value_tags.append(tag)
        
        # 生活方式标签
        lifestyle_tags = []
        for tag in self.tag_categories["lifestyle"]:
            if any(word in description for word in tag):
                lifestyle_tags.append(tag)
        
        # 如果没有检测到标签，分配一些默认标签
        if not personality_tags:
            personality_tags = ["稳重", "理性"] if profile.gender == "male" else ["感性", "温柔"]
        
        if not interest_tags:
            interest_tags = ["阅读", "音乐"] if "安静" in description else ["运动", "旅行"]
        
        if not value_tags:
            value_tags = ["家庭重要"] if profile.age and profile.age > 28 else ["事业优先"]
        
        if not lifestyle_tags:
            lifestyle_tags = ["规律生活"] if "规律" in description else ["随性自由"]
        
        # 构建返回结果
        tags = {
            "personality": {
                "tags": personality_tags[:3],
                "confidence": 0.8
            },
            "interests": {
                "tags": interest_tags[:5],
                "confidence": 0.7
            },
            "values": {
                "tags": value_tags[:2],
                "confidence": 0.6
            },
            "lifestyle": {
                "tags": lifestyle_tags[:2],
                "confidence": 0.7
            },
            "rag_context_used": rag_context is not None,
            "generated_at": datetime.now().isoformat()
        }
        
        logger.info(f"标签生成完成: {len(personality_tags)+len(interest_tags)+len(value_tags)+len(lifestyle_tags)}个标签")
        return tags

tag_generator = TagGenerator()

class MatchingService:
    """匹配计算服务"""
    
    def calculate_compatibility(self, user1_tags: Dict[str, Any], user2_tags: Dict[str, Any]) -> float:
        """计算两个用户的兼容性分数"""
        score = 0.5  # 基础分
        
        # 计算各维度匹配度
        dimensions = ["personality", "interests", "values", "lifestyle"]
        weights = {"personality": 0.3, "interests": 0.25, "values": 0.3, "lifestyle": 0.15}
        
        for dimension in dimensions:
            if dimension in user1_tags and dimension in user2_tags:
                tags1 = set(user1_tags[dimension].get("tags", []))
                tags2 = set(user2_tags[dimension].get("tags", []))
                
                if tags1 and tags2:
                    # 计算Jaccard相似度
                    intersection = len(tags1.intersection(tags2))
                    union = len(tags1.union(tags2))
                    similarity = intersection / union if union > 0 else 0
                    
                    # 应用权重
                    score += similarity * weights[dimension]
        
        # 确保分数在0-1之间
        score = max(0, min(1, score))
        
        logger.info(f"兼容性计算: user1={len(user1_tags.get('personality', {}).get('tags', []))}tags, "
                   f"user2={len(user2_tags.get('personality', {}).get('tags', []))}tags, score={score:.2f}")
        return score
    
    def generate_match_reasons(self, user1_tags: Dict[str, Any], user2_tags: Dict[str, Any]) -> list:
        """生成匹配理由"""
        reasons = []
        
        # 检查共同兴趣
        if "interests" in user1_tags and "interests" in user2_tags:
            tags1 = set(user1_tags["interests"].get("tags", []))
            tags2 = set(user2_tags["interests"].get("tags", []))
            common = tags1.intersection(tags2)
            if common:
                reasons.append(f"有共同兴趣：{', '.join(list(common)[:3])}")
        
        # 检查性格互补
        if "personality" in user1_tags and "personality" in user2_tags:
            tags1 = set(user1_tags["personality"].get("tags", []))
            tags2 = set(user2_tags["personality"].get("tags", []))
            
            # 简单互补判断
            complementary_pairs = [("外向", "内向"), ("理性", "感性"), ("乐观", "稳重")]
            for tag1, tag2 in complementary_pairs:
                if (tag1 in tags1 and tag2 in tags2) or (tag2 in tags1 and tag1 in tags2):
                    reasons.append(f"性格互补：{tag1}与{tag2}")
                    break
        
        # 通用理由
        if not reasons:
            generic_reasons = [
                "你们可能有相似的价值观",
                "生活方式很匹配",
                "根据AI分析，你们很合适"
            ]
            reasons.append(generic_reasons[0])
        
        return reasons

matching_service = MatchingService()

# API端点
@app.get("/")
async def root():
    """根端点"""
    return {
        "service": "AI相亲AI服务",
        "version": "1.0.0",
        "endpoints": {
            "GET /health": "健康检查",
            "POST /rag/retrieve": "RAG检索",
            "POST /tags/generate": "生成标签",
            "POST /matching/compatibility": "计算兼容性"
        }
    }

@app.get("/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "ai_dating_ai_service"
    }

@app.post("/rag/retrieve")
async def retrieve_rag(query: str, top_k: int = 3):
    """RAG检索"""
    try:
        context = rag_service.retrieve(query, top_k)
        return {
            "success": True,
            "query": query,
            "context": context,
            "top_k": top_k
        }
    except Exception as e:
        logger.error(f"RAG检索失败: {e}")
        raise HTTPException(status_code=500, detail=f"RAG检索失败: {str(e)}")

@app.post("/tags/generate")
async def generate_tags(request: TagGenerationRequest):
    """生成用户标签"""
    try:
        # 如果有RAG上下文，先检索
        rag_context = request.rag_context
        if not rag_context and request.profile.description:
            rag_context = rag_service.retrieve(request.profile.description)
        
        # 生成标签
        tags = tag_generator.generate_tags(request.profile, rag_context)
        
        return {
            "success": True,
            "tags": tags,
            "rag_context_used": rag_context is not None
        }
    except Exception as e:
        logger.error(f"标签生成失败: {e}")
        raise HTTPException(status_code=500, detail=f"标签生成失败: {str(e)}")

@app.post("/matching/compatibility")
async def calculate_compatibility(request: MatchRequest):
    """计算用户兼容性"""
    try:
        score = matching_service.calculate_compatibility(request.user1_tags, request.user2_tags)
        reasons = matching_service.generate_match_reasons(request.user1_tags, request.user2_tags)
        
        return {
            "success": True,
            "compatibility_score": score,
            "match_reasons": reasons,
            "breakdown": {
                "personality": 0.3,
                "interests": 0.25,
                "values": 0.3,
                "lifestyle": 0.15
            }
        }
    except Exception as e:
        logger.error(f"兼容性计算失败: {e}")
        raise HTTPException(status_code=500, detail=f"兼容性计算失败: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    
    logger.info("启动AI服务...")
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )