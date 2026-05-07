"""End-user dashboard and complaints."""
from flask import Blueprint, current_app, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required

from extensions import db
from models import Complaint

bp = Blueprint("user", __name__)


def _rebuild_pending_queues() -> None:
    pending = Complaint.query.filter_by(status="Pending").order_by(Complaint.created_at).all()
    current_app.queue_manager.rebuild_from_pending(pending)


@bp.route("/")
def index():
    if current_user.is_authenticated:
        if current_user.is_admin:
            return redirect(url_for("admin.dashboard"))
        return redirect(url_for("user.dashboard"))
    return redirect(url_for("auth.login"))


@bp.route("/dashboard")
@login_required
def dashboard():
    if current_user.is_admin:
        return redirect(url_for("admin.dashboard"))
    complaints = (
        Complaint.query.filter_by(user_id=current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    return render_template("dashboard.html", complaints=complaints)


@bp.route("/submit-complaint", methods=["GET", "POST"])
@login_required
def submit_complaint():
    if current_user.is_admin:
        return redirect(url_for("admin.dashboard"))
    if request.method == "POST":
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        priority = request.form.get("priority", "Medium")
        if priority not in ("High", "Medium", "Low"):
            priority = "Medium"
        if not title or not description:
            flash("Title and description are required.", "danger")
            return render_template("submit_complaint.html")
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
        flash("Complaint submitted successfully.", "success")
        return redirect(url_for("user.dashboard"))
    return render_template("submit_complaint.html")


@bp.route("/my-complaints")
@login_required
def my_complaints():
    if current_user.is_admin:
        return redirect(url_for("admin.complaints"))
    return redirect(url_for("user.dashboard"))

