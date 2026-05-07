import React, { useState } from "react";
import { useHistory } from "react-router-dom";
import { login as apiLogin } from "../../api/auth";

const Login = ({ onLoginSuccess }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const history = useHistory();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const user = await apiLogin({ email, password });
            onLoginSuccess?.(user, history);
        } catch (err) {
            setError(err.response?.data?.error || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
            <div className="card shadow p-4" style={{ minWidth: 350, maxWidth: 400 }}>
                <h2 className="mb-4 text-center" style={{ color: "var(--primary-blue)" }}>Login</h2>
                {error && <div className="alert alert-danger">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            className="form-control"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-control"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary w-100 mb-2" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                    <button type="button" className="btn btn-link w-100" onClick={() => history.push("/register")}>
                        Don't have an account? Register
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;