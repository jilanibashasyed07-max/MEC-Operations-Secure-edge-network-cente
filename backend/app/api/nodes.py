from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import EdgeNode, AuditLog
from app.schemas.schemas import NodeCreate, NodeUpdate, NodeOut
from app.api.auth import get_current_user, require_admin
from app.services.failover import failover_for_node

router = APIRouter(prefix="/api/nodes", tags=["nodes"])


@router.get("", response_model=list[NodeOut])
def list_nodes(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(EdgeNode).order_by(EdgeNode.id).all()


@router.post("", response_model=NodeOut, status_code=201)
def create_node(payload: NodeCreate, db: Session = Depends(get_db), user=Depends(require_admin)):
    if db.query(EdgeNode).filter(EdgeNode.name == payload.name).first():
        raise HTTPException(409, "Node name already exists")
    node = EdgeNode(**payload.model_dump())
    db.add(node)
    db.commit()
    db.refresh(node)
    db.add(AuditLog(user_id=user.id, action="node.created", details=f"Created node {node.name}"))
    db.commit()
    return node


@router.get("/{node_id}", response_model=NodeOut)
def get_node(node_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    node = db.get(EdgeNode, node_id)
    if not node:
        raise HTTPException(404, "Node not found")
    return node


@router.put("/{node_id}", response_model=NodeOut)
def update_node(node_id: int, payload: NodeUpdate, db: Session = Depends(get_db), user=Depends(require_admin)):
    node = db.get(EdgeNode, node_id)
    if not node:
        raise HTTPException(404, "Node not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(node, key, value)
    failover_triggered = not node.enabled or node.status.lower() in ("offline", "failed")
    db.commit()
    if failover_triggered:
        db.refresh(node)
        failover_for_node(db, node, "Edge node disabled or offline")
    db.refresh(node)
    db.add(AuditLog(user_id=user.id, action="node.updated", details=f"Updated node {node.name}"))
    db.commit()
    return node


@router.delete("/{node_id}", status_code=204)
def delete_node(node_id: int, db: Session = Depends(get_db), user=Depends(require_admin)):
    node = db.get(EdgeNode, node_id)
    if not node:
        raise HTTPException(404, "Node not found")
    db.delete(node)
    db.commit()
    db.add(AuditLog(user_id=user.id, action="node.deleted", details=f"Deleted node {node.name}"))
    db.commit()

