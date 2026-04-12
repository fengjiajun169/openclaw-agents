"""
RAG检索服务 - 使用LangChain + Ollama
"""

import json
from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

from app.config import settings

logger = logging.getLogger(__name__)


class RAGService:
    """RAG检索服务"""
    
    def __init__(self):
        self.knowledge_base = self._load_knowledge_base()
        self.vector_store = None
        self.llm = None
        
        # 初始化AI组件
        self._init_ai_components()
        
        logger.info("RAG服务初始化完成")
    
    def _load_knowledge_base(self) -> List[Dict[str, Any]]:
        """加载相亲知识库"""
        return [
            {
                "category": "personality",
                "content": """MBTI人格类型理论：
                1. ISTJ（检查员型）：务实、有条理、可靠
                2. ISFJ（保护者型）：细心、忠诚、有同情心
                3. INFJ（提倡者型）：有创意、有原则、有使命感
                4. INTJ（建筑师型）：战略、独立、有远见
                不同人格类型有不同匹配模式，互补型人格往往能建立更稳定的关系。"""
            },
            {
                "category": "relationship",
                "content": """恋爱关系中的互补理论：
                1. 性格互补：内向配外向，理性配感性
                2. 能力互补：行动派配思考者，务实派配理想主义者
                3. 兴趣互补：有共同核心兴趣，但保持个体差异
                研究表明，适度差异的情侣关系更长久，完全相同的兴趣可能导致缺乏新鲜感。"""
            },
            {
                "category": "values",
                "content": """价值观一致性是长期关系稳定的重要因素：
                1. 家庭观：对家庭重要性的看法
                2. 事业观：对职业发展的态度
                3. 消费观：对金钱和消费的观念
                4. 生活观：对生活品质的追求
                价值观冲突是导致关系破裂的主要原因之一。"""
            },
            {
                "category": "communication",
                "content": """有效沟通是关系健康的关键：
                1. 学会倾听：理解对方的需求和感受
                2. 表达感受：使用'我'语句表达自己的感受
                3. 避免指责：聚焦问题而不是攻击对方
                4. 及时修复：出现矛盾时及时沟通解决
                良好的沟通能预防90%的关系问题。"""
            },
            {
                "category": "interests",
                "content": """共同兴趣与个人空间：
                1. 共同兴趣：运动、旅行、音乐、阅读等
                2. 适度差异：完全相同的兴趣可能导致缺乏新鲜感
                3. 个人空间：保持适度的个人时间和空间
                4. 互相支持：支持对方的个人爱好和成长
                健康的爱情需要共同成长和个人空间的平衡。"""
            },
            {
                "category": "dating_tips",
                "content": """相亲成功小贴士：
                1. 真诚表达：展示真实的自己
                2. 积极倾听：关注对方的需求和兴趣
                3. 适度分享：分享生活但不涉及隐私
                4. 保持乐观：展现积极的生活态度
                5. 尊重差异：接受和尊重不同的观点
                真诚和尊重是建立关系的基础。"""
            }
        ]
    
    def _init_ai_components(self):
        """初始化AI组件"""
        try:
            if settings.use_local_ai:
                # 尝试导入LangChain和Ollama
                try:
                    from langchain_community.embeddings import OllamaEmbeddings
                    from langchain_community.llms import Ollama
                    from langchain_community.vectorstores import Chroma
                    from langchain.text_splitter import RecursiveCharacterTextSplitter
                    from langchain.schema import Document
                    
                    # 初始化Ollama
                    self.llm = Ollama(
                        base_url=settings.ollama_base_url,
                        model=settings.ollama_model,
                        temperature=0.3
                    )
                    
                    # 初始化嵌入模型
                    embeddings = OllamaEmbeddings(
                        base_url=settings.ollama_base_url,
                        model=settings.ollama_model
                    )
                    
                    # 创建文档
                    documents = []
                    for item in self.knowledge_base:
                        doc = Document(
                            page_content=item["content"],
                            metadata={"category": item["category"]}
                        )
                        documents.append(doc)
                    
                    # 分割文本
                    text_splitter = RecursiveCharacterTextSplitter(
                        chunk_size=500,
                        chunk_overlap=50
                    )
                    split_docs = text_splitter.split_documents(documents)
                    
                    # 创建向量存储
                    self.vector_store = Chroma.from_documents(
                        documents=split_docs,
                        embedding=embeddings,
                        persist_directory="./chroma_db"
                    )
                    
                    logger.info("✅ LangChain + Ollama RAG服务初始化成功")
                    
                except ImportError as e:
                    logger.warning(f"LangChain/Ollama导入失败: {e}")
                    logger.info("⚠️  使用简化版RAG服务")
                    self.llm = None
                    self.vector_store = None
            else:
                logger.info("⚠️  本地AI服务已禁用，使用简化版RAG服务")
                self.llm = None
                self.vector_store = None
                
        except Exception as e:
            logger.error(f"AI组件初始化失败: {e}")
            self.llm = None
            self.vector_store = None
    
    def retrieve(self, query: str, top_k: int = 3) -> str:
        """检索相关知识"""
        logger.info(f"RAG检索: query='{query[:50]}...', top_k={top_k}")
        
        # 如果向量存储可用，使用语义检索
        if self.vector_store and self.llm:
            try:
                # 语义检索
                docs = self.vector_store.similarity_search(query, k=top_k)
                results = [doc.page_content for doc in docs]
                
                # 使用LLM总结检索结果
                if results:
                    prompt = f"""基于以下相亲知识，回答用户问题。

用户问题: {query}

相关背景知识:
{chr(10).join(results)}

请提供简洁有用的回答:"""
                    
                    response = self.llm.invoke(prompt)
                    return response
                else:
                    return "暂时没有相关相亲知识。"
                    
            except Exception as e:
                logger.error(f"RAG检索失败: {e}")
                # 降级到关键词匹配
        
        # 简化版：关键词匹配
        query_lower = query.lower()
        relevant_items = []
        
        for item in self.knowledge_base:
            content_lower = item["content"].lower()
            
            # 简单关键词匹配
            score = 0
            for word in query_lower.split():
                if len(word) > 2 and word in content_lower:
                    score += 1
            
            if score > 0:
                relevant_items.append((score, item))
        
        # 按匹配度排序
        relevant_items.sort(key=lambda x: x[0], reverse=True)
        
        # 返回前top_k个
        results = [item[1]["content"] for _, item in relevant_items[:top_k]]
        
        if results:
            return "\n\n".join(results)
        else:
            return "暂时没有相关相亲知识。"
    
    def retrieve_for_tag_generation(self, user_description: str) -> str:
        """为标签生成检索相关知识"""
        # 提取关键信息用于检索
        keywords = self._extract_keywords(user_description)
        query = " ".join(keywords[:5]) if keywords else user_description[:100]
        
        return self.retrieve(query, top_k=2)
    
    def _extract_keywords(self, text: str) -> List[str]:
        """从文本中提取关键词（简化版）"""
        # 常见相亲相关关键词
        common_keywords = [
            "性格", "兴趣", "爱好", "旅行", "运动", "音乐", "阅读", "美食",
            "理性", "感性", "外向", "内向", "乐观", "稳重", "家庭", "事业",
            "价值观", "生活方式", "早起", "夜猫", "健康", "美食家", "宅"
        ]
        
        text_lower = text.lower()
        found_keywords = []
        
        for keyword in common_keywords:
            if keyword in text_lower:
                found_keywords.append(keyword)
        
        # 提取其他可能的关键词
        words = text_lower.split()
        for word in words:
            if len(word) > 1 and word not in found_keywords:
                found_keywords.append(word)
        
        return found_keywords[:10]


# 全局实例
rag_service = RAGService()