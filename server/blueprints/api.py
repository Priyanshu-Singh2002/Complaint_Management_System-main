"""JSON API for a separate client frontend (SPA)."""

from __future__ import annotations

from functools import wraps

from flask import Blueprint, current_app, jsonify, request
from flask_login import current_user, login_required, login_user, logout_user

from extensions import db
from models import Complaint, User

bp = Blueprint("api", __name__, url_prefix="/api")


def _iso(dt):
    if dt is None:
        return None
    # Stored as naive UTC in this app; expose as ISO string.
    return dt.isoformat()


def _user_dict(u: User):
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "role": u.role,
        "created_at": _iso(u.created_at),
    }


def _complaint_dict(c: Complaint):
    return {
        "id": c.id,
        "user_id": c.user_id,
        "title": c.title,
        "description": c.description,
        "priority": c.priority,
        "status": c.status,
        "created_at": _iso(c.created_at),
        "updated_at": _iso(c.updated_at),
    }


def admin_required_json(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not current_user.is_authenticated:
            return jsonify({"error": "unauthorized"}), 401
        if not current_user.is_admin:
            return jsonify({"error": "forbidden"}), 403
        return view(*args, **kwargs)

    return wrapped


def _rebuild_pending_queues() -> None:
    pending = Complaint.query.filter_by(status="Pending").order_by(Complaint.created_at).all()
    current_app.queue_manager.rebuild_from_pending(pending)


@bp.get("/health")
def health():
    return jsonify({"ok": True})


@bp.post("/auth/register")
def api_register():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip()
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "missing_fields"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "email_already_registered"}), 409

    user = User(name=name, email=email, role="user")
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return jsonify({"user": _user_dict(user)}), 201


@bp.post("/auth/login")
def api_login():
    payload = request.get_json(silent=True) or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""

    user = User.query.filter_by(email=email).first()
    if user is None or not user.check_password(password):
        return jsonify({"error": "invalid_credentials"}), 401

    login_user(user)
    return jsonify({"user": _user_dict(user)})


@bp.post("/auth/logout")
def api_logout():
    logout_user()
    return jsonify({"ok": True})


@bp.get("/me")
@login_required
def api_me():
    return jsonify({"user": _user_dict(current_user)})


@bp.get("/complaints")
@login_required
def api_list_complaints():
    if current_user.is_admin:
        return jsonify({"error": "forbidden"}), 403

    rows = (
        Complaint.query.filter_by(user_id=current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    return jsonify({"complaints": [_complaint_dict(c) for c in rows]})


@bp.post("/complaints")
@login_required
def api_create_complaint():
    if current_user.is_admin:
        return jsonify({"error": "forbidden"}), 403

    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    description = (payload.get("description") or "").strip()
    priority = payload.get("priority") or "Medium"
    if priority not in ("High", "Medium", "Low"):
        priority = "Medium"

    if not title or not description:
        return jsonify({"error": "missing_fields"}), 400

    c = Complaint(
        user_id=current_user.id,
        title=title,
        description=description,
        priority=priority,
        status="Pending",
    )
    db.session.add(c)
    db.session.commit()

    _rebuild_pending_queues()
    current_app.queue_manager.push_history(
        complaint_id=c.id,
        action="submitted",
        detail=f"Priority {priority}",
        user_id=current_user.id,
    )

    return jsonify({"complaint": _complaint_dict(c)}), 201


@bp.get("/admin/complaints")
@login_required
@admin_required_json
def api_admin_list_complaints():
    priority = (request.args.get("priority") or "").strip()
    q = Complaint.query.join(User).order_by(Complaint.created_at.desc())
    if priority in ("High", "Medium", "Low"):
        q = q.filter(Complaint.priority == priority)
    rows = q.all()
    return jsonify({"complaints": [_complaint_dict(c) for c in rows]})


@bp.post("/admin/complaints/process-next")
@login_required
@admin_required_json
def api_admin_process_next():
    cid = current_app.queue_manager.dequeue_next()
    if cid is None:
        return jsonify({"error": "no_pending_complaints"}), 409

    c = db.session.get(Complaint, cid)
    if c is None or c.status != "Pending":
        _rebuild_pending_queues()
        return jsonify({"error": "queue_out_of_sync"}), 409

    c.status = "In Progress"
    db.session.commit()

    current_app.queue_manager.push_history(
        complaint_id=c.id,
        action="processing_started",
        detail="Taken from priority/FIFO queue",
        user_id=current_user.id,
    )
    return jsonify({"complaint": _complaint_dict(c)})


@bp.patch("/admin/complaints/<int:complaint_id>/status")
@login_required
@admin_required_json
def api_admin_update_status(complaint_id: int):
    payload = request.get_json(silent=True) or {}
    new_status = (payload.get("status") or "").strip()
    if new_status not in ("Pending", "In Progress", "Resolved"):
        return jsonify({"error": "invalid_status"}), 400

    c = db.session.get(Complaint, complaint_id)
    if c is None:
        return jsonify({"error": "not_found"}), 404

    old = c.status
    c.status = new_status
    db.session.commit()

    _rebuild_pending_queues()
    current_app.queue_manager.push_history(
        complaint_id=c.id,
        action="status_changed",
        detail=f"{old} → {new_status}",
        user_id=current_user.id,
    )
    return jsonify({"complaint": _complaint_dict(c)})

