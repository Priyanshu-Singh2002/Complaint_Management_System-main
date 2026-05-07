import { Link, useHistory, useLocation } from "react-router-dom";

export default function Navbar({ isLoggedIn, onLogout, userRole, userEmail, userInfo }) {
  const history = useHistory();
  const location = useLocation();

  const getActiveClass = (path) => (location.pathname === path ? "active" : "");

  return (
    <nav
      className="navbar navbar-expand-lg navbar-dark"
      style={{
        backgroundColor: "#0b1f4d",
        boxShadow: "0 4px 10px rgba(0,0,0,0.2)",
        padding: "12px 20px",
        position: "sticky",
        top: "0",
        zIndex: "1000",
      }}
    >
      <div className="container-fluid">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <span className="fw-bold" style={{ marginLeft: "20px" }}>
            Smart Complaints
          </span>
        </Link>

        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse justify-content-end" id="navbarNav">
          {isLoggedIn ? (
            <ul className="navbar-nav mb-2 mb-lg-0 align-items-center">
              <li className="nav-item me-3">
                <Link className={`nav-link ${getActiveClass("/")}`} to="/">
                  Home
                </Link>
              </li>

              {userRole === "admin" ? (
                <li className="nav-item me-3">
                  <Link className={`nav-link ${getActiveClass("/admin/dashboard")}`} to="/admin/dashboard">
                    Dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li className="nav-item me-3">
                    <Link className={`nav-link ${getActiveClass("/my-complaints")}`} to="/my-complaints">
                      My Complaints
                    </Link>
                  </li>
                  <li className="nav-item me-3">
                    <Link className={`nav-link ${getActiveClass("/complaints/new")}`} to="/complaints/new">
                      Submit Complaint
                    </Link>
                  </li>
                </>
              )}

              <li className="nav-item me-3">
                <div className="d-flex align-items-center">
                  <div className="text-white">
                    <div className="small fw-bold">{userInfo?.name || "User"}</div>
                    <div className="small opacity-75">{userRole?.toUpperCase()}</div>
                  </div>
                </div>
              </li>

              <li className="nav-item me-3">
                <div className="text-white">
                  <div className="small">{userEmail}</div>
                </div>
              </li>

              <li className="nav-item">
                <button className="btn btn-warning" onClick={onLogout}>
                  Logout
                </button>
              </li>
            </ul>
          ) : (
            <ul className="navbar-nav mb-2 mb-lg-0 align-items-center">
              <li className="nav-item me-2">
                <button className="btn btn-outline-light" onClick={() => history.push("/login")}>
                  Login
                </button>
              </li>
              <li className="nav-item">
                <button className="btn btn-warning" onClick={() => history.push("/register")}>
                  Register
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>
    </nav>
  );
}

 