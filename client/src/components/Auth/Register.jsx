import React, { useState } from "react";
import { useHistory } from "react-router-dom";
import { register as apiRegister } from "../../api/auth";

const Register = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const history = useHistory();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        
        if (!name.trim() || !email.trim() || !password.trim()) {
            setError("All fields are required");
            return;
        }

        setLoading(true);
        try {
            await apiRegister({ email: email.trim(), password, name: name.trim() });
            setSuccess("Account created. Please login.");
            history.push("/login");
        } catch (err) {
            setError(err.response?.data?.error || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
            <div className="card shadow p-4" style={{ minWidth: 350, maxWidth: 400 }}>
                <h2 className="mb-4 text-center" style={{ color: "var(--primary-blue)" }}>Register</h2>
                {error && <div className="alert alert-danger">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}
                <form onSubmit={handleSubmit} autoComplete="off">
                    <div className="mb-3">
                        <label className="form-label">Full Name</label>
                        <input
                            type="text"
                            className="form-control"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="name"
                            placeholder="Enter your full name"
                            required
                        />
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-control"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            placeholder="Enter your email address"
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
                            autoComplete="new-password"
                            placeholder="Create a password"
                            minLength="6"
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary w-100 mb-2" disabled={loading}>
                        {loading ? "Registering..." : "Register"}
                    </button>
                    <button type="button" className="btn btn-link w-100" onClick={() => history.push("/login")}>
                        Already have an account? Login
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Register;
