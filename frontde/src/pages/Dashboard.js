import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL, parseJsonSafe, useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending", badgeClass: "pending" },
  { value: "in_progress", label: "In progress", badgeClass: "in-progress" },
  { value: "waiting_parts", label: "Waiting parts", badgeClass: "pending" },
  { value: "ready", label: "Ready", badgeClass: "completed" },
  { value: "delivered", label: "Delivered", badgeClass: "completed" },
];

const STATUS_META = STATUS_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item;
  return acc;
}, {});

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCurrency(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return "0 ETB";
  return `${numeric.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })} ETB`;
}

function Dashboard() {
  const { employee, setEmployee } = useAuth();
  const [summary, setSummary] = useState({
    total_orders: 0,
    in_progress_count: 0,
    ready_count: 0,
    total_estimated_cost: 0,
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/dashboard`, {
          method: "GET",
          credentials: "include",
          signal,
        });

        if (res.status === 401) {
          setEmployee(null);
          return;
        }

        const data = await parseJsonSafe(res);
        if (!res.ok || data.status !== "success") {
          setIsError(true);
          setStatusMessage(
            data.message || "Unable to load workshop dashboard data.",
          );
          return;
        }

        setSummary(
          data.summary || {
            total_orders: 0,
            in_progress_count: 0,
            ready_count: 0,
            total_estimated_cost: 0,
          },
        );
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
        setIsError(true);
        setStatusMessage(
          "Unable to reach the garage API server. Confirm the backend is running.",
        );
      } finally {
        if (!signal || !signal.aborted) {
          setLoading(false);
        }
      }
    },
    [setEmployee],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  async function handleStatusChange(orderId, nextStatus) {
    setUpdatingOrderId(orderId);
    setStatusMessage("");
    setIsError(false);

    try {
      const res = await fetch(
        `${API_BASE_URL}/repair-orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      if (res.status === 401) {
        setEmployee(null);
        return;
      }

      const data = await parseJsonSafe(res);
      if (!res.ok || data.status !== "success") {
        setIsError(true);
        setStatusMessage(
          data.message || `Failed to update status for order #${orderId}.`,
        );
        return;
      }

      setOrders((prev) => {
        const nextOrders = prev.map((order) =>
          order.id === orderId ? { ...order, status: nextStatus } : order,
        );
        setSummary((prevSummary) => ({
          ...prevSummary,
          total_orders: nextOrders.length,
          in_progress_count: nextOrders.filter(
            (item) => item.status === "in_progress",
          ).length,
          ready_count: nextOrders.filter((item) => item.status === "ready")
            .length,
        }));
        return nextOrders;
      });

      const meta = STATUS_META[nextStatus];
      setIsError(false);
      setStatusMessage(
        `Order #${orderId} updated to ${meta ? meta.label : nextStatus}.`,
      );
    } catch {
      setIsError(true);
      setStatusMessage(
        "Unable to reach the garage API server while updating status.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-eyebrow">Workshop Operations · Admin</p>
          <h1>Admin Dashboard</h1>
          <p>
            Active repair orders, bay workload, and staff accountability
            {employee?.first_name ? ` — signed in as ${employee.first_name}` : ""}
            .
          </p>
        </div>

        <div className="dashboard-actions">
          <Link to="/intake" className="dash-btn dash-btn-primary">
            New vehicle intake
          </Link>
          <Link to="/add-employee" className="dash-btn dash-btn-secondary">
            Add employee
          </Link>
          <button
            type="button"
            className="refresh-btn"
            onClick={() => {
              setStatusMessage("");
              setIsError(false);
              loadDashboard();
            }}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      {statusMessage && (
        <div
          className={`dash-alert ${isError ? "dash-error" : "dash-success"}`}
          role="status"
        >
          <span className={`status-badge ${isError ? "error" : "completed"}`}>
            {isError ? "Error" : "Updated"}
          </span>
          <span>{statusMessage}</span>
        </div>
      )}

      <section className="summary-grid" aria-label="Workshop KPI summary">
        <article className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Total repair orders</span>
          </div>
          <strong className="summary-value">
            {Number(summary.total_orders || 0)}
          </strong>
        </article>

        <article className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">In progress</span>
            <span className="status-badge in-progress">Active bays</span>
          </div>
          <strong className="summary-value">
            {Number(summary.in_progress_count || 0)}
          </strong>
        </article>

        <article className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Ready for pickup</span>
            <span className="status-badge completed">Cleared</span>
          </div>
          <strong className="summary-value">
            {Number(summary.ready_count || 0)}
          </strong>
        </article>

        <article className="summary-card">
          <div className="summary-card-head">
            <span className="summary-label">Estimated total</span>
          </div>
          <strong className="summary-value">
            {formatCurrency(summary.total_estimated_cost)}
          </strong>
        </article>
      </section>

      <section className="table-section" aria-labelledby="orders-heading">
        <div className="section-bar">
          <div>
            <h2 id="orders-heading">Repair orders</h2>
            <p>Review active bay assignments and update order statuses.</p>
          </div>
        </div>

        <div className="table-wrap">
          {loading && orders.length === 0 ? (
            <p className="dash-empty">Loading repair orders...</p>
          ) : orders.length === 0 ? (
            <div className="dash-empty">
              <p>No repair orders recorded yet.</p>
              <Link to="/intake" className="dash-btn dash-btn-primary">
                Create first vehicle intake
              </Link>
            </div>
          ) : (
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Repair &amp; Bay</th>
                  <th>Estimate</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const meta = STATUS_META[order.status] || {
                    label: order.status || "Pending",
                    badgeClass: "pending",
                  };
                  const mechanicName = [
                    order.mechanic_first_name,
                    order.mechanic_last_name,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr key={order.id}>
                      <td>
                        <div className="primary-text">#{order.id}</div>
                        <div className="muted-text">
                          {formatDate(order.created_at)}
                        </div>
                      </td>
                      <td>
                        <div className="primary-text">
                          {order.customer_name || "—"}
                        </div>
                        <div className="muted-text">
                          {order.customer_phone || "—"}
                        </div>
                      </td>
                      <td>
                        <div className="primary-text">
                          {order.plate_no || "—"}
                        </div>
                        <div className="muted-text">
                          {order.make_model || "—"}
                          {order.year ? ` (${order.year})` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="primary-text">
                          {order.service_title || "—"}
                        </div>
                        <div className="muted-text">
                          {order.bay_no ? `Bay ${order.bay_no}` : "Unassigned bay"}
                          {mechanicName ? ` · ${mechanicName}` : ""}
                        </div>
                      </td>
                      <td className="primary-text">
                        {formatCurrency(order.estimated_cost)}
                      </td>
                      <td>
                        <span className={`status-badge ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for order #${order.id}`}
                          className="status-select"
                          value={order.status || "pending"}
                          disabled={updatingOrderId === order.id}
                          onChange={(event) =>
                            handleStatusChange(order.id, event.target.value)
                          }
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section
        className="oversight-card"
        aria-labelledby="oversight-heading"
      >
        <div className="oversight-head">
          <div>
            <div className="oversight-badges">
              <span className="status-badge in-progress">
                30-Year Master Specialist Oversight
              </span>
              <span className="status-badge completed">
                Protected Session Active
              </span>
            </div>
            <h2 id="oversight-heading">
              Security &amp; 30-Year Master Specialist Standards
            </h2>
            <p className="oversight-lead">
              Senior mechanical sign-off backed by 30 years of diagnostic
              experience pairs with authenticated staff access to protect every
              vehicle, customer record, and handover.
            </p>
          </div>
        </div>

        <div className="oversight-grid">
          <div className="oversight-item">
            <span className="oversight-code">QA</span>
            <div>
              <strong>Master technical sign-off</strong>
              <p>
                Complex engine, brake, and electrical jobs are verified by
                senior workshop leadership before moving to Ready or Delivered.
              </p>
            </div>
          </div>

          <div className="oversight-item">
            <span className="oversight-code">SEC</span>
            <div>
              <strong>HttpOnly session protection</strong>
              <p>
                Dashboard queries, intake submissions, and order status updates
                require a verified, signed staff session cookie.
              </p>
            </div>
          </div>

          <div className="oversight-item">
            <span className="oversight-code">LOG</span>
            <div>
              <strong>End-to-end record custody</strong>
              <p>
                Each repair order ties customer contact, plate number, bay
                assignment, and cost estimate into one traceable ledger.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Dashboard;
