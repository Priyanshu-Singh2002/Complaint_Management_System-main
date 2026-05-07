import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Route, Switch, Redirect } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import ComplaintForm from "./components/Complaint/ComplaintForm";
import MyComplaints from "./pages/MyComplaints";
import AdminDashboard from "./pages/AdminDashboard";
import { logout as apiLogout, me as apiMe } from "./api/auth";

const App = () => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [userInfo, setUserInfo] = useState(null);
    const [authReady, setAuthReady] = useState(false);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const u = await apiMe();
                if (!mounted) return;
                setIsLoggedIn(true);
                setUserRole(u.role);
                setUserEmail(u.role === "admin" ? "Admin" : u.email);
                setUserInfo(u);
            } catch {
                if (!mounted) return;
                setIsLoggedIn(false);
                setUserRole("");
                setUserEmail("");
                setUserInfo(null);
            } finally {
                if (mounted) setAuthReady(true);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const handleLogout = async () => {
        try {
            await apiLogout();
        } finally {
            setIsLoggedIn(false);
            setUserRole("");
            setUserEmail("");
            setUserInfo(null);
            window.location.href = "/";
        }
    };

    const handleLoginSuccess = (user, history) => {
        setIsLoggedIn(true);
        setUserRole(user.role);
        setUserEmail(user.role === "admin" ? "Admin" : user.email);
        setUserInfo(user);
        history.push(user.role === "admin" ? "/admin/dashboard" : "/");
    };

    return (
        <Router>
            <Navbar 
                isLoggedIn={isLoggedIn} 
                onLogout={handleLogout} 
                userRole={userRole} 
                userEmail={userEmail} 
                userInfo={userInfo}
            />
            {!authReady ? null : (
                <Switch>
                    <Route
                        path="/login"
                        render={(props) =>
                            isLoggedIn ? (
                                <Redirect to="/" />
                            ) : (
                                <Login {...props} onLoginSuccess={handleLoginSuccess} />
                            )
                        }
                    />
                    <Route
                        path="/register"
                        render={(props) =>
                            isLoggedIn ? <Redirect to="/" /> : <Register {...props} />
                        }
                    />
                    <Route path="/complaints/new">
                        {isLoggedIn && userRole !== "admin" ? (
                            <ComplaintForm />
                        ) : (
                            <Redirect to={isLoggedIn ? "/admin/dashboard" : "/login"} />
                        )}
                    </Route>
                    <Route path="/my-complaints">
                        {isLoggedIn && userRole !== "admin" ? (
                            <MyComplaints />
                        ) : (
                            <Redirect to={isLoggedIn ? "/admin/dashboard" : "/login"} />
                        )}
                    </Route>
                    <Route path="/admin/dashboard">
                        {isLoggedIn && userRole === "admin" ? (
                            <AdminDashboard />
                        ) : (
                            <Redirect to="/login" />
                        )}
                    </Route>
                    <Route path="/" exact>
                        <Home userEmail={userEmail} userRole={userRole} />
                    </Route>
                </Switch>
            )}
        </Router>
    );
};

export default App;