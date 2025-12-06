import os
import redis
from typing import Optional, Any
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# Redis配置
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
REDIS_PASSWORD = os.environ.get("REDIS_PASSWORD", None)

# 创建同步Redis客户端
redis_client = redis.from_url(REDIS_URL, password=REDIS_PASSWORD)

# 创建异步Redis客户端
async_redis_client = None

async def init_redis():
    """初始化异步Redis客户端"""
    global async_redis_client
    async_redis_client = redis.asyncio.from_url(
        REDIS_URL,
        password=REDIS_PASSWORD,
        encoding="utf-8",
        decode_responses=True
    )

async def close_redis():
    """关闭异步Redis客户端"""
    if async_redis_client:
        await async_redis_client.aclose()

# 缓存键生成函数
def generate_cache_key(prefix: str, **kwargs) -> str:
    """生成缓存键"""
    key_parts = [prefix]
    for k, v in sorted(kwargs.items()):
        key_parts.append(f"{k}:{v}")
    return ":".join(key_parts)

# 同步缓存操作
def set_cache(key: str, value: Any, expire: int = 3600) -> bool:
    """设置缓存"""
    try:
        return redis_client.set(key, value, ex=expire)
    except Exception as e:
        print(f"Error setting cache: {e}")
        return False

def get_cache(key: str) -> Optional[Any]:
    """获取缓存"""
    try:
        return redis_client.get(key)
    except Exception as e:
        print(f"Error getting cache: {e}")
        return None

def delete_cache(key: str) -> bool:
    """删除缓存"""
    try:
        return redis_client.delete(key) > 0
    except Exception as e:
        print(f"Error deleting cache: {e}")
        return False

def delete_cache_pattern(pattern: str) -> int:
    """删除匹配模式的所有缓存"""
    try:
        keys = redis_client.keys(pattern)
        if keys:
            return redis_client.delete(*keys)
        return 0
    except Exception as e:
        print(f"Error deleting cache pattern: {e}")
        return 0

# 异步缓存操作
async def async_set_cache(key: str, value: Any, expire: int = 3600) -> bool:
    """异步设置缓存"""
    try:
        await async_redis_client.set(key, value, ex=expire)
        return True
    except Exception as e:
        print(f"Error setting cache: {e}")
        return False

async def async_get_cache(key: str) -> Optional[Any]:
    """异步获取缓存"""
    try:
        return await async_redis_client.get(key)
    except Exception as e:
        print(f"Error getting cache: {e}")
        return None

async def async_delete_cache(key: str) -> bool:
    """异步删除缓存"""
    try:
        result = await async_redis_client.delete(key)
        return result > 0
    except Exception as e:
        print(f"Error deleting cache: {e}")
        return False

async def async_delete_cache_pattern(pattern: str) -> int:
    """异步删除匹配模式的所有缓存"""
    try:
        keys = await async_redis_client.keys(pattern)
        if keys:
            return await async_redis_client.delete(*keys)
        return 0
    except Exception as e:
        print(f"Error deleting cache pattern: {e}")
        return 0
