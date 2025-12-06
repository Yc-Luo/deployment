from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from app import schemas, crud, auth, models
from app.database import get_db
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=schemas.UserResponse, summary="用户注册", description="创建新用户账号，返回用户基本信息")
async def register(user: schemas.UserCreate, db: AsyncSession = Depends(get_db)):
    """
    注册新用户
    
    - **username**: 用户名，必须唯一
    - **email**: 邮箱地址，必须有效
    - **password**: 密码，建议包含大小写字母、数字和特殊字符
    
    返回:
    - 成功: 200 OK，返回用户基本信息
    - 失败: 400 Bad Request，用户名已被注册
    """
    db_user = await crud.get_user_by_username(db, username=user.username)
    # 验证密码长度
    if len(user.password.encode('utf-8')) > 72:
        raise HTTPException(
            status_code=400,
            detail="密码过长，请使用72字符以内的密码"
        )
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    return await crud.create_user(db=db, user=user)

@router.post("/login", summary="用户登录", description="使用用户名或邮箱登录，获取访问令牌")
async def login(user: schemas.UserLogin, db: AsyncSession = Depends(get_db)):
    """
    用户登录
    
    - **username**: 用户名（可选，与email二选一）
    - **email**: 邮箱地址（可选，与username二选一）
    - **password**: 登录密码
    
    返回:
    - 成功: 200 OK，返回访问令牌和用户信息
    - 失败: 401 Unauthorized，用户名或密码错误
    """
    # 根据提供的字段获取用户
    if user.username:
        db_user = await crud.get_user_by_username(db, username=user.username)
    elif user.email:
        db_user = await crud.get_user_by_email(db, email=user.email)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either username or email must be provided",
        )
    
    # 验证密码
    if not db_user or not auth.verify_password(user.password, db_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 生成 Token
    access_token = auth.create_access_token(data={"sub": db_user.username})
    
    return {
        "code": 200,
        "message": "Login successful",
        "data": {
            "access_token": access_token,
            "token_type": "bearer",
            "username": db_user.username,
            "user_id": db_user.id,
            "avatar_url": db_user.avatar_url
        }
    }

@router.post("/reset-password/request", summary="请求重置密码", description="发送密码重置邮件")
async def request_password_reset(request: schemas.PasswordResetRequest, db: AsyncSession = Depends(get_db)):
    """
    请求重置密码
    
    - **email**: 注册邮箱地址
    
    返回:
    - 成功: 200 OK，密码重置邮件已发送
    - 失败: 404 Not Found，用户不存在
    """
    # 检查用户是否存在
    user = await crud.get_user_by_email(db, email=request.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # 生成重置令牌
    reset_token = auth.generate_reset_token(data={"sub": user.email})
    expires_at = datetime.utcnow() + timedelta(minutes=auth.PASSWORD_RESET_EXPIRE_MINUTES)
    
    # 更新用户的重置令牌和过期时间
    await crud.update_user_reset_token(db, user, reset_token, expires_at)
    
    # 发送重置邮件（模拟实现）
    await auth.send_password_reset_email(user.email, reset_token)
    
    return {
        "code": 200,
        "message": "Password reset email sent",
        "data": None
    }

@router.post("/reset-password/verify", summary="验证重置令牌", description="验证密码重置令牌是否有效")
async def verify_password_reset(request: schemas.PasswordResetVerify, db: AsyncSession = Depends(get_db)):
    """
    验证重置令牌
    
    - **token**: 密码重置令牌
    
    返回:
    - 成功: 200 OK，令牌有效
    - 失败: 400 Bad Request，令牌无效或已过期
    """
    user = await auth.verify_reset_token(request.token, db)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    return {
        "code": 200,
        "message": "Reset token is valid",
        "data": {
            "email": user.email
        }
    }

@router.post("/reset-password", summary="设置新密码", description="使用重置令牌设置新密码")
async def reset_password(request: schemas.PasswordReset, db: AsyncSession = Depends(get_db)):
    """
    设置新密码
    
    - **token**: 密码重置令牌
    - **new_password**: 新密码
    
    返回:
    - 成功: 200 OK，密码已重置
    - 失败: 400 Bad Request，令牌无效或已过期
    """
    user = await auth.verify_reset_token(request.token, db)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # 更新用户密码
    await crud.update_user_password(db, user, request.new_password)
    
    return {
        "code": 200,
        "message": "Password reset successful",
        "data": None
    }

@router.post("/avatar", summary="上传用户头像", description="上传用户头像，支持常见图片格式")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    上传用户头像
    
    - **file**: 头像文件，支持JPG、PNG、GIF等常见图片格式
    
    返回:
    - 成功: 200 OK，头像上传成功，返回头像URL
    - 失败: 400 Bad Request，文件格式不支持
    - 失败: 401 Unauthorized，未授权访问
    """
    # 检查文件类型
    allowed_extensions = ["jpg", "jpeg", "png", "gif", "webp"]
    file_extension = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="File type not allowed. Please upload a JPG, PNG, GIF or WEBP image.")
    
    # 保存头像文件
    avatar_url = auth.save_user_avatar(file)
    
    # 更新用户头像
    await crud.update_user_avatar(db, current_user, avatar_url)
    
    return {
        "code": 200,
        "message": "Avatar uploaded successfully",
        "data": {
            "avatar_url": avatar_url
        }
    }
