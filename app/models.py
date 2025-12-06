from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    role = Column(String, default="user")  # 用户角色，默认user，可选admin
    avatar_url = Column(String, nullable=True)  # 用户头像URL
    reset_password_token = Column(String, nullable=True)  # 密码重置令牌
    reset_password_expires = Column(DateTime(timezone=True), nullable=True)  # 密码重置令牌过期时间
    outlines = relationship("Outline", back_populates="creator")

class Outline(Base):
    __tablename__ = "outlines"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String, nullable=True)
    creator_id = Column(Integer, ForeignKey("users.id"), index=True)  # 添加索引
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    creator = relationship("User", back_populates="outlines")
    modules = relationship("Module", back_populates="outline", cascade="all, delete-orphan")

class Module(Base):
    __tablename__ = "modules"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    outline_id = Column(Integer, ForeignKey("outlines.id"), index=True)  # 添加索引
    outline = relationship("Outline", back_populates="modules")
    questions = relationship("Question", back_populates="module", cascade="all, delete-orphan")

class Question(Base):
    __tablename__ = "questions"
    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text)
    is_key_question = Column(Boolean, default=False, index=True)  # 添加索引，方便按关键问题筛选
    follow_up_directions = Column(JSONB, default=list) 
    module_id = Column(Integer, ForeignKey("modules.id"), index=True)  # 添加索引
    module = relationship("Module", back_populates="questions")

class AIConfig(Base):
    __tablename__ = "ai_configs"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)  # 添加索引，方便按名称查询
    role_settings = Column(JSONB, default=dict) 
    strategy = Column(JSONB, default=dict)
    outline_id = Column(Integer, ForeignKey("outlines.id", ondelete="CASCADE"), nullable=True, index=True, unique=True)  # 添加唯一约束，确保一个提纲只能有一个AI配置

class Project(Base):
    __tablename__ = "projects"
    id = Column(String, primary_key=True, index=True)
    outline_id = Column(Integer, ForeignKey("outlines.id", ondelete="CASCADE"), index=True)  # 添加索引
    ai_config_id = Column(Integer, ForeignKey("ai_configs.id", ondelete="SET NULL"), index=True)  # 添加索引
    status = Column(String, default="active", index=True)  # 添加索引，方便按状态筛选
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)  # 添加索引，方便按创建时间排序
    sessions = relationship("Session", back_populates="project", cascade="all, delete-orphan")

class Session(Base):
    __tablename__ = "sessions"
    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, ForeignKey("projects.id", ondelete="CASCADE"), index=True)  # 添加索引
    interviewee_info = Column(JSONB, default=dict)
    transcript = Column(JSONB, default=list) 
    start_time = Column(DateTime(timezone=True), server_default=func.now(), index=True)  # 添加索引，方便按开始时间排序
    end_time = Column(DateTime(timezone=True), nullable=True, index=True)  # 添加索引，方便按结束时间筛选
    expires_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)  # 添加索引，方便查询过期会话
    is_starred = Column(Boolean, default=False, index=True)  # 添加星标状态字段
    note = Column(Text, nullable=True)  # 添加备注字段
    project = relationship("Project", back_populates="sessions")