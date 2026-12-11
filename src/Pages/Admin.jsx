import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  downloadAdminPaymentReceipt,
  getAdminDashboardData,
  getAdminPaymentIssues,
  refundAdminPaymentIssue,
  submitAdminRefundBankDetails,
  setAdminStudentActive,
  updateAdminPaymentIssue,
  updateAdminOrder,
  updateAdminService,
  verifyAdminPaymentIssue,
  verifyAdminPaymentReference,
} from "../api/admin.js";
import SupportChat from "../Components/SupportChat.jsx";
import { CHAT_POLL_INTERVAL, heartbeatAdminChat } from "../api/chat.js";
import "../Css/Admin.css";

/* =====================================================================
   ICONS
   ===================================================================== */
const PATHS = {
  home: (<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.7-3.6 3.4-5.5 6.5-5.5s5.8 1.9 6.5 5.5" /><path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.8c1.9.7 3.2 2.4 3.6 5.2" /></>),
  list: (<><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.8" cy="6" r="1" /><circle cx="3.8" cy="12" r="1" /><circle cx="3.8" cy="18" r="1" /></>),
  card: (<><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10h18M7 15h3" /></>),
  grid: (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" /></>),
  logout: (<><path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9" /><path d="M16 8l4 4-4 4M20 12H9" /></>),
  menu: (<path d="M4 7h16M4 12h16M4 17h16" />),
  close: (<path d="M6 6l12 12M18 6 6 18" />),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></>),
  upload: (<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M5 20h14" /></>),
  download: (<><path d="M12 4v12M7 11l5 5 5-5" /><path d="M5 20h14" /></>),
  check: (<path d="m5 12.5 4.5 4.5L19 7.5" />),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  naira: (<><path d="M7 4v16M17 4v16M7 4l10 16" /><path d="M4 10h16M4 14h16" /></>),
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>),
  edit: (<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>),
  chat: (<><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6a7.5 7.5 0 1 1 17-3.5z" /><path d="M8 11h8M8 14h5" /></>),
};

const Ico = ({ n, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {PATHS[n]}
  </svg>
);

const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");
const sClass = (s) =>
  ({ Completed: "done", Paid: "done", Credited: "done", Adjusted: "progress", Refunded: "rejected", Pending: "pending", Submitted: "pending", "Under Review": "progress", "Payment Confirmed": "done", Resolved: "done", Failed: "rejected", "In Progress": "progress", Rejected: "rejected", Cancelled: "rejected" }[s] || "progress");
const STATUSES = ["In Progress", "Completed", "Rejected"];
const ORDER_FILTER_STATUSES = [...STATUSES, "Cancelled"];
const ORDER_DETAIL_LABELS = {
  identifyBy: "Candidate identified by",
  candidateIdentifier: "Candidate identifier",
  jambYear: "JAMB year",
  candidateName: "Candidate name",
  admissionType: "Admission type",
  institution: "Institution",
  course: "Course offered",
  confirmAdmission: "Admission offer confirmed",
  choice: "Requested action",
};
const CANDIDATE_ID_LABELS = {
  registrationNumber: "JAMB Registration Number",
  profileCode: "JAMB Profile Code",
  phoneNumber: "JAMB Phone Number",
  email: "JAMB Email",
};

function orderDetailLabel(key) {
  return ORDER_DETAIL_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

function orderDetailValue(key, value) {
  if (key === "identifyBy") return CANDIDATE_ID_LABELS[value] || value;
  if (key === "confirmAdmission") return value ? "Confirmed by student" : "Not confirmed";
  if (key === "choice") return value || "Not selected";
  return value == null || value === "" ? "—" : String(value);
}

const Badge = ({ status }) => <span className={`ad-badge ad-badge-${sClass(status)}`}>{status}</span>;

function OrderRows({ items, compact, studentOf, onOpen }) {
  if (!items.length) return <div className="ad-empty">Nothing to show here yet.</div>;

  return (
    <div className="ad-table">
      <div className="ad-row ad-row-head">
        <div className="ad-cell">Order</div>
        <div className="ad-cell">Student</div>
        <div className="ad-cell">Amount</div>
        <div className="ad-cell">Status</div>
        <div className="ad-cell" />
      </div>
      {items.map((order) => (
        <div className="ad-row" key={order.id}>
          <div className="ad-cell ad-cell-main">
            <strong>{order.service}</strong>
            <small>{order.id} · {order.date}</small>
          </div>
          <div className="ad-cell" data-label="Student">{studentOf(order.studentId)?.name || "Unknown"}</div>
          <div className="ad-cell" data-label="Amount">{naira(order.amount)}</div>
          <div className="ad-cell" data-label="Status"><Badge status={order.status} /></div>
          <div className="ad-cell ad-cell-act">
            <button
              className="ad-btn ad-btn-sm ad-btn-outline"
              disabled={order.status === "Cancelled"}
              onClick={() => onOpen(order)}
            >
              {order.status === "Cancelled" ? "Cancelled" : compact ? "View" : "Manage"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* =====================================================================
   ORDER DETAIL MODAL (update status + upload completed document)
   ===================================================================== */
function OrderModal({ order, student, onClose, onSave }) {
  const [status, setStatus] = useState(order.status);
  const [file, setFile] = useState(null);
  const [remark, setRemark] = useState(order.remark || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const nextStatus = file ? "Completed" : status;
      const completionRemark = nextStatus === "Completed" ? remark : undefined;
      await onSave(order, nextStatus, file, completionRemark);
      onClose();
    } catch (saveError) {
      setError(saveError.message || "Could not update this order.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ad-modal-back" onClick={onClose}>
      <div className="ad-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="ad-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>

        <span className="ad-eyebrow">{order.id}</span>
        <h3>{order.service}</h3>
        <div className="ad-modal-meta">
          <Badge status={order.status} />
          <span>{order.date}</span>
          <strong>{naira(order.amount)}</strong>
        </div>

        <div className="ad-box">
          <h4>Student</h4>
          <p>{student?.name || "Unknown"}</p>
          <small>{student?.email} · {student?.phone}</small>
        </div>

        <div className="ad-box">
          <h4>Submitted information</h4>
          <dl className="ad-dl">
            {Object.entries(order.details || {}).map(([k, v]) => (
              <div key={k}><dt>{orderDetailLabel(k)}</dt><dd>{orderDetailValue(k, v)}</dd></div>
            ))}
          </dl>
        </div>

        <div className="ad-field">
          <label htmlFor="o-status">Update status</label>
          <select id="o-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {(status === "Completed" || file) && (
          <div className="ad-field">
            <label htmlFor="o-remark">Remark for student (optional)</label>
            <textarea
              id="o-remark"
              maxLength={500}
              onChange={(event) => setRemark(event.target.value)}
              placeholder="For example: Your service is complete."
              rows={3}
              value={remark}
            />
            <small className="ad-hint">The student will see this remark on their dashboard.</small>
          </div>
        )}

        <div className="ad-field">
          <label htmlFor="o-file">Upload completed document</label>
          <label className="ad-drop" htmlFor="o-file">
            <Ico n="upload" />
            <span>{file ? file.name : order.file ? `Current: ${order.file}. Choose a new file to replace` : "Choose a file (PDF or image)"}</span>
          </label>
          <input id="o-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <small className="ad-hint">Uploading a document marks the order as Completed and makes it available to the student.</small>
        </div>

        {error && <p className="ad-hint" role="alert">{error}</p>}
        <div className="ad-modal-actions">
          <button className="ad-btn ad-btn-outline" onClick={onClose}>Cancel</button>
          <button className="ad-btn" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentIssueModal({ issue, onClose, onSave, onVerify, onRefund, onSubmitRefundBankDetails, onReceipt }) {
  const [status, setStatus] = useState(issue.status);
  const [adminResponse, setAdminResponse] = useState(issue.adminResponse || "");
  const [resolutionDetails, setResolutionDetails] = useState(issue.resolutionDetails || "");
  const [internalNote, setInternalNote] = useState("");
  const [auditReason, setAuditReason] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundAccountNumber, setRefundAccountNumber] = useState("");
  const [refundBankId, setRefundBankId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const run = async (name, action) => {
    setBusy(name);
    setError("");
    try {
      await action();
      if (name === "save") setInternalNote("");
    } catch (actionError) {
      setError(actionError.message || "The payment issue could not be updated.");
    } finally {
      setBusy("");
    }
  };

  const canRefund =
    issue.payment?.status === "success" &&
    ["wallet_funding", "service_payment"].includes(issue.payment.kind) &&
    (!issue.refund || ["failed", "pending"].includes(issue.refund.status));
  const canVerify = issue.payment &&
    ["wallet_funding", "service_payment"].includes(issue.payment.kind) &&
    !issue.payment.reference.startsWith("WALLET-");
  const needsRefundBankDetails =
    issue.refund?.method === "paystack" &&
    issue.refund.status === "needs-attention" &&
    Boolean(issue.refund.providerReference);

  return (
    <div className="ad-modal-back" onClick={onClose}>
      <div className="ad-modal ad-payment-issue-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="admin-payment-issue-title">
        <button className="ad-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>
        <span className="ad-eyebrow">{issue.paymentReference}</span>
        <h3 id="admin-payment-issue-title">Payment issue review</h3>
        <div className="ad-modal-meta">
          <Badge status={issue.status} />
          <span>{new Date(issue.paymentDate).toLocaleDateString("en-GB")}</span>
          <strong>{naira(issue.amountKobo / 100)}</strong>
        </div>

        <div className="ad-box">
          <h4>Student</h4>
          <p>{issue.student.name}</p>
          <small>{issue.student.email}</small>
        </div>
        <div className="ad-box">
          <h4>Reported issue</h4>
          <p>{issue.category.replace(/_/g, " ")}</p>
          <small>{issue.description}</small>
        </div>

        {issue.payment ? (
          <div className="ad-box">
            <h4>Recorded transaction</h4>
            <dl className="ad-dl">
              <div><dt>Reference</dt><dd>{issue.payment.reference}</dd></div>
              <div><dt>Kind / status</dt><dd>{issue.payment.kind} · {issue.payment.status}</dd></div>
              <div><dt>Amount / currency</dt><dd>{naira(issue.payment.amountKobo / 100)} · {issue.payment.currency}</dd></div>
              <div><dt>Wallet credit / fee</dt><dd>{naira(issue.payment.baseAmountKobo / 100)} / {naira(issue.payment.processingFeeKobo / 100)}</dd></div>
              <div><dt>Channel</dt><dd>{issue.payment.channel || "Not recorded"}</dd></div>
              <div><dt>Verified</dt><dd>{issue.payment.verifiedAt ? new Date(issue.payment.verifiedAt).toLocaleString("en-GB") : "Not verified"}</dd></div>
            </dl>
          </div>
        ) : (
          <div className="ad-box">
            <h4>Recorded transaction</h4>
            <p>No EduBridge payment record is linked to this reference. It cannot be reconciled or refunded automatically.</p>
          </div>
        )}

        {issue.hasReceipt && (
          <button className="ad-btn ad-btn-outline" disabled={busy !== ""} onClick={() => run("receipt", onReceipt)}>
            <Ico n="file" s={16} /> Download uploaded receipt
          </button>
        )}

        {issue.refund && (
          <div className="ad-box">
            <h4>Refund</h4>
            <p>{issue.refund.status} · {naira(issue.refund.amountKobo / 100)} · {issue.refund.method}</p>
            <small>EduBridge reference: {issue.refund.reference}</small>
            {issue.refund.providerReference && <small>Provider reference: {issue.refund.providerReference}</small>}
            {issue.refund.failureReason && <small>{issue.refund.failureReason}</small>}
          </div>
        )}

        {issue.internalNotes?.length > 0 && (
          <div className="ad-box">
            <h4>Internal investigation notes</h4>
            {issue.internalNotes.map((note, index) => (
              <p className="ad-payment-note" key={`${note.createdAt}-${index}`}>
                {note.note}<small>{new Date(note.createdAt).toLocaleString("en-GB")}</small>
              </p>
            ))}
          </div>
        )}

        {canVerify && (
          <div className="ad-field">
            <label htmlFor="payment-audit-reason">Audit reason for verification / reconciliation</label>
            <textarea id="payment-audit-reason" maxLength={1000} value={auditReason} onChange={(event) => setAuditReason(event.target.value)} />
            <button
              className="ad-btn ad-btn-outline"
              disabled={busy !== "" || !auditReason.trim()}
              onClick={() => run("verify", async () => {
                const result = await onVerify(auditReason);
                if (result.status === "success") setStatus("Payment Confirmed");
              })}
            >
              {busy === "verify" ? "Verifying with Paystack…" : "Verify / reconcile with Paystack"}
            </button>
          </div>
        )}

        {canRefund && (
          <div className="ad-field">
            <label htmlFor="payment-refund-reason">Reason for full refund</label>
            <textarea id="payment-refund-reason" maxLength={1000} value={refundReason} onChange={(event) => setRefundReason(event.target.value)} />
            <small>Paystack payments are refunded through Paystack; wallet-paid service requests are credited to the EduBridge Wallet.</small>
            <button
              className="ad-btn"
              disabled={busy !== "" || !refundReason.trim()}
              onClick={() => run("refund", async () => {
                const result = await onRefund(refundReason);
                setStatus(result.refund.status === "processed" ? "Resolved" : "Under Review");
              })}
            >
              {busy === "refund" ? "Starting refund…" : issue.refund?.status === "pending" ? "Retry refund request" : "Start full refund"}
            </button>
          </div>
        )}

        {needsRefundBankDetails && (
          <div className="ad-field">
            <label htmlFor="payment-refund-account">Customer account number</label>
            <input
              id="payment-refund-account"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              value={refundAccountNumber}
              onChange={(event) => setRefundAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10))}
            />
            <label htmlFor="payment-refund-bank">Paystack bank ID</label>
            <input
              id="payment-refund-bank"
              type="text"
              autoComplete="off"
              maxLength={30}
              value={refundBankId}
              onChange={(event) => setRefundBankId(event.target.value)}
            />
            <small>Paystack requested these details to continue the refund. EduBridge sends them to Paystack without saving them.</small>
            <button
              className="ad-btn"
              disabled={busy !== "" || refundAccountNumber.length !== 10 || !refundBankId.trim()}
              onClick={() => run("refund-details", async () => {
                const result = await onSubmitRefundBankDetails(refundAccountNumber, refundBankId.trim());
                setRefundAccountNumber("");
                setRefundBankId("");
                setStatus(result.refund.status === "processed" ? "Resolved" : "Under Review");
              })}
            >
              {busy === "refund-details" ? "Submitting securely…" : "Submit details to Paystack"}
            </button>
          </div>
        )}

        <div className="ad-field">
          <label htmlFor="payment-issue-status">Issue status</label>
          <select id="payment-issue-status" value={status} onChange={(event) => setStatus(event.target.value)}>
            {["Submitted", "Under Review", "Payment Confirmed", "Resolved", "Rejected"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="ad-field">
          <label htmlFor="payment-issue-response">Response visible to student</label>
          <textarea id="payment-issue-response" maxLength={2000} value={adminResponse} onChange={(event) => setAdminResponse(event.target.value)} />
        </div>
        <div className="ad-field">
          <label htmlFor="payment-issue-resolution">Resolution details</label>
          <textarea id="payment-issue-resolution" maxLength={2000} value={resolutionDetails} onChange={(event) => setResolutionDetails(event.target.value)} />
        </div>
        <div className="ad-field">
          <label htmlFor="payment-issue-note">Internal note (not visible to student)</label>
          <textarea id="payment-issue-note" maxLength={2000} value={internalNote} onChange={(event) => setInternalNote(event.target.value)} />
        </div>

        {error && <p className="ad-hint" role="alert">{error}</p>}
        <div className="ad-modal-actions">
          <button className="ad-btn ad-btn-outline" onClick={onClose}>Close</button>
          <button
            className="ad-btn"
            disabled={busy !== ""}
            onClick={() => run("save", () => onSave({
              status,
              adminResponse,
              resolutionDetails,
              ...(internalNote.trim() ? { internalNote } : {}),
            }))}
          >
            {busy === "save" ? "Saving…" : "Save issue"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   ADMIN DASHBOARD
   ===================================================================== */
export default function Admin({
  admin,
  onLogout,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const [students, setStudents] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentIssues, setPaymentIssues] = useState([]);
  const [services, setServices] = useState([]);
  const [revenueByDay, setRevenueByDay] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [openPaymentIssue, setOpenPaymentIssue] = useState(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentIssueStatus, setPaymentIssueStatus] = useState("All");
  const [paymentIssueSearch, setPaymentIssueSearch] = useState("");
  const [referenceInput, setReferenceInput] = useState("");
  const [verificationReason, setVerificationReason] = useState("");
  const [referenceResult, setReferenceResult] = useState(null);
  const [referenceError, setReferenceError] = useState("");
  const [verifyingReference, setVerifyingReference] = useState(false);
  const [editing, setEditing] = useState(null); // service id being edited
  const [feeDraft, setFeeDraft] = useState("");
  const [toast, setToast] = useState("");

  const flash = useCallback((m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2400);
  }, []);

  useEffect(() => {
    getAdminDashboardData()
      .then((data) => {
        setStudents(data.students);
        setOrders(data.orders);
        setPayments(data.payments);
        setServices(data.services);
        setRevenueByDay(data.revenueByDay);
      })
      .catch((error) => flash(error.message))
      .finally(() => setLoading(false));
  }, [flash]);

  useEffect(() => {
    let active = true;
    const timeoutId = window.setTimeout(() => {
      getAdminPaymentIssues({ status: paymentIssueStatus, q: paymentIssueSearch })
        .then((data) => {
          if (active) setPaymentIssues(data.issues);
        })
        .catch((error) => {
          if (active) flash(`Payment issues could not be loaded: ${error.message}`);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [paymentIssueSearch, paymentIssueStatus, flash]);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let failureReported = false;

    const heartbeat = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await heartbeatAdminChat();
        failureReported = false;
      } catch (error) {
        if (active && !failureReported) {
          flash(`Chat delivery status could not be updated: ${error.message}`);
          failureReported = true;
        }
      } finally {
        inFlight = false;
      }
    };

    void heartbeat();
    const intervalId = window.setInterval(() => void heartbeat(), CHAT_POLL_INTERVAL);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [flash]);

  const go = (v) => {
    const nextParams = new URLSearchParams(searchParams);
    if (v === "overview") nextParams.delete("view");
    else nextParams.set("view", v);
    setSearchParams(nextParams, { replace: true });
    setDrawer(false);
    window.scrollTo?.({ top: 0 });
  };

  const studentOf = (id) => students.find((s) => s.id === id);

  const refreshPaymentIssues = async () => {
    const data = await getAdminPaymentIssues({
      status: paymentIssueStatus,
      q: paymentIssueSearch,
    });
    setPaymentIssues(data.issues);
    const selected = data.issues.find((issue) => issue.id === openPaymentIssue?.id);
    if (selected) setOpenPaymentIssue(selected);
    return data.issues;
  };

  /* ---- actions ---- */
  const saveOrder = async (order, status, file, remark) => {
    const updated = await updateAdminOrder(order.id, status, file, remark);
    setOrders((items) => items.map((item) => item.id === order.id ? updated : item));
    flash(`${order.id} updated.`);
  };

  const savePaymentIssue = async (issue, changes) => {
    const result = await updateAdminPaymentIssue(issue.id, changes);
    setPaymentIssues((items) => items.map((item) => item.id === issue.id ? result.issue : item));
    setOpenPaymentIssue(result.issue);
    flash("Payment issue updated.");
  };

  const verifyPaymentIssue = async (issue, reason) => {
    const result = await verifyAdminPaymentIssue(issue.id, reason);
    await refreshPaymentIssues();
    if (result.issue) setOpenPaymentIssue(result.issue);
    flash(result.status === "success"
      ? "Paystack confirmed the payment and reconciliation completed."
      : `Paystack reports this payment as ${result.status}.`);
    return result;
  };

  const refundPaymentIssue = async (issue, reason) => {
    const result = await refundAdminPaymentIssue(issue.id, reason);
    await refreshPaymentIssues();
    if (result.issue) setOpenPaymentIssue(result.issue);
    flash(`Refund ${result.refund.status}: ${result.refund.reference}`);
    return result;
  };

  const submitRefundBankDetails = async (issue, accountNumber, bankId) => {
    const result = await submitAdminRefundBankDetails(issue.id, accountNumber, bankId);
    await refreshPaymentIssues();
    if (result.issue) setOpenPaymentIssue(result.issue);
    flash(`Refund ${result.refund.status}: ${result.refund.reference}`);
    return result;
  };

  const verifyPaymentReference = async (event) => {
    event.preventDefault();
    setReferenceError("");
    setReferenceResult(null);
    setVerifyingReference(true);
    try {
      const result = await verifyAdminPaymentReference(referenceInput, verificationReason);
      setReferenceResult(result);
      setVerificationReason("");
      if (result.status === "success") {
        flash(result.wallet?.creditedNow
          ? "Paystack payment confirmed and wallet credited."
          : result.request?.createdNow
            ? "Paystack payment confirmed and service request created."
            : "Paystack payment confirmed; fulfillment is already recorded.");
        try {
          const dashboard = await getAdminDashboardData();
          setPayments(dashboard.payments);
          setOrders(dashboard.orders);
          setRevenueByDay(dashboard.revenueByDay);
        } catch (error) {
          flash(`Payment confirmed, but the admin dashboard could not refresh: ${error.message}`);
        }
      } else {
        flash(`Paystack reports this payment as ${result.status}. No wallet credit was made.`);
      }
    } catch (error) {
      setReferenceError(error.message);
    } finally {
      setVerifyingReference(false);
    }
  };

  const downloadPaymentReceipt = async (issue) => {
    const blob = await downloadAdminPaymentReceipt(issue.id);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `payment-receipt-${issue.paymentReference}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const toggleStudent = async (student) => {
    try {
      const updated = await setAdminStudentActive(student.id, !student.active);
      setStudents((items) => items.map((item) => item.id === student.id ? updated : item));
    } catch (error) {
      flash(error.message);
    }
  };

  const toggleService = async (service) => {
    try {
      const updated = await updateAdminService(service.id, { enabled: !service.enabled });
      setServices((items) => items.map((item) => item.id === service.id ? updated : item));
    } catch (error) {
      flash(error.message);
    }
  };

  const saveFee = async (service) => {
    const priceNaira = Number(feeDraft);
    if (!Number.isSafeInteger(priceNaira) || priceNaira < 1 || !Number.isSafeInteger(priceNaira * 100)) {
      flash("Enter a whole-naira price greater than zero.");
      return;
    }
    try {
      const updated = await updateAdminService(service.id, { priceNaira });
      setServices((items) => items.map((item) => item.id === service.id ? updated : item));
      setEditing(null);
      flash("Service price saved.");
    } catch (error) {
      flash(error.message);
    }
  };

  /* ---- derived ---- */
  const stats = useMemo(() => {
    const paid = payments.filter((payment) => payment.status === "Paid");
    return {
      revenue: paid.reduce((total, payment) => total + payment.amount, 0),
      students: students.length,
      orders: orders.length,
      pending: orders.filter((o) => o.status === "In Progress").length,
    };
  }, [orders, payments, students]);

  const maxRev = Math.max(...revenueByDay.map((d) => d.amount), 1);

  const filteredOrders = orders.filter((o) => {
    const st = studentOf(o.studentId);
    const hay = `${o.id} ${o.service} ${st?.name || ""}`.toLowerCase();
    return (statusFilter === "All" || o.status === statusFilter) && hay.includes(q.trim().toLowerCase());
  });

  const filteredStudents = students.filter((s) =>
    `${s.name} ${s.email} ${s.phone}`.toLowerCase().includes(q.trim().toLowerCase())
  );
  const filteredPaymentIssues = paymentIssues.filter((issue) =>
    (paymentIssueStatus === "All" || issue.status === paymentIssueStatus) &&
    `${issue.paymentReference} ${issue.student.name} ${issue.student.email}`
      .toLowerCase()
      .includes(paymentIssueSearch.trim().toLowerCase())
  );

  const nav = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "orders", label: "Orders", icon: "list", badge: stats.pending },
    { id: "students", label: "Students", icon: "users" },
    { id: "payments", label: "Payments", icon: "card" },
    { id: "payment-issues", label: "Payment Issues", icon: "card", badge: paymentIssues.filter((issue) => !["Resolved", "Rejected"].includes(issue.status)).length },
    { id: "services", label: "Services", icon: "grid" },
    { id: "chat", label: "Live chat", icon: "chat" },
  ];
  const selectedView = searchParams.get("view");
  const view = nav.some((item) => item.id === selectedView) ? selectedView : "overview";
  const titles = Object.fromEntries(nav.map((n) => [n.id, n.label]));

  const Search = (placeholder) => (
    <div className="ad-search">
      <Ico n="search" s={18} />
      <input placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
  );

  /* =================================================================
     VIEWS
     ================================================================= */
  const Overview = (
    <>
      <section className="ad-stats">
        {[
          { label: "Revenue (paid)", value: naira(stats.revenue), icon: "naira", tone: "mint" },
          { label: "Students", value: stats.students, icon: "users", tone: "navy" },
          { label: "Total orders", value: stats.orders, icon: "list", tone: "teal" },
          { label: "Needs attention", value: stats.pending, icon: "clock", tone: "amber" },
        ].map((s) => (
          <div className="ad-card ad-stat" key={s.label}>
            <span className={`ad-stat-ic ad-tone-${s.tone}`}><Ico n={s.icon} /></span>
            <div>
              <strong>{s.value}</strong>
              <small>{s.label}</small>
            </div>
          </div>
        ))}
      </section>

      <div className="ad-two">
        <section className="ad-card ad-block">
          <div className="ad-block-head">
            <h3>Revenue this week</h3>
            <small className="ad-muted">Last 7 days</small>
          </div>
          <div className="ad-chart" role="img" aria-label="Revenue by day">
            {revenueByDay.map((d) => (
              <div className="ad-bar" key={d.day}>
                <span className="ad-bar-val">{naira(d.amount)}</span>
                <div className="ad-bar-track">
                  <div className="ad-bar-fill" style={{ height: `${(d.amount / maxRev) * 100}%` }} />
                </div>
                <small>{d.day}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="ad-card ad-block">
          <div className="ad-block-head">
            <h3>Order status</h3>
          </div>
          <ul className="ad-breakdown">
            {ORDER_FILTER_STATUSES.map((s) => {
              const n = orders.filter((o) => o.status === s).length;
              return (
                <li key={s}>
                  <Badge status={s} />
                  <div className="ad-meter"><span style={{ width: `${(n / Math.max(orders.length, 1)) * 100}%` }} /></div>
                  <strong>{n}</strong>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="ad-card ad-block">
        <div className="ad-block-head">
          <h3>Recent orders</h3>
          <button className="ad-link" onClick={() => go("orders")}>View all</button>
        </div>
        <OrderRows items={orders.slice(0, 4)} compact studentOf={studentOf} onOpen={setOpen} />
      </section>
    </>
  );

  const Orders = (
    <>
      <div className="ad-toolbar">
        {Search("Search by order, service or student…")}
        <div className="ad-tabs">
          {["All", ...ORDER_FILTER_STATUSES].map((s) => (
            <button key={s} className={statusFilter === s ? "is-active" : ""} onClick={() => setStatusFilter(s)}>{s}</button>
          ))}
        </div>
      </div>
      <section className="ad-card ad-block">
        <OrderRows items={filteredOrders} studentOf={studentOf} onOpen={setOpen} />
      </section>
    </>
  );

  const Students = (
    <>
      <div className="ad-toolbar">{Search("Search students…")}</div>
      <section className="ad-card ad-block">
        {filteredStudents.length ? (
          <div className="ad-table">
            <div className="ad-row ad-row-head ad-row-stu">
              <div className="ad-cell">Student</div>
              <div className="ad-cell">Phone</div>
              <div className="ad-cell">Orders</div>
              <div className="ad-cell">Status</div>
              <div className="ad-cell" />
            </div>
            {filteredStudents.map((s) => (
              <div className="ad-row ad-row-stu" key={s.id}>
                <div className="ad-cell ad-cell-main">
                  <span className="ad-person">
                    <span className="ad-avatar">{s.name.charAt(0)}</span>
                    <span><strong>{s.name}</strong><small>{s.email}</small></span>
                  </span>
                </div>
                <div className="ad-cell" data-label="Phone">{s.phone}</div>
                <div className="ad-cell" data-label="Orders">{orders.filter((o) => o.studentId === s.id).length}</div>
                <div className="ad-cell" data-label="Status">
                  <span className={`ad-badge ${s.active ? "ad-badge-done" : "ad-badge-rejected"}`}>{s.active ? "Active" : "Suspended"}</span>
                </div>
                <div className="ad-cell ad-cell-act">
                  <button className="ad-btn ad-btn-sm ad-btn-outline" onClick={() => toggleStudent(s)}>
                    {s.active ? "Suspend" : "Reactivate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="ad-empty">No students found.</div>
        )}
      </section>
    </>
  );

  const paidPayments = payments.filter((payment) => payment.status === "Paid");
  const Payments = (
    <>
      <section className="ad-card ad-block ad-payment-verifier">
        <div className="ad-block-head">
          <div>
            <h3>Verify a payment reference</h3>
            <small className="ad-muted">A confirmed wallet top-up is credited once; a confirmed service payment creates its request.</small>
          </div>
        </div>
        <form className="ad-payment-verify-form" onSubmit={verifyPaymentReference}>
          <div className="ad-field">
            <label htmlFor="admin-payment-reference">EduBridge payment reference</label>
            <input
              id="admin-payment-reference"
              maxLength={100}
              required
              value={referenceInput}
              onChange={(event) => setReferenceInput(event.target.value)}
              placeholder="Paste the payment reference"
            />
          </div>
          <div className="ad-field">
            <label htmlFor="admin-payment-audit-reason">Audit reason</label>
            <input
              id="admin-payment-audit-reason"
              maxLength={1000}
              required
              value={verificationReason}
              onChange={(event) => setVerificationReason(event.target.value)}
              placeholder="Why are you checking or reconciling this payment?"
            />
          </div>
          <button className="ad-btn" disabled={verifyingReference}>
            {verifyingReference ? "Checking Paystack…" : "Verify and credit if successful"}
          </button>
        </form>
        {referenceError && <p className="ad-hint" role="alert">{referenceError}</p>}
        {referenceResult && (
          <div className="ad-box ad-reference-result" role="status">
            <div className="ad-modal-meta">
              <Badge status={referenceResult.status === "success" ? "Paid" : referenceResult.status === "failed" ? "Failed" : "Pending"} />
              <strong>{naira(referenceResult.payment.amountKobo / 100)}</strong>
            </div>
            <p><strong>{referenceResult.payment.reference}</strong> · {referenceResult.payment.kind} · {referenceResult.payment.currency}</p>
            {referenceResult.wallet && (
              <p>
                Wallet balance: {naira(referenceResult.wallet.balanceKobo / 100)}.
                {" "}{referenceResult.wallet.creditedNow
                  ? "This verification posted the wallet credit."
                  : referenceResult.wallet.creditRecorded
                    ? "The wallet credit was already recorded; no duplicate credit was added."
                    : "No wallet credit was posted."}
              </p>
            )}
            {referenceResult.request && (
              <p>Request {referenceResult.request.id} is {referenceResult.request.status}{referenceResult.request.createdNow ? " (created by this verification)." : "."}</p>
            )}
          </div>
        )}
      </section>
      <section className="ad-stats ad-stats-3">
        <div className="ad-card ad-stat">
          <span className="ad-stat-ic ad-tone-mint"><Ico n="naira" /></span>
          <div><strong>{naira(stats.revenue)}</strong><small>Total received</small></div>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-ic ad-tone-teal"><Ico n="check" /></span>
          <div><strong>{paidPayments.length}</strong><small>Paid transactions</small></div>
        </div>
        <div className="ad-card ad-stat">
          <span className="ad-stat-ic ad-tone-amber"><Ico n="clock" /></span>
          <div>
            <strong>{naira(payments.filter((payment) => payment.status === "Pending").reduce((total, payment) => total + payment.amount, 0))}</strong>
            <small>Awaiting payment</small>
          </div>
        </div>
      </section>

      <section className="ad-card ad-block">
        {payments.length === 0 ? (
          <div className="ad-empty">No payments recorded yet.</div>
        ) : (
        <div className="ad-table">
          <div className="ad-row ad-row-head ad-row-pay">
            <div className="ad-cell">Order</div>
            <div className="ad-cell">Student</div>
            <div className="ad-cell">Date</div>
            <div className="ad-cell">Amount</div>
            <div className="ad-cell">Payment</div>
          </div>
          {payments.map((payment) => (
            <div className="ad-row ad-row-pay" key={payment.id}>
              <div className="ad-cell ad-cell-main"><strong>{payment.description}</strong><small>{payment.reference}</small></div>
              <div className="ad-cell" data-label="Student">{studentOf(payment.studentId)?.name || "Unknown"}</div>
              <div className="ad-cell" data-label="Date">{payment.date}</div>
              <div className="ad-cell" data-label="Amount">{naira(payment.amount)}</div>
              <div className="ad-cell" data-label="Payment">
                <Badge status={payment.status} />
                <small>{payment.method}</small>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>
    </>
  );

  const PaymentIssues = (
    <>
      <div className="ad-toolbar">
        <div className="ad-search">
          <Ico n="search" s={18} />
          <input
            placeholder="Search payment reference or student…"
            value={paymentIssueSearch}
            onChange={(event) => setPaymentIssueSearch(event.target.value)}
          />
        </div>
        <div className="ad-tabs">
          {["All", "Submitted", "Under Review", "Payment Confirmed", "Resolved", "Rejected"].map((item) => (
            <button key={item} className={paymentIssueStatus === item ? "is-active" : ""} onClick={() => setPaymentIssueStatus(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>
      <section className="ad-card ad-block">
        {paymentIssues.length === 0 ? (
          <div className="ad-empty">No payment issues have been reported.</div>
        ) : filteredPaymentIssues.length === 0 ? (
          <div className="ad-empty">No payment issues match this search or status.</div>
        ) : (
          <div className="ad-table">
            <div className="ad-row ad-row-head ad-row-pay">
              <div className="ad-cell">Reference / issue</div>
              <div className="ad-cell">Student</div>
              <div className="ad-cell">Amount</div>
              <div className="ad-cell">Status</div>
              <div className="ad-cell" />
            </div>
            {filteredPaymentIssues.map((issue) => (
              <div className="ad-row ad-row-pay" key={issue.id}>
                <div className="ad-cell ad-cell-main">
                  <strong>{issue.paymentReference}</strong>
                  <small>{issue.category.replace(/_/g, " ")}</small>
                </div>
                <div className="ad-cell" data-label="Student">{issue.student.name}<small>{issue.student.email}</small></div>
                <div className="ad-cell" data-label="Amount">{naira(issue.amountKobo / 100)}</div>
                <div className="ad-cell" data-label="Status"><Badge status={issue.status} /></div>
                <div className="ad-cell ad-cell-act">
                  <button className="ad-btn ad-btn-sm ad-btn-outline" onClick={() => setOpenPaymentIssue(issue)}>Review</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );

  const Services = (
    <section className="ad-card ad-block">
      {loading ? (
        <div className="ad-empty">Loading service prices…</div>
      ) : services.length === 0 ? (
        <div className="ad-empty">No services are configured yet.</div>
      ) : (
      <div className="ad-table">
        <div className="ad-row ad-row-head ad-row-svc">
          <div className="ad-cell">Service</div>
          <div className="ad-cell">Category</div>
          <div className="ad-cell">Price</div>
          <div className="ad-cell">Availability</div>
          <div className="ad-cell" />
        </div>
        {services.map((s) => (
          <div className="ad-row ad-row-svc" key={s.id}>
            <div className="ad-cell ad-cell-main"><strong>{s.title}</strong></div>
            <div className="ad-cell" data-label="Category">{s.cat}</div>
            <div className="ad-cell" data-label="Price">
              {editing === s.id ? (
                <input
                  className="ad-inline-input"
                  type="number"
                  min="1"
                  step="1"
                  autoFocus
                  value={feeDraft}
                  onChange={(e) => setFeeDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveFee(s)}
                />
              ) : (
                s.fee == null ? "Not set" : naira(s.fee)
              )}
            </div>
            <div className="ad-cell" data-label="Availability">
              <button
                className={`ad-switch ${s.enabled ? "is-on" : ""}`}
                role="switch"
                aria-checked={s.enabled}
                aria-label={`${s.title} availability`}
                disabled={s.fee == null}
                onClick={() => toggleService(s)}
              >
                <span />
              </button>
            </div>
            <div className="ad-cell ad-cell-act">
              {editing === s.id ? (
                <>
                  <button className="ad-btn ad-btn-sm" onClick={() => saveFee(s)}>Save</button>
                  <button className="ad-btn ad-btn-sm ad-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                </>
              ) : (
                <button className="ad-btn ad-btn-sm ad-btn-outline" onClick={() => { setEditing(s.id); setFeeDraft(s.fee == null ? "" : String(s.fee)); }}>
                  <Ico n="edit" s={14} /> {s.fee == null ? "Set price" : "Edit price"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      )}
    </section>
  );

  const views = {
    overview: Overview,
    orders: Orders,
    students: Students,
    payments: Payments,
    "payment-issues": PaymentIssues,
    services: Services,
    chat: <SupportChat mode="admin" />,
  };

  /* =================================================================
     LAYOUT
     ================================================================= */
  return (
    <div className="ad-page">
      <aside className={`ad-side ${drawer ? "is-open" : ""}`}>
        <a href="/" className="ad-logo">
          <img className="ad-logo-image" src="/logo.png" alt="EduBridge" />
        </a>
        <span className="ad-role">Admin Panel</span>

        <nav className="ad-nav">
          {nav.map((n) => (
            <button key={n.id} className={view === n.id ? "is-active" : ""} onClick={() => { setQ(""); go(n.id); }}>
              <Ico n={n.icon} />
              <span>{n.label}</span>
              {n.badge > 0 && <b className="ad-nav-badge">{n.badge}</b>}
            </button>
          ))}
        </nav>

        <button className="ad-logout" onClick={() => onLogout?.()}>
          <Ico n="logout" /> <span>Log out</span>
        </button>
      </aside>

      {drawer && <div className="ad-scrim" onClick={() => setDrawer(false)} />}

      <div className="ad-main">
        <header className="ad-top">
          <button className="ad-icon-btn ad-menu" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Ico n="menu" />
          </button>
          <h1>{titles[view]}</h1>
          <span className="ad-me">
            <span className="ad-avatar">{admin.name.charAt(0).toUpperCase()}</span>
            <span className="ad-me-name">{admin.name}</span>
          </span>
        </header>

        <main className="ad-content" key={view}>{views[view]}</main>
      </div>

      {open && (
        <OrderModal
          order={orders.find((o) => o.id === open.id) || open}
          student={studentOf(open.studentId)}
          onClose={() => setOpen(null)}
          onSave={saveOrder}
        />
      )}

      {openPaymentIssue && (
        <PaymentIssueModal
          issue={openPaymentIssue}
          onClose={() => setOpenPaymentIssue(null)}
          onSave={(changes) => savePaymentIssue(openPaymentIssue, changes)}
          onVerify={(reason) => verifyPaymentIssue(openPaymentIssue, reason)}
          onRefund={(reason) => refundPaymentIssue(openPaymentIssue, reason)}
          onSubmitRefundBankDetails={(accountNumber, bankId) => submitRefundBankDetails(openPaymentIssue, accountNumber, bankId)}
          onReceipt={() => downloadPaymentReceipt(openPaymentIssue)}
        />
      )}

      {toast && <div className="ad-toast" role="status">{toast}</div>}
    </div>
  );
}