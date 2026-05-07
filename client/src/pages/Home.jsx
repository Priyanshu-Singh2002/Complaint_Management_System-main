import { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import client from "../api/client";

const Home = ({ userEmail, userRole }) => {
  const history = useHistory();
  const [stats, setStats] = useState({
    resolved: 0,
    users: 0,
    responseTime: 24,
  });

  useEffect(() => {
  const fetchStats = async () => {
    try {
      const res = await client.get("/admin/stats");

      setStats({
        resolved: res.data.resolved,
        users: res.data.total_users,
        responseTime: 24,
      });

    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  fetchStats();
}, []);

  return (
    <div>
      <div
        className="hero-section text-white py-5"
        style={{
          background: "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)",
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
        }}
      >
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <h1 className="display-4 fw-bold mb-4">Complaint Management System</h1>
              <h3 className="mb-4" style={{ color: "#FFD700" }}>
                Graphic Era University
              </h3>
              <p className="lead mb-4" style={{color:'white'}}>
                Empowering students and administrators with a transparent and efficient complaint
                management system.
              </p>

              {!userEmail ? (
                <div className="d-flex gap-3">
                  <button className="btn btn-warning btn-lg px-4" onClick={() => history.push("/login")}>
                    Login
                  </button>
                  <button className="btn btn-outline-light btn-lg px-4" onClick={() => history.push("/register")}>
                    Register
                  </button>
                </div>
              ) : (
                <div className="alert alert-success d-inline-block">
                  Welcome back, <strong>{userEmail}</strong> ({userRole})
                </div>
              )}
            </div>

            <div className="col-lg-6 text-center">
              <i className="fas fa-university" style={{ fontSize: "12rem", opacity: 0.3 }}></i>
            </div>
          </div>
        </div>
      </div>

      {userEmail && (
        <div className="container py-4">
          <div className="card shadow-lg border-0">
            <div className="card-body text-center p-4">
              <h4 className="mb-4" style={{ color: "var(--primary-blue)" }}>
                Quick Actions
              </h4>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                {userRole !== "admin" && (
                  <>
                    <button className="btn btn-primary btn-lg" onClick={() => history.push("/complaints/new")}>
                      Submit Complaint
                    </button>
                    <button className="btn btn-info btn-lg" onClick={() => history.push("/my-complaints")}>
                      My Complaints
                    </button>
                  </>
                )}
                {userRole === "admin" && (
                  <button className="btn btn-primary btn-lg" onClick={() => history.push("/admin/dashboard")}>
                    Admin Dashboard
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-light py-5">
        <div className="container">
          <div className="row text-center">
            <div className="col-md-4 mb-4">
              <div className="card border-0 bg-primary text-white">
                <div className="card-body p-4">
                  <h3 className="display-4 fw-bold">{stats.resolved}+</h3>
                  <p className="lead">Complaints Resolved</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 mb-4">
              <div className="card border-0 bg-success text-white">
                <div className="card-body p-4">
                  <h3 className="display-4 fw-bold">{stats.users}+</h3>
                  <p className="lead">Total Users</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 mb-4">
              <div className="card border-0 bg-warning text-white">
                <div className="card-body p-4">
                  <h3 className="display-4 fw-bold">{stats.responseTime}h</h3>
                  <p className="lead">Average Response Time</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;