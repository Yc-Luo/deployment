from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app import schemas, crud
from app.database import get_db
from app.services.llm_service import get_ai_reply

router = APIRouter(prefix="/api/chat", tags=["chat"])

@router.post("", response_model=schemas.ApiResponse, summary="AI聊天交互", description="与AI面试官进行聊天交互，获取AI回复")
async def chat_with_ai(request: schemas.ChatRequest, db: AsyncSession = Depends(get_db)):
    """
    与AI面试官进行聊天交互
    
    - **session_id**: 会话ID，必填，聊天所属的会话
    - **content**: 用户输入内容，必填，用户的发言或回答
    
    返回:
    - 成功: 200 OK，返回AI的回复内容
    - 失败: 404 Not Found，会话不存在或上下文丢失
    - 失败: 410 Gone，会话已过期
    """
    from datetime import datetime, timedelta, timezone
    from sqlalchemy import update
    from sqlalchemy.future import select
    from app.models import Session
    
    # 1. 检查会话是否存在并更新过期时间
    result = await db.execute(select(Session).where(Session.id == request.session_id))
    session = result.scalar_one_or_none()
    
    if not session:
        return {"code": 404, "message": "Session not found"}
    
    # 2. 检查会话是否过期
    if session.expires_at and session.expires_at < datetime.now(timezone.utc):
        return {"code": 410, "message": "Session expired"}
    
    # 3. 更新会话过期时间（延长1小时）
    new_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    await db.execute(
        update(Session)
        .where(Session.id == request.session_id)
        .values(expires_at=new_expires_at)
    )
    await db.commit()
    
    # 4. 记录用户发言
    await crud.add_message_to_session(db, request.session_id, "user", request.content)
    
    # 5. 获取完整上下文 (提纲+人设)
    context = await crud.get_session_context(db, request.session_id)
    if not context:
        return {"code": 404, "message": "Session context not found"}
        
    # 6. 召唤 AI (核心耗时操作)
    ai_reply_text = await get_ai_reply(context, request.content)
    
    # 7. 记录 AI 发言
    await crud.add_message_to_session(db, request.session_id, "ai", ai_reply_text)
    
    return {
        "code": 200,
        "message": "success",
        "data": {"reply": ai_reply_text}
    }