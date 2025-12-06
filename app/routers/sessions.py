# app/routers/sessions.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app import schemas, crud
from app.database import get_db

router = APIRouter(
    prefix="/api/sessions",
    tags=["sessions"],
)

@router.post("", response_model=schemas.ApiResponse, summary="创建会话", description="创建新的面试会话，关联到指定项目")
async def start_new_session(session: schemas.SessionCreate, db: AsyncSession = Depends(get_db)):
    """
    创建新的面试会话
    
    - **project_id**: 项目ID，必填，会话关联的项目
    - **interviewee_info**: 被面试者信息，可选，包含姓名、邮箱等
    
    返回:
    - 成功: 200 OK，返回创建的会话ID和项目ID
    - 失败: 404 Not Found，项目不存在
    """
    # 1. 检查项目是否存在 (可选优化)
    project = await crud.get_project(db, session.project_id)
    if not project:
        return {"code": 404, "message": "Project not found"}
        
    # 2. 创建新会话
    new_session = await crud.create_session(db, session)
    
    return {
        "code": 200,
        "message": "Session started",
        "data": {
            "session_id": new_session.id,
            "project_id": new_session.project_id
        }
    }

@router.get("", response_model=schemas.ApiResponse, summary="获取会话列表", description="获取面试会话列表，支持按项目ID过滤")
async def read_sessions(project_id: str = None, db: AsyncSession = Depends(get_db)):
    """
    获取面试会话列表
    
    - **project_id**: 项目ID，可选，用于过滤关联的会话
    
    返回:
    - 成功: 200 OK，返回会话列表
    """
    # 获取会话列表，支持按项目ID过滤
    from sqlalchemy.future import select
    from app.models import Session
    
    query = select(Session)
    if project_id:
        query = query.where(Session.project_id == project_id)
    
    result = await db.execute(query)
    sessions = result.scalars().all()
    
    # 手动将模型对象转换为字典，确保Pydantic可以序列化
    sessions_dict = [
        {
            "id": session.id,
            "project_id": session.project_id,
            "interviewee_info": session.interviewee_info,
            "transcript": session.transcript,
            "start_time": session.start_time,
            "is_starred": session.is_starred,
            "note": session.note,
            "created_at": session.start_time  # 为了兼容前端，添加created_at字段
        }
        for session in sessions
    ]
    
    return {
        "code": 200,
        "message": "success",
        "data": sessions_dict
    }

@router.get("/stats", response_model=schemas.ApiResponse, summary="获取会话统计", description="获取会话统计信息")
async def get_session_stats(db: AsyncSession = Depends(get_db)):
    """
    获取会话统计信息
    
    返回:
    - 成功: 200 OK，返回会话统计数据
    """
    from sqlalchemy.future import select
    from sqlalchemy import func
    from app.models import Session
    
    # 查询会话总数
    result = await db.execute(select(func.count(Session.id)))
    total = result.scalar() or 0
    
    return {
        "code": 200,
        "message": "success",
        "data": {
            "total": total
        }
    }

@router.put("/{id}/star", response_model=schemas.ApiResponse, summary="更新会话星标状态", description="更新会话的星标状态")
async def update_session_star(id: str, request: schemas.StarRequest, db: AsyncSession = Depends(get_db)):
    """
    更新会话的星标状态
    
    - **id**: 会话ID，必填，要更新的会话
    - **is_starred**: 星标状态，必填，True表示星标，False表示取消星标
    
    返回:
    - 成功: 200 OK，返回更新后的星标状态
    - 失败: 404 Not Found，会话不存在
    """
    from sqlalchemy.future import select
    from sqlalchemy import update
    from app.models import Session
    
    # 检查会话是否存在
    result = await db.execute(select(Session).where(Session.id == id))
    session = result.scalar_one_or_none()
    
    if not session:
        return {"code": 404, "message": "Session not found"}
    
    # 更新星标状态
    await db.execute(
        update(Session)
        .where(Session.id == id)
        .values(is_starred=request.is_starred)
    )
    await db.commit()
    
    return {
        "code": 200,
        "message": "Star status updated",
        "data": {"is_starred": request.is_starred}
    }

@router.put("/{id}/note", response_model=schemas.ApiResponse, summary="更新会话备注", description="更新会话的备注内容")
async def update_session_note(id: str, request: schemas.NoteRequest, db: AsyncSession = Depends(get_db)):
    """
    更新会话的备注内容
    
    - **id**: 会话ID，必填，要更新的会话
    - **note**: 备注内容，必填，会话的备注
    
    返回:
    - 成功: 200 OK，返回更新后的备注
    - 失败: 404 Not Found，会话不存在
    """
    from sqlalchemy.future import select
    from sqlalchemy import update
    from app.models import Session
    
    # 检查会话是否存在
    result = await db.execute(select(Session).where(Session.id == id))
    session = result.scalar_one_or_none()
    
    if not session:
        return {"code": 404, "message": "Session not found"}
    
    # 更新备注
    await db.execute(
        update(Session)
        .where(Session.id == id)
        .values(note=request.note)
    )
    await db.commit()
    
    return {
        "code": 200,
        "message": "Note updated",
        "data": {"note": request.note}
    }

@router.get("/{id}", response_model=schemas.ApiResponse, summary="获取单个会话详情", description="获取单个会话的详细信息")
async def get_session_detail(id: str, db: AsyncSession = Depends(get_db)):
    """
    获取单个会话的详细信息
    
    - **id**: 会话ID，必填，要获取的会话
    
    返回:
    - 成功: 200 OK，返回会话详情
    - 失败: 404 Not Found，会话不存在
    """
    from sqlalchemy.future import select
    from app.models import Session
    
    # 查询单个会话
    result = await db.execute(select(Session).where(Session.id == id))
    session = result.scalar_one_or_none()
    
    if not session:
        return {"code": 404, "message": "Session not found"}
    
    # 构造返回数据
    session_dict = {
        "id": session.id,
        "project_id": session.project_id,
        "interviewee_info": session.interviewee_info,
        "transcript": session.transcript,
        "start_time": session.start_time,
        "end_time": session.end_time,
        "is_starred": session.is_starred,
        "note": session.note,
        "created_at": session.start_time
    }
    
    return {
        "code": 200,
        "message": "success",
        "data": session_dict
    }

@router.delete("/{id}", response_model=schemas.ApiResponse, summary="删除单个会话", description="根据ID删除单个会话")
async def delete_session(id: str, db: AsyncSession = Depends(get_db)):
    """
    根据ID删除单个会话
    
    - **id**: 会话ID，必填，要删除的会话
    
    返回:
    - 成功: 200 OK，返回删除结果
    - 失败: 404 Not Found，会话不存在
    """
    from sqlalchemy.future import select
    from sqlalchemy import delete
    from app.models import Session
    
    # 检查会话是否存在
    result = await db.execute(select(Session).where(Session.id == id))
    session = result.scalar_one_or_none()
    
    if not session:
        return {"code": 404, "message": "Session not found"}
    
    # 删除会话
    await db.execute(delete(Session).where(Session.id == id))
    await db.commit()
    
    return {
        "code": 200,
        "message": "Session deleted successfully",
        "data": {"id": id}
    }

@router.delete("/batch", response_model=schemas.ApiResponse, summary="批量删除会话", description="根据ID列表批量删除会话")
async def delete_sessions_batch(request: dict, db: AsyncSession = Depends(get_db)):
    """
    根据ID列表批量删除会话
    
    - **ids**: 会话ID列表，必填，要删除的会话ID列表
    
    返回:
    - 成功: 200 OK，返回删除结果
    """
    from sqlalchemy import delete
    from app.models import Session
    
    ids = request.get("ids", [])
    if not ids:
        return {"code": 400, "message": "No session IDs provided"}
    
    # 批量删除会话
    await db.execute(delete(Session).where(Session.id.in_(ids)))
    await db.commit()
    
    return {
        "code": 200,
        "message": f"Successfully deleted {len(ids)} sessions",
        "data": {"deleted_count": len(ids)}
    }

    