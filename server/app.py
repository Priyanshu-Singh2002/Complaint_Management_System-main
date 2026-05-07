import click
from flask import Flask, jsonify, request
from flask_cors import CORS

from config import Config
from db_bootstrap import ensure_mysql_database
from extensions import db, login_manager
from models import Complaint, User
from queue_manager import QueueManager


def sync_pending_queues(app: Flask) -> None:
    """Reload in-memory queues from pending rows in the database."""
    pending = (
        Complaint.query.filter_by(status="Pending").order_by(Complaint.created_at).all()
    )
    app.queue_manager.rebuild_from_pending(pending)


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    login_manager.init_app(app)
    app.queue_manager = QueueManager()

    # Enable CORS for the JSON API when a separate frontend is used.
    # If FRONTEND_ORIGIN is empty, CORS is not enabled (recommended when using a dev proxy).
    frontend_origin = (app.config.get("FRONTEND_ORIGIN") or "").strip()
    if frontend_origin:
        CORS(
            app,
            resources={r"/api/*": {"origins": [frontend_origin]}},
            supports_credentials=True,
        )

    @login_manager.user_loader
    def load_user(user_id: str):
        return db.session.get(User, int(user_id))

    @login_manager.unauthorized_handler
    def unauthorized():
        # For API calls return JSON; for HTML routes keep default redirect behavior.
        if request.path.startswith("/api/"):
            return jsonify({"error": "unauthorized"}), 401
        return login_manager.unauthorized()

    from blueprints.admin import bp as admin_bp
    from blueprints.auth import bp as auth_bp
    from blueprints.api import bp as api_bp
    from blueprints.user import bp as user_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(user_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(api_bp)

    with app.app_context():
        uri = app.config["SQLALCHEMY_DATABASE_URI"]
        ensure_mysql_database(uri)
        db.create_all()
        sync_pending_queues(app)

    @app.cli.command("init-db")
    @click.option(
        "--drop",
        is_flag=True,
        help="Drop all tables first (destructive). Implies confirmation.",
    )
    def init_db_command(drop: bool):
        """Create tables. For MySQL, creates the database from DATABASE_URI if missing."""
        with app.app_context():
            uri = app.config["SQLALCHEMY_DATABASE_URI"]
            if drop:
                click.confirm(
                    "This deletes ALL tables in the configured database. Continue?",
                    abort=True,
                )
                db.drop_all()
            ensure_mysql_database(uri)
            db.create_all()
            sync_pending_queues(app)
        click.echo("Database initialized.")

    @app.cli.command("create-admin")
    @click.option("--email", required=True, help="Admin login email")
    @click.option("--password", required=True, help="Admin password")
    @click.option("--name", default="Administrator", help="Display name")
    def create_admin_command(email: str, password: str, name: str):
        """Create an admin user (role=admin)."""
        email_l = email.strip().lower()
        if User.query.filter_by(email=email_l).first():
            click.echo("User with that email already exists.")
            return
        u = User(name=name, email=email_l, role="admin")
        u.set_password(password)
        db.session.add(u)
        db.session.commit()
        click.echo(f"Admin created: {email_l}")

    @app.cli.command("delete-admin")
    @click.option("--email", required=True, help="Admin email to delete")
    def delete_admin_command(email: str):
        """Delete admin user"""
        email_l = email.strip().lower()

        user = User.query.filter_by(email=email_l, role="admin").first()

        if not user:
            click.echo("Admin not found.")
            return

        db.session.delete(user)
        db.session.commit()

        click.echo(f"Admin deleted: {email_l}")


    @app.route("/api/admin/stats")
    def get_stats():
        complaints = Complaint.query.all()
        users = User.query.all()

        resolved = len([c for c in complaints if c.status == "Resolved"])
        pending = len([c for c in complaints if c.status != "Resolved"])

        return jsonify({
            "resolved": resolved,
            "pending": pending,
            "total_users": len(users),
            "total_complaints": len(complaints)
        })
    
    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)



# flask create-admin --email admin@example.com --password 123456 --name "Admin"