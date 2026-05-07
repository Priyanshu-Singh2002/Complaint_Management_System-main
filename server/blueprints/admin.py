"""Admin dashboard, processing queue, analytics."""
from functools import wraps

from flask import Blueprint, abort, current_app, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required

from extensions import db
from models import Complaint, User

bp = Blueprint("admin", __name__, url_prefix="/admin")


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not current_user.is_authenticated or not current_user.is_admin:
            abort(403)
        return view(*args, **kwargs)

    return wrapped


def _rebuild_pending_queues() -> None:
    pending = Complaint.query.filter_by(status="Pending").order_by(Complaint.created_at).all()
    current_app.queue_manager.rebuild_from_pending(pending)


@bp.route("/dashboard")
@login_required
@admin_required
def dashboard():
    total = Complaint.query.count()
    pending_n = Complaint.query.filter_by(status="Pending").count()
    in_progress_n = Complaint.query.filter_by(status="In Progress").count()
    resolved_n = Complaint.query.filter_by(status="Resolved").count()
    recent = current_app.queue_manager.recent_history(30)
    return render_template(
        "admin_dashboard.html",
        total=total,
        pending_n=pending_n,
        in_progress_n=in_progress_n,
        resolved_n=resolved_n,
        recent_history=recent,
    )

@bp.route("/stats")
@login_required
@admin_required
def stats():
    total_complaints = Complaint.query.count()
    total_users = User.query.count()

    resolved = Complaint.query.filter_by(status="Resolved").count()
    pending = Complaint.query.filter(Complaint.status != "Resolved").count()

    return {
        "total_complaints": total_complaints,
        "total_users": total_users,
        "resolved": resolved,
        "pending": pending,
    }

@bp.route("/complaints")
@login_required
@admin_required
def complaints():
    priority = request.args.get("priority", "").strip()
    q = Complaint.query.join(User).order_by(Complaint.created_at.desc())
    if priority in ("High", "Medium", "Low"):
        q = q.filter(Complaint.priority == priority)
    rows = q.all()
    return render_template(
        "admin_complaints.html",
        complaints=rows,
        filter_priority=priority or None,
    )


@bp.route("/complaints/process-next", methods=["POST"])
@login_required
@admin_required
def process_next():
    cid = current_app.queue_manager.dequeue_next()
    if cid is None:
        flash("No pending complaints in the processing queues.", "info")
        return redirect(url_for("admin.complaints"))
    c = db.session.get(Complaint, cid)
    if c is None or c.status != "Pending":
        _rebuild_pending_queues()
        flash("Queue was out of sync; try again.", "warning")
        return redirect(url_for("admin.complaints"))
    c.status = "In Progress"
    db.session.commit()
    current_app.queue_manager.push_history(
        complaint_id=c.id,
        action="processing_started",
        detail="Taken from priority/FIFO queue",
        user_id=current_user.id,
    )
    flash(f"Complaint #{c.id} is now In Progress.", "success")
    return redirect(url_for("admin.complaints"))


@bp.route("/complaints/<int:complaint_id>/status", methods=["POST"])
@login_required
@admin_required
def update_status(complaint_id: int):
    new_status = request.form.get("status", "").strip()
    if new_status not in ("Pending", "In Progress", "Resolved"):
        flash("Invalid status.", "danger")
        return redirect(url_for("admin.complaints"))
    c = db.session.get(Complaint, complaint_id)
    if c is None:
        flash("Complaint not found.", "danger")
        return redirect(url_for("admin.complaints"))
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
    flash("Status updated.", "success")
    return redirect(url_for("admin.complaints"))

