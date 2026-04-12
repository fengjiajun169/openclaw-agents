"""
标签生成服务 - 使用AI分析用户资料生成标签
"""

import json
import re
from typing import Dict, Any, List, Optional
from datetime import datetime
import logging

from app.config import settings
from app.ai.rag_service import rag_service

logger = logging.getLogger(__name__)


class TagGenerator:
    """标签生成服务"""
    
    def __init__(self):
        # 预定义标签体系
        self.tag_categories = {
            "personality": {
                "description": "性格特质",
                "weight": 0.4,
                "tags": ["外向", "内向", "理性", "感性", "乐观", "稳重", "幽默", "严肃", "独立", "依赖"]
            },
            "interests": {
                "description": "兴趣爱好", 
                "weight": 0.3,
                "tags": ["运动", "音乐", "旅行", "阅读", "美食", "电影", "游戏", "摄影", "艺术", "科技"]
            },
            "values": {
                "description": "价值观",
                "weight": 0.2,
                "tags": ["家庭重要", "事业优先", "平衡生活", "自由独立", "传统保守", "开放创新", "社会责任", "个人成长"]
            },
            "lifestyle": {
                "description": "生活方式",
                "weight": 0.1,
                "tags": ["早睡早起", "夜猫子", "健康饮食", "美食家", "宅在家", "户外活动", "规律生活", "随性自由"]
            }
        }
        
        # 标签兼容性矩阵（简化版）
        self.compatibility_matrix = {
            # 性格兼容性
            ("外向", "内向"): 0.8,  # 互补
            ("理性", "感性"): 0.7,  # 互补
            ("乐观", "稳重"): 0.6,  # 互补
            # 兴趣兼容性
            ("运动", "户外活动"): 0.9,
            ("音乐", "艺术"): 0.8,
            ("阅读", "艺术"): 0.7,
            ("美食", "美食家"): 0.9,
            # 价值观兼容性
            ("家庭重要", "传统保守"): 0.8,
            ("事业优先", "个人成长"): 0.7,
            ("自由独立", "开放创新"): 0.8,
            # 生活方式兼容性
            ("早睡早起", "规律生活"): 0.9,
            ("夜猫子", "随性自由"): 0.8,
            ("健康饮食", "规律生活"): 0.8
        }
        
        self.llm = None
        self._init_ai_model()
        
        logger.info("标签生成服务初始化完成")
    
    def _init_ai_model(self):
        """初始化AI模型"""
        try:
            if settings.use_local_ai:
                # 尝试导入Ollama
                try:
                    from langchain_community.llms import Ollama
                    
                    self.llm = Ollama(
                        base_url=settings.ollama_base_url,
                        model=settings.ollama_model,
                        temperature=0.3
                    )
                    logger.info("✅ Ollama标签生成服务初始化成功")
                    
                except ImportError as e:
                    logger.warning(f"Ollama导入失败: {e}")
                    logger.info("⚠️  使用简化版标签生成服务")
                    self.llm = None
            else:
                logger.info("⚠️  本地AI服务已禁用，使用简化版标签生成服务")
                self.llm = None
                
        except Exception as e:
            logger.error(f"AI模型初始化失败: {e}")
            self.llm = None
    
    def generate_tags(self, user_data: Dict[str, Any], rag_context: Optional[str] = None) -> Dict[str, Any]:
        """生成用户标签"""
        logger.info(f"开始生成标签: {user_data.get('nickname', '未知用户')}")
        
        # 提取用户描述
        description = user_data.get("description", "")
        age = user_data.get("age")
        gender = user_data.get("gender")
        city = user_data.get("city")
        job = user_data.get("job")
        
        # 如果没有RAG上下文，先检索
        if not rag_context and description:
            rag_context = rag_service.retrieve_for_tag_generation(description)
        
        # 如果AI模型可用，使用AI生成标签
        if self.llm and settings.use_local_ai:
            try:
                return self._generate_tags_with_ai(user_data, rag_context)
            except Exception as e:
                logger.error(f"AI标签生成失败: {e}")
                # 降级到规则匹配
        
        # 规则匹配标签生成
        return self._generate_tags_with_rules(user_data, rag_context)
    
    def _generate_tags_with_ai(self, user_data: Dict[str, Any], rag_context: str) -> Dict[str, Any]:
        """使用AI生成标签"""
        description = user_data.get("description", "")
        age = user_data.get("age")
        gender = user_data.get("gender")
        
        # 构建AI提示
        prompt = f"""基于以下用户信息和相亲知识，为用户生成标签。

用户信息:
- 描述: {description}
- 年龄: {age if age else '未提供'}
- 性别: {gender if gender else '未提供'}

相亲相关知识:
{rag_context if rag_context else '无相关背景知识'}

请按照以下JSON格式输出标签:
{{
    "personality": {{
        "tags": ["标签1", "标签2", "标签3"],
        "confidence": 0.8,
        "reasoning": "生成理由"
    }},
    "interests": {{
        "tags": ["标签1", "标签2", "标签3", "标签4", "标签5"],
        "confidence": 0.7,
        "reasoning": "生成理由"
    }},
    "values": {{
        "tags": ["标签1", "标签2"],
        "confidence": 0.6,
        "reasoning": "生成理由"
    }},
    "lifestyle": {{
        "tags": ["标签1", "标签2"],
        "confidence": 0.7,
        "reasoning": "生成理由"
    }}
}}

请确保标签来自以下选项:
- 性格特质: {', '.join(self.tag_categories['personality']['tags'])}
- 兴趣爱好: {', '.join(self.tag_categories['interests']['tags'])}
- 价值观: {', '.join(self.tag_categories['values']['tags'])}
- 生活方式: {', '.join(self.tag_categories['lifestyle']['tags'])}

输出必须是有效的JSON，不要包含其他内容。"""
        
        try:
            # 调用AI模型
            response = self.llm.invoke(prompt)
            logger.debug(f"AI响应: {response[:200]}...")
            
            # 提取JSON部分
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                json_str = json_match.group()
                tags_data = json.loads(json_str)
                
                # 验证和清理标签数据
                cleaned_tags = self._clean_ai_tags(tags_data)
                
                return {
                    "success": True,
                    "tags": cleaned_tags,
                    "rag_context_used": bool(rag_context),
                    "generated_at": datetime.now().isoformat(),
                    "method": "ai"
                }
            else:
                raise ValueError("AI响应中未找到有效的JSON")
                
        except Exception as e:
            logger.error(f"AI标签解析失败: {e}, 响应: {response[:500] if 'response' in locals() else '无响应'}")
            raise
    
    def _generate_tags_with_rules(self, user_data: Dict[str, Any], rag_context: str) -> Dict[str, Any]:
        """使用规则生成标签"""
        description = user_data.get("description", "").lower()
        age = user_data.get("age")
        gender = user_data.get("gender")
        job = user_data.get("job", "").lower()
        
        # 初始化标签
        tags = {}
        
        # 分析各维度
        for category, config in self.tag_categories.items():
            category_tags = []
            
            # 检查每个标签是否出现在描述中
            for tag in config["tags"]:
                tag_lower = tag.lower()
                
                # 检查描述中是否包含标签
                if tag_lower in description:
                    category_tags.append(tag)
                # 检查工作相关标签
                elif category == "interests" and self._is_related_to_job(tag, job):
                    category_tags.append(tag)
            
            # 如果没有检测到标签，分配默认标签
            if not category_tags:
                category_tags = self._get_default_tags(category, age, gender)
            
            # 限制标签数量
            max_tags = 3 if category == "personality" else 5 if category == "interests" else 2
            category_tags = category_tags[:max_tags]
            
            # 计算置信度
            confidence = self._calculate_confidence(category_tags, description)
            
            tags[category] = {
                "tags": category_tags,
                "confidence": confidence,
                "reasoning": f"基于用户描述'{description[:50]}...'分析生成"
            }
        
        return {
            "success": True,
            "tags": tags,
            "rag_context_used": bool(rag_context),
            "generated_at": datetime.now().isoformat(),
            "method": "rules"
        }
    
    def _clean_ai_tags(self, tags_data: Dict[str, Any]) -> Dict[str, Any]:
        """清理AI生成的标签数据"""
        cleaned = {}
        
        for category, config in self.tag_categories.items():
            if category in tags_data:
                category_tags = tags_data[category].get("tags", [])
                
                # 过滤无效标签
                valid_tags = []
                for tag in category_tags:
                    if isinstance(tag, str) and tag in config["tags"]:
                        valid_tags.append(tag)
                
                # 如果AI没有生成有效标签，使用默认标签
                if not valid_tags:
                    valid_tags = self._get_default_tags(category, None, None)
                
                cleaned[category] = {
                    "tags": valid_tags[:5],  # 限制数量
                    "confidence": min(max(tags_data[category].get("confidence", 0.7), 0.0), 1.0),
                    "reasoning": tags_data[category].get("reasoning", "AI分析生成")
                }
            else:
                # 如果AI没有生成该类别，使用默认标签
                cleaned[category] = {
                    "tags": self._get_default_tags(category, None, None),
                    "confidence": 0.6,
                    "reasoning": "AI未生成该类别，使用默认标签"
                }
        
        return cleaned
    
    def _is_related_to_job(self, tag: str, job: str) -> bool:
        """检查标签是否与工作相关"""
        job_related_tags = {
            "运动": ["教练", "体育", "健身"],
            "音乐": ["音乐", "艺术", "表演"],
            "阅读": ["教师", "研究", "学术"],
            "科技": ["IT", "编程", "工程师", "技术"],
            "艺术": ["设计", "艺术", "创意"]
        }
        
        if tag in job_related_tags:
            for keyword in job_related_tags[tag]:
                if keyword in job:
                    return True
        
        return False
    
    def _get_default_tags(self, category: str, age: Optional[int], gender: Optional[str]) -> List[str]:
        """获取默认标签"""
        defaults = {
            "personality": ["稳重", "理性"] if gender == "male" else ["感性", "温柔"],
            "interests": ["阅读", "音乐"] if age and age > 30 else ["运动", "旅行"],
            "values": ["家庭重要"] if age and age > 28 else ["事业优先"],
            "lifestyle": ["规律生活"] if age and age > 25 else ["随性自由"]
        }
        
        return defaults.get(category, ["未知"])
    
    def _calculate_confidence(self, tags: List[str], description: str) -> float:
        """计算标签置信度"""
        if not tags:
            return 0.5
        
        # 简单计算：标签在描述中出现的比例
        description_lower = description.lower()
        matching_tags = 0
        
        for tag in tags:
            if tag.lower() in description_lower:
                matching_tags += 1
        
        confidence = 0.5 + (matching_tags / len(tags)) * 0.3
        return min(max(confidence, 0.5), 0.9)
    
    def get_tag_compatibility(self, tag1: str, tag2: str) -> float:
        """获取两个标签的兼容性分数"""
        # 检查直接兼容性
        if (tag1, tag2) in self.compatibility_matrix:
            return self.compatibility_matrix[(tag1, tag2)]
        elif (tag2, tag1) in self.compatibility_matrix:
            return self.compatibility_matrix[(tag2, tag1)]
        
        # 默认兼容性
        return 0.5


# 全局实例
tag_generator = TagGenerator()