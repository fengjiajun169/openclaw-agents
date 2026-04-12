"""
匹配服务 - 基于标签的匹配算法
"""

import json
from typing import Dict, Any, List, Tuple, Optional
from datetime import datetime, timedelta
import logging
from collections import defaultdict

from app.config import settings
from app.ai.tag_generator import tag_generator

logger = logging.getLogger(__name__)


class MatchingService:
    """匹配服务"""
    
    def __init__(self):
        # 匹配算法权重
        self.weights = {
            "tag_similarity": 0.4,
            "tag_compatibility": 0.3,
            "demographic_match": 0.2,
            "interaction_history": 0.1
        }
        
        # 人口统计匹配规则
        self.demographic_rules = {
            "age_range": 5,  # 年龄差最大5岁
            "same_city_bonus": 0.1,  # 同城加分
            "gender_preference": 0.2  # 性别偏好匹配
        }
        
        logger.info("匹配服务初始化完成")
    
    def calculate_match_score(self, user1: Dict[str, Any], user2: Dict[str, Any]) -> float:
        """计算两个用户的匹配度"""
        logger.info(f"计算匹配度: {user1.get('nickname')} vs {user2.get('nickname')}")
        
        # 检查基本信息
        if not user1 or not user2:
            return 0.0
        
        # 计算各维度分数
        tag_similarity_score = self._calculate_tag_similarity(user1, user2)
        tag_compatibility_score = self._calculate_tag_compatibility(user1, user2)
        demographic_score = self._calculate_demographic_match(user1, user2)
        
        # 加权计算总分
        total_score = (
            tag_similarity_score * self.weights["tag_similarity"] +
            tag_compatibility_score * self.weights["tag_compatibility"] +
            demographic_score * self.weights["demographic_match"]
        )
        
        # 确保分数在0-1之间
        total_score = max(0.0, min(1.0, total_score))
        
        logger.info(f"匹配度结果: {total_score:.2f}")
        return total_score
    
    def _calculate_tag_similarity(self, user1: Dict[str, Any], user2: Dict[str, Any]) -> float:
        """计算标签相似度"""
        tags1 = self._extract_user_tags(user1)
        tags2 = self._extract_user_tags(user2)
        
        if not tags1 or not tags2:
            return 0.5  # 默认分数
        
        # 计算Jaccard相似度
        set1 = set(tags1)
        set2 = set(tags2)
        
        intersection = len(set1.intersection(set2))
        union = len(set1.union(set2))
        
        if union == 0:
            return 0.0
        
        similarity = intersection / union
        
        # 考虑标签置信度
        confidence1 = self._get_average_confidence(user1)
        confidence2 = self._get_average_confidence(user2)
        confidence_factor = (confidence1 + confidence2) / 2
        
        return similarity * confidence_factor
    
    def _calculate_tag_compatibility(self, user1: Dict[str, Any], user2: Dict[str, Any]) -> float:
        """计算标签兼容性"""
        tags1 = self._extract_user_tags(user1)
        tags2 = self._extract_user_tags(user2)
        
        if not tags1 or not tags2:
            return 0.5  # 默认分数
        
        compatibility_scores = []
        
        # 计算每对标签的兼容性
        for tag1 in tags1:
            for tag2 in tags2:
                compatibility = tag_generator.get_tag_compatibility(tag1, tag2)
                compatibility_scores.append(compatibility)
        
        if not compatibility_scores:
            return 0.5
        
        # 计算平均兼容性
        avg_compatibility = sum(compatibility_scores) / len(compatibility_scores)
        
        # 特别检查互补性标签
        complementary_pairs = self._find_complementary_pairs(tags1, tags2)
        if complementary_pairs:
            avg_compatibility = min(avg_compatibility + 0.1, 1.0)  # 互补性加分
        
        return avg_compatibility
    
    def _calculate_demographic_match(self, user1: Dict[str, Any], user2: Dict[str, Any]) -> float:
        """计算人口统计匹配"""
        score = 0.5  # 基础分
        
        # 年龄匹配
        age1 = user1.get("age")
        age2 = user2.get("age")
        
        if age1 and age2:
            age_diff = abs(age1 - age2)
            max_allowed = self.demographic_rules["age_range"]
            
            if age_diff <= max_allowed:
                age_score = 1.0 - (age_diff / max_allowed) * 0.5
                score = score * 0.7 + age_score * 0.3
        
        # 同城加分
        city1 = user1.get("city")
        city2 = user2.get("city")
        
        if city1 and city2 and city1 == city2:
            score = min(score + self.demographic_rules["same_city_bonus"], 1.0)
        
        # 性别偏好匹配
        gender1 = user1.get("gender")
        gender2 = user2.get("gender")
        preferences1 = user1.get("preferences", {}).get("gender")
        preferences2 = user2.get("preferences", {}).get("gender")
        
        if gender1 and gender2 and preferences1 and preferences2:
            # 检查是否满足双方的性别偏好
            match1 = self._check_gender_match(gender2, preferences1)
            match2 = self._check_gender_match(gender1, preferences2)
            
            if match1 and match2:
                score = min(score + self.demographic_rules["gender_preference"], 1.0)
        
        return score
    
    def generate_match_reasons(self, user1: Dict[str, Any], user2: Dict[str, Any], 
                              match_score: float) -> List[str]:
        """生成匹配理由"""
        reasons = []
        
        # 共同兴趣
        tags1 = self._extract_user_tags(user1)
        tags2 = self._extract_user_tags(user2)
        
        if tags1 and tags2:
            common_tags = set(tags1).intersection(set(tags2))
            if common_tags:
                common_tags_list = list(common_tags)[:3]  # 最多3个
                reasons.append(f"有共同兴趣：{', '.join(common_tags_list)}")
        
        # 性格互补
        complementary_pairs = self._find_complementary_pairs(tags1, tags2)
        if complementary_pairs:
            for pair in complementary_pairs[:2]:  # 最多2对
                reasons.append(f"性格互补：{pair[0]}与{pair[1]}")
        
        # 年龄匹配
        age1 = user1.get("age")
        age2 = user2.get("age")
        if age1 and age2:
            age_diff = abs(age1 - age2)
            if age_diff <= 3:
                reasons.append("年龄相仿，更容易沟通")
        
        # 同城优势
        city1 = user1.get("city")
        city2 = user2.get("city")
        if city1 and city2 and city1 == city2:
            reasons.append("同城生活，方便见面")
        
        # 匹配度提示
        if match_score >= 0.8:
            reasons.append("匹配度极高，非常合适")
        elif match_score >= 0.6:
            reasons.append("匹配度良好，值得深入了解")
        else:
            reasons.append("有一定匹配度，可以尝试交流")
        
        # 确保至少有一个理由
        if not reasons:
            reasons.append("根据AI分析，你们有一定匹配度")
        
        return reasons
    
    def recommend_users(self, current_user: Dict[str, Any], all_users: List[Dict[str, Any]], 
                       top_n: int = 10) -> List[Dict[str, Any]]:
        """为用户推荐匹配用户"""
        logger.info(f"为 {current_user.get('nickname')} 推荐用户，目标数量: {top_n}")
        
        recommendations = []
        
        for user in all_users:
            # 跳过自己
            if user.get("id") == current_user.get("id"):
                continue
            
            # 计算匹配度
            match_score = self.calculate_match_score(current_user, user)
            
            # 生成匹配理由
            match_reasons = self.generate_match_reasons(current_user, user, match_score)
            
            recommendations.append({
                "user": {
                    "id": user.get("id"),
                    "nickname": user.get("nickname"),
                    "avatar": user.get("avatar"),
                    "age": user.get("age"),
                    "city": user.get("city"),
                    "job": user.get("job"),
                    "description": user.get("description")[:100] + "..." if user.get("description") else "",
                    "tags": self._extract_user_tags(user)[:5]  # 最多5个标签
                },
                "match_score": match_score,
                "match_reasons": match_reasons,
                "recommended_at": datetime.now().isoformat()
            })
        
        # 按匹配度排序
        recommendations.sort(key=lambda x: x["match_score"], reverse=True)
        
        # 返回前top_n个
        return recommendations[:top_n]
    
    def _extract_user_tags(self, user: Dict[str, Any]) -> List[str]:
        """从用户数据中提取标签列表"""
        tags = []
        
        # 从tags字段提取
        if "tags" in user and isinstance(user["tags"], list):
            for tag_item in user["tags"]:
                if isinstance(tag_item, dict) and "name" in tag_item:
                    tags.append(tag_item["name"])
                elif isinstance(tag_item, str):
                    tags.append(tag_item)
        
        # 从ai_tags字段提取
        if "ai_tags" in user and isinstance(user["ai_tags"], dict):
            for category, tag_data in user["ai_tags"].items():
                if isinstance(tag_data, dict) and "tags" in tag_data:
                    category_tags = tag_data.get("tags", [])
                    if isinstance(category_tags, list):
                        tags.extend(category_tags)
        
        return list(set(tags))  # 去重
    
    def _get_average_confidence(self, user: Dict[str, Any]) -> float:
        """获取用户标签的平均置信度"""
        total_confidence = 0.0
        count = 0
        
        if "ai_tags" in user and isinstance(user["ai_tags"], dict):
            for category, tag_data in user["ai_tags"].items():
                if isinstance(tag_data, dict) and "confidence" in tag_data:
                    confidence = tag_data.get("confidence", 0.7)
                    if isinstance(confidence, (int, float)):
                        total_confidence += confidence
                        count += 1
        
        return total_confidence / count if count > 0 else 0.7
    
    def _find_complementary_pairs(self, tags1: List[str], tags2: List[str]) -> List[Tuple[str, str]]:
        """查找互补性标签对"""
        complementary_pairs = []
        
        # 定义互补关系
        complementary_relations = [
            ("外向", "内向"),
            ("理性", "感性"),
            ("乐观", "稳重"),
            ("行动派", "思考者"),
            ("务实", "理想主义")
        ]
        
        for tag1 in tags1:
            for tag2 in tags2:
                # 检查直接互补关系
                if (tag1, tag2) in complementary_relations:
                    complementary_pairs.append((tag1, tag2))
                elif (tag2, tag1) in complementary_relations:
                    complementary_pairs.append((tag2, tag1))
        
        return complementary_pairs
    
    def _check_gender_match(self, user_gender: str, preference: Any) -> bool:
        """检查性别是否匹配偏好"""
        if preference == "any":
            return True
        elif isinstance(preference, str):
            return user_gender == preference
        elif isinstance(preference, list):
            return user_gender in preference
        return False


# 全局实例
matching_service = MatchingService()