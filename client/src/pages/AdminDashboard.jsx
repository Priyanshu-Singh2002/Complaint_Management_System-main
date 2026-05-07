import React, { useEffect, useMemo, useState } from "react";
import client from "../api/client";

const STATUS_BADGE = {
  Pending: "secondary",
  "In Progress": "warning",
  Resolved: "success",
};

export default function AdminDashboard() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await client.get("/api/admin/complaints");
      setRows(res.data.complaints || []);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to fetch complaints");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        (c.priority || "").toLowerCase().includes(q)
    );
  }, [rows, search]);

  const processNext = async () => {
    setError("");
    try {
      await client.post("/api/admin/complaints/process-next");
      await fetchAll();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to process next complaint");
    }
  };

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    setError("");
    try {
      await client.patch(`/api/admin/complaints/${id}/status`, { status });
      await fetchAll();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
        <div>
          <h2 className="mb-1" style={{ color: "var(--primary-blue)" }}>
            Admin Complaint Dashboard
          </h2>
          <div className="text-muted small">Process complaints and update status.</div>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-outline-primary" onClick={fetchAll}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={processNext}>
            Process next pending
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <input
        type="text"
        className="form-control mb-3"
        placeholder="Search title / status / priority"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ maxWidth: 520 }}
      />

      <div className="table-responsive">
        <table className="table table-bordered table-hover align-middle bg-white">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
              <th style={{ width: 220 }}>Change status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td>#{c.id}</td>
                <td className="fw-bold">{c.title}</td>
                <td>
                  <span className="badge bg-info">{c.priority}</span>
                </td>
                <td>
                  <span className={`badge bg-${STATUS_BADGE[c.status] || "secondary"}`}>{c.status}</span>
                </td>
                <td>{c.created_at ? new Date(c.created_at).toLocaleString() : "-"}</td>
                <td>
                  <div className="d-flex gap-2">
                    <select
                      className="form-select"
                      defaultValue={c.status}
                      onChange={(e) => updateStatus(c.id, e.target.value)}
                      disabled={updatingId === c.id}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  No complaints found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}