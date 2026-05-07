import React, { useEffect, useMemo, useState } from "react";
import client from "../api/client";

const STATUS_BADGE = {
  Pending: "secondary",
  "In Progress": "warning",
  Resolved: "success",
};

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await client.get("/api/complaints");
        if (!mounted) return;
        setComplaints(res.data.complaints || []);
      } catch (e) {
        if (!mounted) return;
        setError(e.response?.data?.error || "Failed to fetch complaints");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return complaints
      .filter((c) => {
        const matchesFilter = filter === "all" || c.status === filter;
        const q = searchTerm.trim().toLowerCase();
        const matchesSearch =
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          (c.priority || "").toLowerCase().includes(q);
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [complaints, filter, searchTerm]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading your complaints...</p>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap align-items-end justify-content-between mb-3 gap-3">
        <div>
          <h2 className="mb-1" style={{ color: "var(--primary-blue)" }}>
            My Complaints
          </h2>
          <div className="text-muted small">Track your submitted complaints.</div>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <div>
            <label className="form-label mb-1 small">Status</label>
            <select className="form-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="form-label mb-1 small">Search</label>
            <input
              className="form-control"
              placeholder="title / description / priority"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {filtered.length === 0 ? (
        <div className="text-center py-5 text-muted">No complaints found.</div>
      ) : (
        <div className="row">
          {filtered.map((c) => (
            <div className="col-md-6 col-lg-4 mb-4" key={c.id}>
              <div className="card shadow-sm h-100">
                <div className="card-header bg-transparent d-flex justify-content-between align-items-start">
                  <div className="fw-bold text-truncate" style={{ maxWidth: 220 }}>
                    {c.title}
                  </div>
                  <span className={`badge bg-${STATUS_BADGE[c.status] || "secondary"}`}>{c.status}</span>
                </div>
                <div className="card-body">
                  <div className="mb-2">
                    <span className="badge bg-info">{c.priority}</span>
                  </div>
                  <div className="small text-muted mb-2">
                    Submitted: {c.created_at ? new Date(c.created_at).toLocaleString() : "-"}
                  </div>
                  <div className="small">
                    {c.description?.length > 140 ? `${c.description.slice(0, 140)}...` : c.description}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}