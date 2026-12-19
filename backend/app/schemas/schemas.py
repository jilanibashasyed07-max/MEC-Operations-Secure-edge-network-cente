from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, IPvAnyAddress


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool
    model_config = {"from_attributes": True}


class Login(BaseModel):
    email: EmailStr
    password: str


class NodeCreate(BaseModel):
    name: str
    ip_address: str
    location: str
    bandwidth_mbps: float = Field(gt=0)
    processing_capacity: float = Field(gt=0)
    cpu_capacity: float = Field(default=100, gt=0)
    memory_capacity_mb: float = Field(default=32768, gt=0)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    enabled: bool = True


class NodeUpdate(BaseModel):
    name: Optional[str] = None
    ip_address: Optional[str] = None
    location: Optional[str] = None
    bandwidth_mbps: Optional[float] = None
    processing_capacity: Optional[float] = None
    cpu_capacity: Optional[float] = None
    memory_capacity_mb: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: Optional[str] = None
    enabled: Optional[bool] = None


class NodeOut(BaseModel):
    id: int
    name: str
    ip_address: str
    location: str
    cpu_utilization: float
    memory_utilization: float
    bandwidth_mbps: float
    latency_ms: float
    processing_capacity: float
    status: str
    enabled: bool
    cpu_capacity: float
    memory_capacity_mb: float
    latitude: Optional[float]
    longitude: Optional[float]
    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    task_type: str = "compute"
    priority: int = Field(default=2, ge=1, le=5)
    required_cpu: float = Field(gt=0, le=128)
    required_memory: float = Field(gt=0, le=1048576)
    required_bandwidth: float = Field(gt=0)
    required_memory_mb: Optional[float] = Field(default=None, gt=0)
    max_latency_ms: float = Field(default=100, gt=0, le=10000)
    task_size_mb: float = Field(default=1, gt=0)
    user_latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    user_longitude: Optional[float] = Field(default=None, ge=-180, le=180)


class TaskOut(BaseModel):
    id: int
    title: str
    task_type: str
    priority: int
    required_cpu: float
    required_memory: float
    required_bandwidth: float
    status: str
    created_at: datetime
    required_memory_mb: float
    max_latency_ms: float
    task_size_mb: float
    user_latitude: Optional[float]
    user_longitude: Optional[float]
    model_config = {"from_attributes": True}


class AllocationOut(BaseModel):
    id: int
    task_id: int
    node_id: Optional[int]
    score: float
    estimated_latency: float
    reason: str
    status: str
    created_at: datetime
    model_config = {"from_attributes": True}


class BlockIP(BaseModel):
    ip_address: IPvAnyAddress
    reason: str = "Suspicious activity"


class AIRequest(BaseModel):
    prompt: str = Field(min_length=2, max_length=2000)
    report_type: str = "network-analysis"


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class RoleUpdate(BaseModel):
    role: str = Field(pattern="^(admin|user)$")


class AdminAccountCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(pattern="^(admin|user)$")


class AccountUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[str] = Field(default=None, pattern="^(admin|user)$")
    is_active: Optional[bool] = None


class SettingUpdate(BaseModel):
    key: str = Field(min_length=1, max_length=100)
    value: str = Field(max_length=2000)


class AdminConfiguration(BaseModel):
    registration_enabled: bool = True
    access_token_minutes: int = Field(default=480, ge=5, le=1440)
    latency_warning_ms: float = Field(default=50, gt=0, le=10000)
    packet_loss_warning_percent: float = Field(default=2, ge=0, le=100)
    password_min_length: int = Field(default=8, ge=8, le=64)


class UserPreferencesUpdate(BaseModel):
    notifications_enabled: Optional[bool] = None
    security_alerts: Optional[bool] = None
    appearance: Optional[Literal["pastel", "high-contrast"]] = None
    compact_layout: Optional[bool] = None


class UserPreferencesOut(BaseModel):
    user_id: int
    notifications_enabled: bool = True
    security_alerts: bool = True
    appearance: Literal["pastel", "high-contrast"] = "pastel"
    compact_layout: bool = False
    model_config = {"from_attributes": True}


class TaskPriorityUpdate(BaseModel):
    priority: int = Field(ge=1, le=5)


class TaskStatusUpdate(BaseModel):
    status: str = Field(pattern="^(PENDING|ASSIGNED|PROCESSING|COMPLETED|FAILED|WAITING)$")


class FailoverRetry(BaseModel):
    task_id: int


class SimulatorRequest(BaseModel):
    name: str = Field(default="What-if experiment", max_length=150)
    scenario: str = Field(pattern="^(node_failure|high_cpu|memory_overload|network_congestion|increased_traffic|add_node|multiple_failures)$")
    node_count: int = Field(default=3, ge=1, le=50)
    task_count: int = Field(default=20, ge=1, le=500)
    cpu_utilization: float = Field(default=50, ge=0, le=100)
    memory_utilization: float = Field(default=50, ge=0, le=100)
    network_latency_ms: float = Field(default=20, ge=1, le=2000)
    bandwidth_mbps: float = Field(default=1000, ge=1, le=100000)
    traffic_intensity: float = Field(default=1, ge=0.1, le=10)
    simulation_duration: int = Field(default=30, ge=1, le=3600)
    failed_node_ids: list[int] = Field(default_factory=list, max_length=50)
    add_node: bool = False


class BenchmarkRequest(BaseModel):
    name: str = Field(default="Allocation benchmark", max_length=150)
    task_count: int = Field(default=50, ge=1, le=1000)
    node_count: int = Field(default=5, ge=1, le=50)
    seed: int = Field(default=42, ge=0, le=2147483647)
