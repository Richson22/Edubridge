import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import "../Css/Dashboard.css";
import {
  createComplaint as createComplaintRequest,
  cancelServiceRequest,
  downloadRequestDocument,
  getDashboardData,
  getDashboardNotifications,
  getPaymentIssues,
  initializePayment,
  markAllNotificationsRead,
  payForServiceFromWallet,
  updateServiceRequestDetails,
  submitPaymentIssue,
  verifyPayment,
} from "../api/payments.js";
import SupportChat from "../Components/SupportChat.jsx";
import { CHAT_POLL_INTERVAL, heartbeatStudentChat } from "../api/chat.js";
import { whatsappSupportLink } from "../config/support.js";

/* =====================================================================
   ICONS (inline SVG, no dependencies)
   ===================================================================== */
const PATHS = {
  home: (<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  grid: (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" /></>),
  list: (<><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.8" cy="6" r="1" /><circle cx="3.8" cy="12" r="1" /><circle cx="3.8" cy="18" r="1" /></>),
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>),
  card: (<><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10h18M7 15h3" /></>),
  wallet: (<><rect x="3" y="5" width="18" height="15" rx="2.5" /><path d="M3 9h18M16 14h.01" /><path d="M6 5V4a1 1 0 0 1 1-1h11" /></>),
  bell: (<><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" /></>),
  logout: (<><path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9" /><path d="M16 8l4 4-4 4M20 12H9" /></>),
  menu: (<path d="M4 7h16M4 12h16M4 17h16" />),
  close: (<path d="M6 6l12 12M18 6 6 18" />),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></>),
  download: (<><path d="M12 4v12M7 11l5 5 5-5" /><path d="M5 20h14" /></>),
  arrow: (<path d="M5 12h14M13 6l6 6-6 6" />),
  check: (<path d="m5 12.5 4.5 4.5L19 7.5" />),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  alert: (<><path d="M12 3 2.5 20h19z" /><path d="M12 10v4M12 17.5v.01" /></>),
  admission: (<><path d="M2 9.5 12 5l10 4.5-10 4.5z" /><path d="M6 11.7V16c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-4.3" /></>),
  idcard: (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="9" cy="11" r="2" /><path d="M6.5 16c.5-1.6 1.6-2.4 2.5-2.4s2 .8 2.5 2.4M14 10h4M14 13.5h3" /></>),
  book: (<><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H18v15H5.5A1.5 1.5 0 0 0 4 20.5z" /><path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H18" /><path d="M9 9h5M9 13h5" /></>),
  headset: (<><path d="M4 13v-1a8 8 0 0 1 16 0v1" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></>),
  chat: (<><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6a7.5 7.5 0 1 1 17-3.5z" /><path d="M8 11h8M8 14h5" /></>),
};

const Ico = ({ n, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {PATHS[n]}
  </svg>
);

const PAYMENT_ISSUE_LABELS = {
  account_debited_not_credited: "Account debited, wallet not credited",
  payment_successful_order_not_created: "Payment successful, order not created",
  payment_pending: "Payment pending",
  payment_deducted_failed: "Payment deducted, transaction failed",
  other: "Other payment issue",
};

/* Service form metadata; prices and availability come from the backend. */
const f = {
  regNo: { name: "regNo", label: "JAMB Registration Number", placeholder: "Enter registration number", helpText: "Use the number shown on your JAMB registration slip." },
  email: { name: "email", label: "Email Address", type: "email", placeholder: "you@example.com" },
  phone: { name: "phone", label: "Phone Number", type: "tel", placeholder: "080 0000 0000", inputMode: "tel" },
  jambPhone: { name: "phone", label: "JAMB-registered Phone Number", type: "tel", placeholder: "Enter the phone number linked to JAMB", inputMode: "tel" },
  fullName: { name: "fullName", label: "Full Name", placeholder: "As registered with JAMB" },
  candidateName: { name: "candidateName", label: "Candidate Name (Optional)", placeholder: "Full name as registered", required: false },
  jambYear: { name: "jambYear", label: "JAMB Registration Year", type: "number", placeholder: "e.g. 2026", min: 2000, inputMode: "numeric" },
  nin: { name: "nin", label: "Enter your NIN", placeholder: "Enter your 11-digit NIN", inputMode: "numeric", pattern: "[0-9]{11}", minLength: 11, maxLength: 11, helpText: "Enter the 11 digits shown on your NIN record." },
};

const NIN_CATEGORIES = {
  name: "category",
  label: "Select Category",
  type: "select",
  options: [
    "No Record Found",
    "Update Record (Modification validation: Name/Phone/Address except DOB)",
  ],
};

const CANDIDATE_ID_OPTIONS = [
  {
    value: "registrationNumber",
    label: "JAMB Registration Number (Recommended)",
    type: "text",
    placeholder: "Enter JAMB Registration Number",
  },
  {
    value: "profileCode",
    label: "JAMB Profile Code",
    type: "text",
    placeholder: "Enter JAMB Profile Code",
  },
  {
    value: "phoneNumber",
    label: "JAMB Phone Number",
    type: "tel",
    placeholder: "Enter JAMB Phone Number",
  },
  {
    value: "email",
    label: "JAMB Email",
    type: "email",
    placeholder: "Enter JAMB Email",
  },
];

const ADMISSION_TYPES = [
  "Regular Admission",
  "Program Transfer",
  "Consideration",
  "Undisclosed Admission",
  "Part Time",
  "Others",
];

const OLEVEL_BASE_FIELDS = [
  f.regNo,
  { name: "exam", label: "Examination", type: "select", options: ["WAEC", "NECO", "NABTEB"] },
  { name: "examNo", label: "Examination Number", placeholder: "Enter examination number" },
  { name: "examYear", label: "Examination Year", type: "number", placeholder: "e.g. 2025", min: 1990, inputMode: "numeric" },
];

const OLEVEL_UPLOAD_FIELDS = [
  { name: "identifyBy", label: "Identify Candidate By", type: "select", options: CANDIDATE_ID_OPTIONS },
  { name: "candidateIdentifier", label: "Candidate Identifier", placeholder: "Enter candidate identifier" },
  { name: "jambYear", label: "JAMB Year", type: "number", placeholder: "e.g. 2026", min: 2000, inputMode: "numeric" },
  f.candidateName,
  { name: "jambType", label: "JAMB Type", type: "select", options: ["UTME", "DE"] },
  { name: "verificationCode", label: "Purchased Verification Code", placeholder: "Enter the code you purchased" },
];

const ADMISSION_DECISION_FIELDS = [
  { name: "identifyBy", label: "Identify Candidate By", type: "select", options: CANDIDATE_ID_OPTIONS },
  { name: "candidateIdentifier", label: "Candidate Identifier", placeholder: "Enter candidate identifier" },
  f.jambYear,
  f.candidateName,
  { name: "admissionType", label: "Admission Type", type: "select", options: ADMISSION_TYPES },
  { name: "institution", label: "Institution", placeholder: "Institution shown on JAMB CAPS" },
  { name: "course", label: "Course Offered", placeholder: "Course shown on JAMB CAPS" },
  { name: "confirmAdmission", label: "I confirm the admission offer details are correct.", type: "checkbox" },
  { name: "choice", label: "Admission Response", type: "select", options: ["ACCEPT", "REJECT"] },
];

const JAMB_REPRINTING_DOCUMENTS = [
  "Result Slip",
  "Original Result Slip",
  "Registration Slip",
  "Admission Letter",
  "Accept Transfer Approval",
  "Accept Undisclosed Admission",
  "Change of Course Slip",
  "Check Transfer Admission Status",
  "DE A-Level Confirmation",
  "DE Slip (JAMB Biodata Page on CAPS)",
  "JAMB Indemnity Form",
  "JAMB Matriculation List",
  "JAMB Result Score on CAPS",
  "Mock Exam Slip",
  "NIPED Status of Direct Entry",
  "Recover JAMB Email",
  "Transfer Approval Confirmation",
  "UTME Exam Slip",
  "UTME Supplementary Exam Slip",
];

const DEFAULT_SERVICES = [
  { id: "s1", cat: "JAMB", icon: "book", title: "JAMB Admission Letter", desc: "Get your JAMB admission letter.", fields: [f.regNo, f.email] },
  { id: "s2", cat: "JAMB", icon: "book", title: "JAMB Original Result", desc: "Access your original JAMB result.", fields: [f.regNo, f.jambYear, f.candidateName, f.email] },
  { id: "s3", cat: "JAMB", icon: "book", title: "JAMB Result on CAPS", desc: "Check your result on CAPS.", fields: [f.regNo, f.jambYear, f.candidateName, f.email] },
  { id: "s4", cat: "JAMB", icon: "book", title: "JAMB Reprinting Services", desc: "Reprint your JAMB documents.", fields: [f.regNo, f.jambYear, { name: "document", label: "Document to Reprint", type: "select", options: JAMB_REPRINTING_DOCUMENTS }, f.email] },
  { id: "s5", cat: "JAMB", icon: "book", title: "Change of Course (Payment Only)", desc: "Payment for JAMB change of course.", fields: [f.regNo, f.jambYear, { name: "institution", label: "Preferred Institution", placeholder: "Institution name" }, { name: "course", label: "Preferred Course", placeholder: "Course name" }, f.phone] },
  { id: "s6", cat: "JAMB", icon: "book", title: "Retrieve JAMB Profile Code", desc: "Recover your JAMB profile code.", fields: [f.fullName, f.jambPhone, f.jambYear, f.email] },
  { id: "s7", cat: "JAMB", icon: "book", title: "Retrieve JAMB Registration Number", desc: "Recover your JAMB registration number.", fields: [f.fullName, f.jambPhone, f.email, f.jambYear] },
  { id: "s8", cat: "Admission", icon: "admission", title: "Check Admission Status", desc: "See where your admission stands.", fields: [f.regNo, f.jambYear, { name: "institution", label: "Institution Applied To", placeholder: "Institution name" }, f.email] },
  { id: "s9", cat: "Admission", icon: "admission", title: "Admission Status With Picture", desc: "Admission status with your picture.", fields: [f.regNo, f.jambYear, { name: "institution", label: "Institution Applied To", placeholder: "Institution name" }, f.email] },
  { id: "s10", cat: "Admission", icon: "admission", title: "Accept or Reject Admission", desc: "Fill in candidate details, click Validate, then choose ACCEPT or REJECT.", fields: ADMISSION_DECISION_FIELDS },
  { id: "s11", cat: "O’Level", icon: "file", title: "O’Level Upload", desc: "Upload your O’Level results.", fields: OLEVEL_UPLOAD_FIELDS },
  { id: "s12", cat: "O’Level", icon: "file", title: "O’Level Confirmation", desc: "Confirm your O’Level results.", fields: [...OLEVEL_BASE_FIELDS, f.email] },
  { id: "s13", cat: "NIN", icon: "idcard", title: "NIN Validation", desc: "Validate your NIN.", fields: [NIN_CATEGORIES, f.nin] },
  { id: "s14", cat: "PIN", icon: "card", title: "PIN Vending", desc: "Buy supported examination PINs.", fields: [{ name: "pinType", label: "Examination PIN", type: "select", options: ["WAEC", "NECO", "NABTEB", "JAMB"] }, { name: "quantity", label: "Quantity", type: "number", placeholder: "1", min: 1 }, f.email, f.phone] },
];

const CATEGORIES = ["All", "JAMB", "Admission", "O’Level", "NIN", "PIN"];

const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");
const notificationTime = (value) => {
  const date = new Date(value);
  const elapsed = Date.now() - date.getTime();
  if (!Number.isFinite(elapsed)) return "";
  if (elapsed < 60_000) return "Just now";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m ago`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h ago`;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const statusClass = (s) =>
  ({ Completed: "done", "In Progress": "progress", "Pending Payment": "pending", Rejected: "rejected", Cancelled: "rejected" }[s] || "progress");

/* =====================================================================
   SMALL PIECES
   ===================================================================== */
const Badge = ({ status }) => <span className={`db-badge db-badge-${statusClass(status)}`}>{status}</span>;

function RequestRow({
  r,
  onDownload,
  onComplain,
  onEdit,
  onCancel,
  hasDoc,
  allowRequestActions = false,
  actionBusy = false,
}) {
  return (
    <div className="db-row">
      <div className="db-cell db-cell-main">
        <strong>{r.service}</strong>
        <small>{r.id}</small>
        {r.remark && <small className="db-request-remark">Admin remark: {r.remark}</small>}
      </div>
      <div className="db-cell" data-label="Date">{r.date}</div>
      <div className="db-cell" data-label="Amount">{naira(r.amount)}</div>
      <div className="db-cell" data-label="Status"><Badge status={r.status} /></div>
      <div className="db-cell db-cell-act">
        {allowRequestActions && r.status === "In Progress" && (
          <>
            <button className="db-btn db-btn-sm db-btn-outline" disabled={actionBusy} onClick={() => onEdit(r)}>
              Edit details
            </button>
            <button className="db-btn db-btn-sm db-btn-outline" disabled={actionBusy} onClick={() => onCancel(r)}>
              {actionBusy ? "Cancelling…" : "Cancel request"}
            </button>
          </>
        )}
        {r.status === "Completed" && hasDoc && (
          <button className="db-btn db-btn-sm db-btn-outline" onClick={() => onDownload(r)}>
            <Ico n="download" s={15} /> Download
          </button>
        )}
        <button
          className="db-btn db-btn-sm db-btn-outline"
          onClick={() => onComplain(r)}
          aria-label={`Report an issue with ${r.service}`}
        >
          <Ico n="headset" s={15} /> Report issue
        </button>
      </div>
    </div>
  );
}

function RequestTable({
  items,
  onDownload,
  onComplain,
  onEdit,
  onCancel,
  actionRequestId,
  allowRequestActions = false,
  docs,
}) {
  if (!items.length) return <div className="db-empty">No requests to show yet.</div>;
  return (
    <div className="db-table">
      <div className="db-row db-row-head">
        <div className="db-cell">Service</div>
        <div className="db-cell">Date</div>
        <div className="db-cell">Amount</div>
        <div className="db-cell">Status</div>
        <div className="db-cell" />
      </div>
      {items.map((r) => (
        <RequestRow
          key={r.id}
          r={r}
          onDownload={onDownload}
          onComplain={onComplain}
          onEdit={onEdit}
          onCancel={onCancel}
          actionBusy={actionRequestId === r.id}
          allowRequestActions={allowRequestActions}
          hasDoc={docs.some((d) => d.ref === r.id)}
        />
      ))}
    </div>
  );
}

/* =====================================================================
   REQUEST MODAL (select service -> submit info -> payment)
   ===================================================================== */
function EditRequestModal({ request, onClose, onSave }) {
  const [details, setDetails] = useState(() => ({ ...(request.details || {}) }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const serviceDefinition = DEFAULT_SERVICES.find((service) => service.title === request.service);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(request, details);
      onClose();
    } catch (saveError) {
      setError(saveError.message || "Could not update this request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="db-modal-back" onClick={onClose}>
      <div className="db-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="edit-request-title">
        <button className="db-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>
        <form onSubmit={save}>
          <span className="db-eyebrow">Request {request.id}</span>
          <h3 id="edit-request-title">Edit request details</h3>
          <p className="db-muted">You can edit these details while your request is still in progress.</p>
          <div className="db-form-grid">
            {Object.entries(details).map(([name, value]) => {
              const field = serviceDefinition?.fields.find((item) => item.name === name);
              const label = field?.label || name.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
              const fieldId = `edit-request-${name}`;
              const fieldValue = String(value ?? "");
              const options = (field?.options || []).map((option) =>
                typeof option === "string" ? { value: option, label: option } : option
              );
              const updateValue = (nextValue) => {
                setDetails((current) => ({ ...current, [name]: nextValue }));
              };

              return (
                <div className="db-field" key={name}>
                  {field?.type === "checkbox" ? (
                    <label className="db-checkbox-field" htmlFor={fieldId}>
                      <input
                        checked={Boolean(value)}
                        id={fieldId}
                        type="checkbox"
                        onChange={(event) => updateValue(event.target.checked)}
                      />
                      <span>{label}</span>
                    </label>
                  ) : (
                    <>
                      <label htmlFor={fieldId}>{label}</label>
                      {field?.type === "select" ? (
                        <select
                          id={fieldId}
                          required={field.required !== false}
                          value={fieldValue}
                          onChange={(event) => updateValue(event.target.value)}
                        >
                          {!options.some((option) => option.value === fieldValue) && <option value={fieldValue}>{fieldValue}</option>}
                          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      ) : (
                        <input
                          id={fieldId}
                          inputMode={field?.inputMode}
                          maxLength={2000}
                          min={field?.min}
                          pattern={field?.pattern}
                          required={field.required !== false}
                          type={["email", "number", "tel"].includes(field?.type) ? field.type : "text"}
                          value={fieldValue}
                          onChange={(event) => updateValue(event.target.value)}
                        />
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {error && <p className="db-candidate-check db-candidate-check-error" role="alert">{error}</p>}
          <div className="db-modal-actions">
            <button type="button" className="db-btn db-btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="db-btn" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RequestModal({ service, initialValues, walletBalance, walletLoading, onClose, onSubmit, onFundWallet, onCheckAdmissionStatus }) {
  const isAdmissionLetter = service.title === "JAMB Admission Letter";
  const isAdmissionDecision = service.id === "s10";
  const isOLevelUpload = service.id === "s11";
  const [values, setValues] = useState(
    initialValues || ((isAdmissionLetter || isOLevelUpload || isAdmissionDecision)
      ? {
          identifyBy: CANDIDATE_ID_OPTIONS[0].value,
          ...(isAdmissionDecision ? { confirmAdmission: false, choice: "" } : {}),
        }
      : {})
  );
  const [candidateCheck, setCandidateCheck] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [processingPayment, setProcessingPayment] = useState(false);
  const walletHasEnough = walletBalance >= service.fee;

  const selectedIdentifier =
    CANDIDATE_ID_OPTIONS.find((option) => option.value === values.identifyBy) ||
    CANDIDATE_ID_OPTIONS[0];

  const updateAdmissionField = (field, value) => {
    setValues((current) => ({
      ...current,
      [field]: value,
      ...(field === "identifyBy" ? { candidateIdentifier: "" } : {}),
      choice: "",
    }));
    setCandidateCheck(null);
  };

  const validateCandidate = () => {
    const identifier = values.candidateIdentifier?.trim();

    if (!identifier) {
      setCandidateCheck({
        type: "error",
        message: isAdmissionDecision
          ? "Enter the candidate’s details first."
          : `Enter ${selectedIdentifier.label} before validating.`,
      });
      return;
    }

    if (
      selectedIdentifier.value === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)
    ) {
      setCandidateCheck({
        type: "error",
        message: "Enter a valid JAMB email address.",
      });
      return;
    }

    if (
      selectedIdentifier.value === "phoneNumber" &&
      !/^\+?[\d\s()-]{7,20}$/.test(identifier)
    ) {
      setCandidateCheck({
        type: "error",
        message: "Enter a valid JAMB phone number.",
      });
      return;
    }

    if (isAdmissionDecision) {
      const jambYear = Number(values.jambYear);
      if (
        !Number.isInteger(jambYear) ||
        jambYear < 2000 ||
        !values.admissionType ||
        !values.institution?.trim() ||
        !values.course?.trim()
      ) {
        setCandidateCheck({
          type: "error",
          message: "Complete the JAMB year, admission type, institution and course before validating.",
        });
        return;
      }
    }

    setCandidateCheck({
      type: "success",
      message: isAdmissionDecision
        ? "Candidate details checked. This does not confirm an admission offer on the JAMB portal."
        : "Identifier format checked. This does not verify details on the JAMB portal.",
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setPaymentError("");

    if (isAdmissionLetter && candidateCheck?.type !== "success") {
      setCandidateCheck({
        type: "error",
        message: "Validate the candidate identifier before submitting.",
      });
      return;
    }

    if (isAdmissionDecision && candidateCheck?.type !== "success") {
      setCandidateCheck({
        type: "error",
        message: "Validate the candidate’s details before choosing ACCEPT or REJECT.",
      });
      return;
    }

    if (isAdmissionDecision && (!values.choice || !values.confirmAdmission)) {
      setPaymentError("Confirm the admission offer and choose ACCEPT or REJECT before continuing.");
      return;
    }

    if (!paymentMethod) {
      setPaymentError("Choose Wallet or Paystack to continue.");
      return;
    }

    if (paymentMethod === "wallet" && !walletHasEnough) return;

    setProcessingPayment(true);
    try {
      const paid = await onSubmit(service, values, paymentMethod);
      if (!paid) {
        setPaymentError("Payment was not confirmed. Your request has not been sent.");
      }
    } catch (error) {
      setPaymentError(error.message || "Payment could not be completed. Your request has not been sent.");
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <div className="db-modal-back" onClick={onClose}>
      <div className={`db-modal ${isOLevelUpload ? "db-modal-olevel" : ""} ${isAdmissionDecision ? "db-modal-admission" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="db-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>

        <form onSubmit={submit}>
            <span className="db-eyebrow">{service.cat}</span>
            <h3>{service.title}</h3>
            <p className="db-muted">{service.desc}</p>

            {isAdmissionDecision && (
              <div className="db-admission-notice" role="note">
                Not sure of your admission status yet? Request a{" "}
                <button className="db-link" onClick={onCheckAdmissionStatus} type="button">
                  Check Admission Status
                </button>{" "}
                first.
              </div>
            )}

            <div className={`db-form-grid ${isOLevelUpload ? "db-olevel-form" : ""} ${isAdmissionDecision ? "db-admission-form" : ""}`}>
              {isAdmissionDecision ? (
                <>
                  <p className="db-admission-intro">
                    Fill in the candidate’s details and the Institution and Course exactly as your JAMB CAPS page shows them.
                  </p>

                  <div className="db-field">
                    <label htmlFor="f-admission-identify-by">Identify Candidate By</label>
                    <select
                      id="f-admission-identify-by"
                      value={values.identifyBy}
                      onChange={(event) => updateAdmissionField("identifyBy", event.target.value)}
                    >
                      {CANDIDATE_ID_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <small>Pick whichever detail you have.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-candidate-identifier">{selectedIdentifier.label}</label>
                    <input
                      autoComplete="off"
                      id="f-admission-candidate-identifier"
                      placeholder={selectedIdentifier.value === "registrationNumber"
                        ? "Enter JAMB Registration Number (Recommended)"
                        : selectedIdentifier.placeholder}
                      required
                      type={selectedIdentifier.type}
                      value={values.candidateIdentifier || ""}
                      onChange={(event) => updateAdmissionField("candidateIdentifier", event.target.value)}
                    />
                    <small>Double-check this — a wrong value delays your request.</small>
                    <div className="db-validate-row">
                      <button
                        className="db-btn db-btn-sm db-btn-outline"
                        onClick={validateCandidate}
                        type="button"
                      >
                        Validate
                      </button>
                      <span>Click Validate before choosing ACCEPT or REJECT.</span>
                    </div>
                    {candidateCheck && (
                      <p
                        className={`db-candidate-check db-candidate-check-${candidateCheck.type}`}
                        role={candidateCheck.type === "error" ? "alert" : "status"}
                      >
                        {candidateCheck.message}
                      </p>
                    )}
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-jamb-year">JAMB Year</label>
                    <input
                      id="f-admission-jamb-year"
                      inputMode="numeric"
                      min="2000"
                      placeholder="e.g. 2026"
                      required
                      type="number"
                      value={values.jambYear || ""}
                      onChange={(event) => updateAdmissionField("jambYear", event.target.value)}
                    />
                    <small>The year the candidate registered for JAMB.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-candidate-name">Name of Candidate (Optional)</label>
                    <input
                      id="f-admission-candidate-name"
                      placeholder="Full name as registered"
                      value={values.candidateName || ""}
                      onChange={(event) => updateAdmissionField("candidateName", event.target.value)}
                    />
                    <small>Helps us confirm we have the right candidate.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-type">Admission Type</label>
                    <select
                      id="f-admission-type"
                      required
                      value={values.admissionType || ""}
                      onChange={(event) => updateAdmissionField("admissionType", event.target.value)}
                    >
                      <option value="" disabled>-- Select --</option>
                      {ADMISSION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    <small>Which admission page on JAMB CAPS should we check?</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-institution">Institution</label>
                    <input
                      id="f-admission-institution"
                      placeholder="Institution shown on JAMB CAPS"
                      required
                      value={values.institution || ""}
                      onChange={(event) => updateAdmissionField("institution", event.target.value)}
                    />
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-course">Course Offered</label>
                    <input
                      id="f-admission-course"
                      placeholder="Course shown on JAMB CAPS"
                      required
                      value={values.course || ""}
                      onChange={(event) => updateAdmissionField("course", event.target.value)}
                    />
                  </div>

                  <label className="db-admission-confirm">
                    <input
                      checked={Boolean(values.confirmAdmission)}
                      required
                      type="checkbox"
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        confirmAdmission: event.target.checked,
                        choice: event.target.checked ? current.choice : "",
                      }))}
                    />
                    <span>
                      I confirm I have been offered admission into this institution and course. If JAMB shows no such offer, my request will be marked Not Successful and the fee is not refunded.
                    </span>
                  </label>

                  <div className="db-admission-actions">
                    {["ACCEPT", "REJECT"].map((choice) => (
                      <button
                        key={choice}
                        aria-pressed={values.choice === choice}
                        className={`db-btn db-btn-admission-${choice.toLowerCase()} ${values.choice === choice ? "is-selected" : ""}`}
                        disabled={candidateCheck?.type !== "success" || !values.confirmAdmission}
                        onClick={() => setValues((current) => ({ ...current, choice }))}
                        type="button"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>

                  {values.choice && (
                    <p className="db-admission-choice-note" role="status">
                      {values.choice} selected. Choose a payment method below to submit your request.
                    </p>
                  )}
                </>
              ) : isOLevelUpload ? (
                <>
                  <div className="db-form-section">
                    <h4>Candidate Details</h4>
                    <p>We use this to locate the candidate on the JAMB portal.</p>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-identify-by">Identify Candidate By</label>
                    <select
                      id="f-olevel-identify-by"
                      value={values.identifyBy}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        identifyBy: event.target.value,
                        candidateIdentifier: "",
                      }))}
                    >
                      {CANDIDATE_ID_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <small>Pick whichever detail you have.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-candidate-identifier">{selectedIdentifier.label}</label>
                    <input
                      autoComplete="off"
                      id="f-olevel-candidate-identifier"
                      placeholder={selectedIdentifier.value === "registrationNumber"
                        ? "Enter JAMB Registration Number (Recommended)"
                        : selectedIdentifier.placeholder}
                      required
                      type={selectedIdentifier.type}
                      value={values.candidateIdentifier || ""}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        candidateIdentifier: event.target.value,
                      }))}
                    />
                    <small>Double-check this — a wrong value delays your request.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-jamb-year">JAMB Year</label>
                    <input
                      id="f-olevel-jamb-year"
                      inputMode="numeric"
                      min="2000"
                      placeholder="e.g. 2026"
                      required
                      type="number"
                      value={values.jambYear || ""}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        jambYear: event.target.value,
                      }))}
                    />
                    <small>The year the candidate registered for JAMB.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-candidate-name">Name of Candidate (Optional)</label>
                    <input
                      id="f-olevel-candidate-name"
                      placeholder="Full name as registered"
                      value={values.candidateName || ""}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        candidateName: event.target.value,
                      }))}
                    />
                    <small>Helps us confirm we have the right candidate.</small>
                  </div>

                  <div className="db-form-section db-form-section-sub">
                    <h4>O’Level Details</h4>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-jamb-type">JAMB Type</label>
                    <select
                      id="f-olevel-jamb-type"
                      required
                      value={values.jambType || ""}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        jambType: event.target.value,
                      }))}
                    >
                      <option value="" disabled>-- Select --</option>
                      <option value="UTME">UTME</option>
                      <option value="DE">DE</option>
                    </select>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-olevel-verification-code">Purchased Verification Code</label>
                    <input
                      autoComplete="off"
                      id="f-olevel-verification-code"
                      placeholder="Enter the code you purchased"
                      required
                      value={values.verificationCode || ""}
                      onChange={(event) => setValues((current) => ({
                        ...current,
                        verificationCode: event.target.value,
                      }))}
                    />
                    <small>
                      Buy your verification code here:{" "}
                      <a
                        className="db-olevel-code-link"
                        href="https://buyresultsverificationcode.ng/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        https://buyresultsverificationcode.ng/
                      </a>
                    </small>
                  </div>

                </>
              ) : isAdmissionLetter ? (
                <>
                  <div className="db-field">
                    <label htmlFor="f-identify-by">Identify Candidate By</label>
                    <select
                      id="f-identify-by"
                      value={values.identifyBy}
                      onChange={(e) => {
                        setValues((current) => ({
                          ...current,
                          identifyBy: e.target.value,
                          candidateIdentifier: "",
                        }));
                        setCandidateCheck(null);
                      }}
                    >
                      {CANDIDATE_ID_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <small>Pick whichever detail you have.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-candidate-identifier">
                      {selectedIdentifier.label}
                    </label>
                    <input
                      autoComplete="off"
                      id="f-candidate-identifier"
                      placeholder={selectedIdentifier.placeholder}
                      required
                      type={selectedIdentifier.type}
                      value={values.candidateIdentifier || ""}
                      onChange={(e) => {
                        setValues((current) => ({
                          ...current,
                          candidateIdentifier: e.target.value,
                        }));
                        setCandidateCheck(null);
                      }}
                    />
                    <small>Double-check this — a wrong value can delay your request.</small>
                  </div>

                  <div className="db-validate-row">
                    <button
                      className="db-btn db-btn-sm db-btn-outline"
                      onClick={validateCandidate}
                      type="button"
                    >
                      Validate
                    </button>
                    <span>Check the identifier format before you submit.</span>
                  </div>

                  {candidateCheck && (
                    <p
                      className={`db-candidate-check db-candidate-check-${candidateCheck.type}`}
                      role={candidateCheck.type === "error" ? "alert" : "status"}
                    >
                      {candidateCheck.message}
                    </p>
                  )}

                  <div className="db-field">
                    <label htmlFor="f-jamb-year">JAMB Year</label>
                    <input
                      id="f-jamb-year"
                      inputMode="numeric"
                      min="2000"
                      placeholder="e.g. 2026"
                      required
                      type="number"
                      value={values.jambYear || ""}
                      onChange={(e) =>
                        setValues((current) => ({ ...current, jambYear: e.target.value }))
                      }
                    />
                    <small>The year the candidate registered for JAMB.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-candidate-name">Name of Candidate (Optional)</label>
                    <input
                      id="f-candidate-name"
                      placeholder="Full name as registered"
                      value={values.candidateName || ""}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          candidateName: e.target.value,
                        }))
                      }
                    />
                    <small>Helps us confirm we have the right candidate.</small>
                  </div>

                  <div className="db-field">
                    <label htmlFor="f-admission-type">Admission Type</label>
                    <select
                      id="f-admission-type"
                      required
                      value={values.admissionType || ""}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          admissionType: e.target.value,
                        }))
                      }
                    >
                      <option value="" disabled>-- Select --</option>
                      {ADMISSION_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                    <small>Which admission page on JAMB CAPS should we check?</small>
                  </div>
                </>
              ) : (
                service.fields.map((fl) => (
                  <div className="db-field" key={fl.name}>
                    <label htmlFor={`f-${fl.name}`}>{fl.label}</label>
                    {fl.type === "select" ? (
                      <select
                        id={`f-${fl.name}`}
                        required={fl.required !== false}
                        value={values[fl.name] || ""}
                        onChange={(e) => setValues({ ...values, [fl.name]: e.target.value })}
                      >
                        <option value="" disabled>Select…</option>
                        {fl.options.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    ) : fl.type === "textarea" ? (
                      <textarea
                        id={`f-${fl.name}`}
                        placeholder={fl.placeholder}
                        required={fl.required !== false}
                        rows={fl.rows || 3}
                        value={values[fl.name] || ""}
                        onChange={(e) => setValues({ ...values, [fl.name]: e.target.value })}
                      />
                    ) : (
                      <input
                        id={`f-${fl.name}`}
                        type={fl.type || "text"}
                        placeholder={fl.placeholder}
                        required={fl.required !== false}
                        min={fl.min}
                        max={fl.max}
                        minLength={fl.minLength}
                        maxLength={fl.maxLength}
                        pattern={fl.pattern}
                        inputMode={fl.inputMode}
                        accept={fl.accept}
                        value={fl.type === "file" ? undefined : values[fl.name] || ""}
                        onChange={(e) =>
                          setValues({
                            ...values,
                            [fl.name]: fl.type === "file" ? e.target.files?.[0] || null : e.target.value,
                          })
                        }
                      />
                    )}
                    {fl.helpText && <small>{fl.helpText}</small>}
                  </div>
                ))
              )}
            </div>

            {service.id === "s13" && (
              <p className="db-muted db-nin-note" role="note">
                Note: NIN validation may be completed earlier or within 72 hours. Your request status may take 48 hours or longer to change.
              </p>
            )}

            <div className="db-fee">
              <span>Service fee</span>
              <strong>{naira(service.fee)}</strong>
            </div>
            <fieldset className="db-payment-section">
              <legend>Choose payment method</legend>
              <div className="db-payment-options" role="radiogroup" aria-label="Choose a payment method">
                <label className={`db-payment-option ${paymentMethod === "wallet" ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="service-payment-method"
                    value="wallet"
                    required
                    checked={paymentMethod === "wallet"}
                    disabled={walletLoading}
                    onChange={() => {
                      setPaymentMethod("wallet");
                      setPaymentError("");
                    }}
                  />
                  <span className="db-payment-option-icon"><Ico n="wallet" /></span>
                  <span>
                    <strong>EduBridge Wallet</strong>
                    <small>{walletLoading ? "Checking balance…" : `Available balance: ${naira(walletBalance)}`}</small>
                  </span>
                  <span className="db-payment-radio" />
                </label>
                <label className={`db-payment-option ${paymentMethod === "paystack" ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="service-payment-method"
                    value="paystack"
                    required
                    checked={paymentMethod === "paystack"}
                    onChange={() => {
                      setPaymentMethod("paystack");
                      setPaymentError("");
                    }}
                  />
                  <span className="db-payment-option-icon"><Ico n="card" /></span>
                  <span>
                    <strong>Paystack</strong>
                    <small>Pay securely with your preferred method</small>
                  </span>
                  <span className="db-payment-radio" />
                </label>
              </div>
            </fieldset>
            {paymentMethod === "wallet" && !walletLoading && !walletHasEnough && (
              <div className="db-payment-notice" role="status">
                Your wallet balance is not enough for this payment.{" "}
                <button type="button" className="db-link" onClick={() => onFundWallet(service, values)}>
                  Fund wallet
                </button>
              </div>
            )}
            {paymentError && <p className="db-candidate-check db-candidate-check-error" role="alert">{paymentError}</p>}
            <p className="db-muted db-payment-before-submit">
              Your request is sent to EduBridge only after payment is confirmed.
            </p>
            <button
              type="submit"
              className="db-btn db-btn-block"
              disabled={processingPayment || (paymentMethod === "wallet" && (walletLoading || !walletHasEnough))}
            >
              {processingPayment ? "Verifying payment…" : `Pay ${naira(service.fee)}`}
            </button>
        </form>
      </div>
    </div>
  );
}

function ComplaintModal({ request, onClose, onSubmit }) {
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");
    try {
      const complaint = await onSubmit(request, {
        category: formData.get("category"),
        message: formData.get("message"),
      });
      setSubmitted(complaint);
    } catch (submissionError) {
      setError(submissionError.message || "Could not submit your report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="db-modal-back" onClick={onClose}>
      <div className="db-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="complaint-title">
        <button className="db-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>
        {!submitted ? (
          <form onSubmit={submit}>
            <span className="db-eyebrow">Request {request.id}</span>
            <h3 id="complaint-title">Report a transaction issue</h3>
            <p className="db-muted">{request.service} · {naira(request.amount)}</p>
            <div className="db-form-grid">
              <div className="db-field">
                <label htmlFor="complaint-category">Issue type</label>
                <select id="complaint-category" name="category" required defaultValue="">
                  <option value="" disabled>Select an issue</option>
                  <option>Payment problem</option>
                  <option>Request processing delay</option>
                  <option>Incorrect service or details</option>
                  <option>Document or download issue</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="db-field">
                <label htmlFor="complaint-message">What happened?</label>
                <textarea id="complaint-message" name="message" rows="4" maxLength="1000" required placeholder="Describe the issue so our support team can help." />
              </div>
            </div>
            <p className="db-muted db-complaint-note">Your report will be linked to transaction {request.id}.</p>
            {error && <p className="db-candidate-check db-candidate-check-error" role="alert">{error}</p>}
            <button type="submit" className="db-btn db-btn-block" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit complaint"}
            </button>
          </form>
        ) : (
          <div className="db-success">
            <span className="db-success-ic"><Ico n="check" s={28} /></span>
            <h3>Complaint recorded</h3>
            <p className="db-muted">
              Report <strong>{submitted.id}</strong> is saved and linked to {request.id}.
            </p>
            <button className="db-btn" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

function PaymentIssueModal({ onClose, onSubmit }) {
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!event.currentTarget.elements.receipt.files?.length) formData.delete("receipt");
    setSubmitting(true);
    setError("");
    try {
      const result = await onSubmit(formData);
      setSubmitted(result);
    } catch (submissionError) {
      setError(submissionError.message || "Could not submit your payment issue.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="db-modal-back" onClick={onClose}>
      <div className="db-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="payment-issue-title">
        <button className="db-modal-x" onClick={onClose} aria-label="Close"><Ico n="close" /></button>
        {!submitted ? (
          <form onSubmit={submit}>
            <span className="db-eyebrow">Payment support</span>
            <h3 id="payment-issue-title">Report a payment issue</h3>
            <p className="db-muted">Share the transaction details so our team can investigate.</p>
            <div className="db-form-grid">
              <div className="db-field">
                <label htmlFor="payment-issue-reference">Payment reference</label>
                <input id="payment-issue-reference" name="paymentReference" maxLength={100} required />
              </div>
              <div className="db-field">
                <label htmlFor="payment-issue-amount">Amount paid (₦)</label>
                <input id="payment-issue-amount" name="amountNaira" type="number" min="0.01" step="0.01" required />
              </div>
              <div className="db-field">
                <label htmlFor="payment-issue-date">Payment date</label>
                <input id="payment-issue-date" name="paymentDate" type="date" required />
              </div>
              <div className="db-field">
                <label htmlFor="payment-issue-category">Issue type</label>
                <select id="payment-issue-category" name="category" required defaultValue="">
                  <option value="" disabled>Select an issue</option>
                  <option value="account_debited_not_credited">Account debited, wallet not credited</option>
                  <option value="payment_successful_order_not_created">Payment successful, order not created</option>
                  <option value="payment_pending">Payment pending</option>
                  <option value="payment_deducted_failed">Payment deducted, transaction failed</option>
                  <option value="other">Other payment issue</option>
                </select>
              </div>
              <div className="db-field db-payment-issue-description">
                <label htmlFor="payment-issue-description">Describe the problem</label>
                <textarea id="payment-issue-description" name="description" rows="4" maxLength={2000} required />
              </div>
              <div className="db-field db-payment-issue-description">
                <label htmlFor="payment-issue-receipt">Receipt (optional)</label>
                <input id="payment-issue-receipt" name="receipt" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" />
                <small>PDF, JPG or PNG, up to 5 MB.</small>
              </div>
            </div>
            {error && <p className="db-candidate-check db-candidate-check-error" role="alert">{error}</p>}
            <button type="submit" className="db-btn db-btn-block" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit payment issue"}
            </button>
          </form>
        ) : (
          <div className="db-success">
            <span className="db-success-ic"><Ico n="check" s={28} /></span>
            <h3>Report submitted</h3>
            <p className="db-muted">Issue <strong>{String(submitted.id).slice(-8)}</strong> is now being tracked in Payment Issues.</p>
            <button className="db-btn" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   DASHBOARD
   Props:
   user, services, onDownload, onLogout
   ===================================================================== */
export default function Dashboard({
  user,
  onDownload,
  onLogout,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [requests, setRequests] = useState([]);
  const [docs, setDocs] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [formInitialValues, setFormInitialValues] = useState(null);
  const [complaintRequest, setComplaintRequest] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);
  const [requestActionId, setRequestActionId] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [totalAdded, setTotalAdded] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [paymentIssues, setPaymentIssues] = useState([]);
  const [paymentIssueModal, setPaymentIssueModal] = useState(false);
  const notificationIds = useRef(new Set());
  const [fundAmount, setFundAmount] = useState("");
  const [toast, setToast] = useState("");
  const [accountLoading, setAccountLoading] = useState(true);
  const [processingWallet, setProcessingWallet] = useState(false);

  const firstName = user.name.split(" ")[0];
  const unread = notifs.filter((n) => !n.read).length;

  const flash = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }, []);

  const loadAccountData = useCallback(async () => {
    const data = await getDashboardData();
    let issueData;
    try {
      issueData = await getPaymentIssues();
    } catch (error) {
      flash(`Payment issue reports could not be loaded: ${error.message}`);
    }
    const configuredServices = new Map(data.services.map((service) => [service.id, service]));
    setServices(DEFAULT_SERVICES.map((service) => {
      const configured = configuredServices.get(service.id);
      return {
        ...service,
        fee: configured?.feeKobo == null ? null : configured.feeKobo / 100,
        enabled: configured?.enabled === true,
      };
    }));
    setWalletBalance(data.wallet.balanceKobo / 100);
    setTotalAdded(data.summary.totalAddedKobo / 100);
    setTotalSpent(data.summary.totalSpentKobo / 100);
    setWalletTransactions(data.wallet.transactions.map((transaction) => ({
      id: transaction.id,
      reference: transaction.reference,
      description: transaction.description,
      amount: transaction.amountKobo / 100,
      processingFee: transaction.processingFeeKobo / 100,
      method: transaction.method,
      date: new Date(transaction.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    })));
    setRequests(data.requests.map((request) => ({
      ...request,
      amount: request.amountKobo / 100,
      date: new Date(request.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    })));
    setDocs(data.documents);
    const mappedNotifications = data.notifications.map((notification) => ({
      ...notification,
      time: notificationTime(notification.createdAt),
    }));
    notificationIds.current = new Set(mappedNotifications.map((notification) => String(notification.id)));
    setNotifs(mappedNotifications);
    setComplaints(data.complaints.map((complaint) => ({
      ...complaint,
      date: new Date(complaint.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    })));
    if (issueData) setPaymentIssues(issueData.issues);
  }, [flash]);

  useEffect(() => {
    let active = true;
    let failureReported = false;

    const refreshNotifications = async () => {
      try {
        const data = await getDashboardNotifications();
        if (!active) return;
        const mappedNotifications = data.notifications.map((notification) => ({
          ...notification,
          time: notificationTime(notification.createdAt),
        }));
        const hasNewPaymentUpdate = mappedNotifications.some((notification) =>
          ["payment_issue", "payment_refund"].includes(notification.type) &&
          !notificationIds.current.has(String(notification.id))
        );
        notificationIds.current = new Set(mappedNotifications.map((notification) => String(notification.id)));
        setNotifs(mappedNotifications);
        failureReported = false;
        if (hasNewPaymentUpdate) {
          try {
            const issueData = await getPaymentIssues();
            if (active) setPaymentIssues(issueData.issues);
          } catch (error) {
            if (active) flash(`Payment issue updates could not be loaded: ${error.message}`);
          }
        }
      } catch (error) {
        if (active && !failureReported) {
          flash(`Notifications could not be refreshed: ${error.message}`);
          failureReported = true;
        }
      }
    };

    const intervalId = window.setInterval(() => void refreshNotifications(), 30000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [flash]);

  const markNotificationsAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifs((current) => current.map((notification) => ({ ...notification, read: true })));
    } catch (error) {
      flash(error.message);
    }
  };

  useEffect(() => {
    let active = true;

    async function initializeDashboard() {
      const callbackParams = new URLSearchParams(window.location.search);
      const reference = callbackParams.get("reference") || callbackParams.get("trxref");
      let paymentResolved = false;

      try {
        if (reference) {
          const result = await verifyPayment(reference);
          if (result.status !== "success") {
            paymentResolved = result.status === "failed";
            throw new Error(
              result.status === "failed"
                ? "Paystack did not confirm the payment. No request or wallet credit was created."
                : "Payment is not confirmed yet. Refresh your dashboard shortly.",
            );
          }
          paymentResolved = true;
          if (active) flash("Payment confirmed.");
        }

        await loadAccountData();
      } catch (error) {
        if (active) flash(error.message);
      } finally {
        if (active) {
          setAccountLoading(false);
          if (reference && paymentResolved) {
            const remainingParams = new URLSearchParams(window.location.search);
            remainingParams.delete("reference");
            remainingParams.delete("trxref");
            setSearchParams(remainingParams, { replace: true });
          }
        }
      }
    }

    initializeDashboard();
    return () => {
      active = false;
    };
  }, [flash, loadAccountData, setSearchParams]);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let failureReported = false;

    const heartbeat = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await heartbeatStudentChat();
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

  const openService = (service, initialValues = null) => {
    if (!service.enabled || !Number.isSafeInteger(service.fee)) {
      flash("This service is unavailable until an admin sets its price.");
      return;
    }
    setFormInitialValues(initialValues);
    setSelected(service);
  };

  const closeService = () => {
    setSelected(null);
    setFormInitialValues(null);
  };

  const openAdmissionStatusService = () => {
    const admissionStatusService = services.find((service) => service.id === "s8");
    closeService();
    if (admissionStatusService) openService(admissionStatusService);
    else go("services");
  };

  /* ---- actions ---- */
  const saveRequestDetails = async (request, details) => {
    const result = await updateServiceRequestDetails(request.id, details);
    setRequests((current) => current.map((item) =>
      item.id === request.id ? { ...item, details: result.request.details } : item
    ));
    flash("Request details updated.");
  };

  const handleCancelRequest = async (request) => {
    const confirmed = window.confirm(
      `Cancel ${request.service}? ${naira(request.amount)} will be credited to your EduBridge Wallet.`,
    );
    if (!confirmed || requestActionId) return;

    setRequestActionId(request.id);
    try {
      const result = await cancelServiceRequest(request.id);
      setRequests((current) => current.map((item) =>
        item.id === request.id ? { ...item, status: result.request.status } : item
      ));
      setWalletBalance(result.balanceKobo / 100);
      setTotalSpent((current) => Math.max(0, current - request.amount));
      setWalletTransactions((current) => [{
        id: result.refund.id,
        reference: result.refund.reference,
        description: result.refund.description,
        amount: result.refund.amountKobo / 100,
        processingFee: result.refund.processingFeeKobo / 100,
        method: result.refund.method,
        date: new Date(result.refund.createdAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      }, ...current].slice(0, 100));
      setNotifs((current) => [{
        ...result.notification,
        time: notificationTime(result.notification.createdAt),
      }, ...current].slice(0, 100));
      flash(`${naira(result.refund.amountKobo / 100)} has been refunded to your EduBridge Wallet.`);
    } catch (error) {
      flash(error.message);
    } finally {
      setRequestActionId("");
    }
  };

  const requestPayment = async (service, values, method) => {
    if (method === "wallet") {
      const result = await payForServiceFromWallet(service.id, values);
      setWalletBalance(result.balanceKobo / 100);
      closeService();
      flash("Wallet payment confirmed. Your request has been sent.");
      try {
        await loadAccountData();
      } catch {
        flash("Payment confirmed, but the dashboard could not refresh. Reload to see the request.");
      }
      return true;
    }

    const checkout = await initializePayment("service_payment", {
      serviceId: service.id,
      details: values,
    });
    window.location.assign(checkout.authorizationUrl);
    return true;
  };

  const fundWalletForRequest = () => {
    closeService();
    go("wallet");
    flash("Fund your wallet, then select the service again.");
  };

  const fundWithPaystack = async () => {
    const amountNaira = Number(fundAmount);
    if (!Number.isSafeInteger(amountNaira) || amountNaira < 100 || !Number.isSafeInteger(amountNaira * 102)) {
      flash("Enter a whole-naira wallet funding amount of at least ₦100.");
      return;
    }

    setProcessingWallet(true);
    try {
      const checkout = await initializePayment("wallet_funding", { amountNaira });
      window.location.assign(checkout.authorizationUrl);
    } catch (error) {
      flash(error.message);
    } finally {
      setProcessingWallet(false);
    }
  };

  const createComplaint = async (request, values) => {
    const complaint = await createComplaintRequest(request.id, values);
    const formattedComplaint = {
      ...complaint,
      date: new Date(complaint.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    setComplaints((items) => [formattedComplaint, ...items]);
    setNotifs((items) => [{
      ...complaint.notification,
      time: notificationTime(complaint.notification.createdAt),
    }, ...items]);
    return formattedComplaint;
  };

  const createPaymentIssue = async (formData) => {
    const result = await submitPaymentIssue(formData);
    setPaymentIssues((current) => [result.issue, ...current]);
    flash("Payment issue submitted.");
    return result.issue;
  };

  const download = (docOrReq) => {
    const doc = docs.find((d) => d.id === docOrReq.id || d.ref === docOrReq.id) || docOrReq;
    if (onDownload) onDownload(doc);
    else if (doc.ref) {
      downloadRequestDocument(doc.ref)
        .then((file) => {
          const url = URL.createObjectURL(file);
          const link = document.createElement("a");
          link.href = url;
          link.download = doc.fileName || `${doc.name}.pdf`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        })
        .catch((error) => flash(error.message));
    } else {
      flash("No completed document is available for this request.");
    }
  };

  /* ---- derived ---- */
  const stats = useMemo(
    () => ({
      total: requests.length,
      progress: requests.filter((r) => r.status === "In Progress").length,
      done: requests.filter((r) => r.status === "Completed").length,
    }),
    [requests]
  );

  const filteredServices = services.filter(
    (s) =>
      (cat === "All" || s.cat === cat) &&
      s.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const filteredRequests =
    statusFilter === "All" ? requests : requests.filter((r) => r.status === statusFilter);
  const fundingAmountNaira = Number(fundAmount);
  const fundingAmountValid =
    Number.isSafeInteger(fundingAmountNaira) &&
    fundingAmountNaira >= 100 &&
    Number.isSafeInteger(fundingAmountNaira * 102);
  const fundingFeeNaira = fundingAmountValid ? fundingAmountNaira * 0.02 : 0;

  const nav = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "services", label: "Services", icon: "grid" },
    { id: "requests", label: "My Requests", icon: "list" },
    { id: "documents", label: "Documents", icon: "file" },
    { id: "payments", label: "Payments", icon: "card" },
    { id: "payment-issues", label: "Payment Issues", icon: "headset", badge: paymentIssues.filter((issue) => issue.status === "Submitted").length },
    { id: "wallet", label: "Wallet", icon: "wallet" },
    { id: "notifications", label: "Notifications", icon: "bell", badge: unread },
    { id: "support", label: "Live chat", icon: "chat" },
    { id: "profile", label: "Profile", icon: "user" },
  ];

  const selectedView = searchParams.get("view");
  const view = nav.some((item) => item.id === selectedView) ? selectedView : "overview";
  const titles = Object.fromEntries(nav.map((n) => [n.id, n.label]));

  /* =================================================================
     VIEWS
     ================================================================= */
  const Overview = (
    <>
      <section className="db-hero">
        <div>
          <h2>Welcome back, {firstName}</h2>
          <p>Pick a service, make your payment and track every request from here.</p>
        </div>
        <button className="db-btn db-btn-mint" onClick={() => go("services")}>
          Explore services <Ico n="arrow" s={16} />
        </button>
      </section>

      <section className="db-wallet-summary">
        <div>
          <span><Ico n="wallet" s={18} /> Wallet balance</span>
          <strong>{accountLoading ? "Loading…" : naira(walletBalance)}</strong>
        </div>
        <button className="db-btn db-btn-mint" onClick={() => go("wallet")}>Fund wallet</button>
      </section>

      <section className="db-financial-summary" aria-label="Payment totals">
        <div className="db-card db-financial-stat">
          <span>Total added to wallet</span>
          <strong>{accountLoading ? "Loading…" : naira(totalAdded)}</strong>
          <small>Confirmed wallet top-ups</small>
        </div>
        <div className="db-card db-financial-stat">
          <span>Total spent</span>
          <strong>{accountLoading ? "Loading…" : naira(totalSpent)}</strong>
          <small>Service payments by Wallet or Paystack</small>
        </div>
      </section>

      <section className="db-stats">
        {[
          { label: "Total requests", value: stats.total, icon: "list", tone: "navy" },
          { label: "In progress", value: stats.progress, icon: "clock", tone: "teal" },
          { label: "Completed", value: stats.done, icon: "check", tone: "mint" },
        ].map((s) => (
          <div className="db-card db-stat" key={s.label}>
            <span className={`db-stat-ic db-tone-${s.tone}`}><Ico n={s.icon} /></span>
            <div>
              <strong>{s.value}</strong>
              <small>{s.label}</small>
            </div>
          </div>
        ))}
      </section>

      <section className="db-card db-block">
        <div className="db-block-head">
          <h3>Quick services</h3>
          <button className="db-link" onClick={() => go("services")}>View all</button>
        </div>
        <div className="db-quick">
          {services.slice(0, 6).map((s) => (
            <button key={s.id} className="db-quick-item" disabled={!s.enabled} onClick={() => openService(s)}>
              <span className="db-ic"><Ico n={s.icon} /></span>
              <span>{s.title}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="db-two">
        <section className="db-card db-block db-two-main">
          <div className="db-block-head">
            <h3>Recent requests</h3>
            <button className="db-link" onClick={() => go("requests")}>View all</button>
          </div>
          <RequestTable items={requests.slice(0, 4)} onDownload={download} onComplain={setComplaintRequest} docs={docs} />
        </section>

        <section className="db-card db-block">
          <div className="db-block-head">
            <h3>Notifications</h3>
            <button className="db-link" onClick={() => go("notifications")}>View all</button>
          </div>
          {notifs.length ? (
            <ul className="db-notifs db-notifs-compact">
              {notifs.slice(0, 3).map((n) => (
                <li key={n.id} className={n.read ? "" : "is-unread"}>
                  <span className="db-dot" />
                  <div>
                    <strong>{n.title}</strong>
                    <p>{n.text}</p>
                    <small>{n.time}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="db-empty">No notifications yet.</div>
          )}
        </section>
      </div>
    </>
  );

  const Services = (
    <>
      <div className="db-toolbar">
        <div className="db-search">
          <Ico n="search" s={18} />
          <input placeholder="Search services…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="db-tabs">
          {CATEGORIES.map((c) => (
            <button key={c} className={cat === c ? "is-active" : ""} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      </div>

      {filteredServices.length ? (
        <div className="db-svc-grid">
          {filteredServices.map((s) => (
            <article className="db-card db-svc" key={s.id}>
              <span className="db-ic"><Ico n={s.icon} /></span>
              <small className="db-eyebrow">{s.cat}</small>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
              <div className="db-svc-foot">
                <strong>{s.fee == null ? "Price not set" : naira(s.fee)}</strong>
                <button className="db-btn db-btn-sm" disabled={!s.enabled} onClick={() => openService(s)}>
                  {s.enabled ? "Select" : "Unavailable"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="db-empty">No services match your search.</div>
      )}
    </>
  );

  const Requests = (
    <section className="db-card db-block">
      <div className="db-tabs db-tabs-inline">
        {["All", "In Progress", "Completed", "Rejected", "Cancelled"].map((s) => (
          <button key={s} className={statusFilter === s ? "is-active" : ""} onClick={() => setStatusFilter(s)}>{s}</button>
        ))}
      </div>
      <RequestTable
        items={filteredRequests}
        onDownload={download}
        onComplain={setComplaintRequest}
        onEdit={setEditingRequest}
        onCancel={handleCancelRequest}
        actionRequestId={requestActionId}
        allowRequestActions
        docs={docs}
      />
    </section>
  );

  const Documents = (
    <section className="db-card db-block">
      {docs.length ? (
        <ul className="db-docs">
          {docs.map((d) => (
            <li key={d.id}>
              <span className="db-ic"><Ico n="file" /></span>
              <div>
                <strong>{d.name}</strong>
                <small>{d.ref} · {d.date}</small>
              </div>
              <button className="db-btn db-btn-sm db-btn-outline" onClick={() => download(d)}>
                <Ico n="download" s={15} /> Download
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="db-empty">Completed documents will appear here.</div>
      )}
    </section>
  );

  const Payments = (
    <section className="db-card db-block">
      <div className="db-table">
        <div className="db-row db-row-head db-row-pay">
          <div className="db-cell">Service</div>
          <div className="db-cell">Date</div>
          <div className="db-cell">Amount</div>
          <div className="db-cell">Payment</div>
          <div className="db-cell" />
        </div>
        {requests.length ? requests.map((r) => (
            <div className="db-row db-row-pay" key={r.id}>
              <div className="db-cell db-cell-main"><strong>{r.service}</strong><small>{r.id}</small></div>
              <div className="db-cell" data-label="Date">{r.date}</div>
              <div className="db-cell" data-label="Amount">{naira(r.amount)}</div>
              <div className="db-cell" data-label="Payment">
                <span className="db-badge db-badge-done">
                  {r.status === "Cancelled" ? "Refunded to wallet" : "Paid"}
                </span>
                {r.paymentMethod && <small className="db-payment-method">{r.paymentMethod}</small>}
              </div>
              <div className="db-cell db-cell-act">
                <button className="db-btn db-btn-sm db-btn-outline" onClick={() => setComplaintRequest(r)}>
                  <Ico n="headset" s={15} /> Report issue
                </button>
              </div>
            </div>
          )) : (
            <div className="db-empty">Payments will appear here after a confirmed checkout.</div>
          )}
      </div>
      <div className="db-block-head db-complaints-head">
        <h3>Service request reports</h3>
        <small>{complaints.length} submitted</small>
      </div>
      {complaints.length ? (
        <ul className="db-wallet-transactions">
          {complaints.map((complaint) => (
            <li key={complaint.id}>
              <span className="db-transaction-icon"><Ico n="headset" /></span>
              <div>
                <strong>{complaint.category}</strong>
                <small>{complaint.service} · {complaint.requestId} · {complaint.date}</small>
              </div>
              <span className="db-badge db-badge-progress">{complaint.status}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="db-muted db-complaint-empty">Reports you submit against a transaction will appear here.</p>
      )}
    </section>
  );

  const PaymentIssues = (
    <section className="db-card db-block">
      <div className="db-block-head db-payment-issues-head">
        <div>
          <h3>Payment issue reports</h3>
          <small>{paymentIssues.length} submitted</small>
        </div>
        <button className="db-btn db-btn-sm" onClick={() => setPaymentIssueModal(true)}>
          Report a payment issue
        </button>
      </div>
      {paymentIssues.length ? (
        <ul className="db-payment-issues">
          {paymentIssues.map((issue) => {
            const statusClass = issue.status === "Resolved" || issue.status === "Payment Confirmed"
              ? "done"
              : issue.status === "Rejected" ? "rejected" : "progress";
            return (
              <li key={issue.id}>
                <div className="db-payment-issue-top">
                  <div>
                    <strong>{PAYMENT_ISSUE_LABELS[issue.category] || "Payment issue"}</strong>
                    <small>{issue.paymentReference} · {new Date(issue.paymentDate).toLocaleDateString("en-GB")}</small>
                  </div>
                  <span className={`db-badge db-badge-${statusClass}`}>{issue.status}</span>
                </div>
                <p>{issue.description}</p>
                {issue.adminResponse && (
                  <div className="db-payment-issue-response">
                    <strong>Administrator response</strong>
                    <span>{issue.adminResponse}</span>
                  </div>
                )}
                {issue.resolutionDetails && (
                  <div className="db-payment-issue-response">
                    <strong>Resolution</strong>
                    <span>{issue.resolutionDetails}</span>
                  </div>
                )}
                <small className="db-payment-issue-meta">
                  Reported {new Date(issue.createdAt).toLocaleDateString("en-GB")}
                  {issue.hasReceipt ? " · Receipt attached" : ""}
                  {" · "}{naira(issue.amountKobo / 100)}
                </small>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="db-empty">Payment reports and administrator updates will appear here.</div>
      )}
    </section>
  );

  const Wallet = (
    <div className="db-wallet-page">
      <section className="db-wallet-hero">
        <div>
          <span><Ico n="wallet" s={18} /> EduBridge Wallet</span>
          <h2>{accountLoading ? "Loading…" : naira(walletBalance)}</h2>
          <p>Use your confirmed wallet balance to pay for EduBridge services.</p>
        </div>
      </section>

      <div className="db-two db-wallet-columns">
        <section className="db-card db-block">
          <div className="db-block-head"><h3>Fund your wallet</h3></div>
          <p className="db-muted">Choose an amount and complete a secure Paystack checkout.</p>
          <div className="db-field db-wallet-amount">
            <label htmlFor="wallet-fund-amount">Amount (minimum ₦100)</label>
            <input
              id="wallet-fund-amount"
              type="number"
              min="100"
              step="100"
              placeholder="e.g. 5000"
              value={fundAmount}
              onChange={(event) => setFundAmount(event.target.value)}
            />
          </div>
          {fundingAmountValid && (
            <div className="db-fee db-wallet-fee-breakdown">
              <span>Wallet credit</span>
              <strong>{naira(fundingAmountNaira)}</strong>
              <span>Processing fee (2%)</span>
              <strong>{naira(fundingFeeNaira)}</strong>
              <span>Total charged</span>
              <strong>{naira(fundingAmountNaira + fundingFeeNaira)}</strong>
            </div>
          )}
          <div className="db-wallet-fund-actions">
            <button className="db-btn db-btn-block" disabled={processingWallet || accountLoading} onClick={fundWithPaystack}>
              <Ico n="card" s={16} /> {processingWallet ? "Opening Paystack…" : "Fund with Paystack"}
            </button>
          </div>
          <small className="db-wallet-disclaimer">A 2% processing fee applies to wallet funding. Your requested amount is credited only after Paystack confirms payment.</small>
        </section>

        <section className="db-card db-block">
          <div className="db-block-head"><h3>Pay for a service</h3></div>
          <p className="db-muted">Choose a service and select either your EduBridge Wallet balance or Paystack at checkout.</p>
          <button className="db-btn db-btn-outline db-help" onClick={() => go("services")}>
            Browse services <Ico n="arrow" s={16} />
          </button>
          <div className="db-wallet-tip">
            <strong>Wallet payment</strong>
            <span>Your balance is checked and updated securely when you pay for a service.</span>
          </div>
        </section>
      </div>

      <section className="db-card db-block">
        <div className="db-block-head">
          <h3>Wallet transactions</h3>
          <small>{walletTransactions.length} transactions</small>
        </div>
        {walletTransactions.length ? (
          <ul className="db-wallet-transactions">
            {walletTransactions.map((transaction) => (
              <li key={transaction.id}>
                <span className="db-transaction-icon"><Ico n={transaction.amount > 0 ? "arrow" : "card"} /></span>
                <div>
                  <strong>{transaction.description}</strong>
                  <small>
                    {transaction.reference} · {transaction.date} · {transaction.method}
                    {transaction.processingFee > 0 && ` · Processing fee ${naira(transaction.processingFee)}`}
                  </small>
                </div>
                <strong className={transaction.amount > 0 ? "db-amount-credit" : "db-amount-debit"}>
                  {transaction.amount > 0 ? "+" : "−"}{naira(Math.abs(transaction.amount))}
                </strong>
              </li>
            ))}
          </ul>
        ) : (
          <div className="db-empty">Wallet transactions will appear here.</div>
        )}
      </section>
    </div>
  );

  const Notifications = (
    <section className="db-card db-block">
      <div className="db-block-head">
        <h3>All notifications</h3>
        {unread > 0 && (
          <button className="db-link" onClick={markNotificationsAsRead}>
            Mark all as read
          </button>
        )}
      </div>
      {notifs.length ? (
        <ul className="db-notifs">
          {notifs.map((n) => (
            <li key={n.id} className={n.read ? "" : "is-unread"}>
              <span className="db-dot" />
              <div>
                <strong>{n.title}</strong>
                <p>{n.text}</p>
                <small>{n.time}</small>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="db-empty">No notifications yet.</div>
      )}
    </section>
  );

  const Profile = (
    <div className="db-two">
      <section className="db-card db-block db-profile">
        <span className="db-avatar db-avatar-lg">{firstName.charAt(0).toUpperCase()}</span>
        <h3>{user.name}</h3>
        <p className="db-muted">{user.email}</p>
        <button className="db-btn db-btn-outline" onClick={() => onLogout?.()}>
          <Ico n="logout" s={16} /> Log out
        </button>
      </section>
      <section className="db-card db-block">
        <div className="db-block-head"><h3>Need help?</h3></div>
        <p className="db-muted">Our student support team is here for questions about your requests.</p>
        <a className="db-btn db-btn-outline db-help" href={whatsappSupportLink()} target="_blank" rel="noreferrer">
          <Ico n="headset" s={16} /> WhatsApp support
        </a>
      </section>
    </div>
  );

  const views = {
    overview: Overview,
    services: Services,
    requests: Requests,
    documents: Documents,
    payments: Payments,
    "payment-issues": PaymentIssues,
    wallet: Wallet,
    notifications: Notifications,
    support: <SupportChat mode="student" />,
    profile: Profile,
  };

  /* =================================================================
     LAYOUT
     ================================================================= */
  return (
    <div className="db-page">
      <aside className={`db-side ${drawer ? "is-open" : ""}`}>
        <a href="/" className="db-logo">
          <img
            className="db-logo-image"
            src="/logo.png"
            alt="Richson EduBridge — Your Education. Simplified."
          />
        </a>

        <nav className="db-nav">
          {nav.map((n) => (
            <button key={n.id} className={view === n.id ? "is-active" : ""} onClick={() => go(n.id)}>
              <Ico n={n.icon} />
              <span>{n.label}</span>
              {n.badge > 0 && <b className="db-nav-badge">{n.badge}</b>}
            </button>
          ))}
        </nav>

        <button className="db-logout" onClick={() => onLogout?.()}>
          <Ico n="logout" /> <span>Log out</span>
        </button>
      </aside>

      {drawer && <div className="db-scrim" onClick={() => setDrawer(false)} />}

      <div className="db-main">
        <header className="db-top">
          <button className="db-icon-btn db-menu" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Ico n="menu" />
          </button>
          <div className="db-top-title">
            <h1>{titles[view]}</h1>
          </div>
          <div className="db-top-actions">
            <button className="db-icon-btn" onClick={() => go("notifications")} aria-label="Notifications">
              <Ico n="bell" />
              {unread > 0 && <span className="db-bell-dot" />}
            </button>
            <button className="db-user" onClick={() => go("profile")}>
              <span className="db-avatar">{firstName.charAt(0).toUpperCase()}</span>
              <span className="db-user-name">{user.name}</span>
            </button>
          </div>
        </header>

        <main className="db-content" key={view}>{views[view]}</main>
      </div>

      {selected && (
        <RequestModal
          service={selected}
          initialValues={formInitialValues}
          walletBalance={walletBalance}
          walletLoading={accountLoading}
          onClose={closeService}
          onSubmit={requestPayment}
          onFundWallet={fundWalletForRequest}
          onCheckAdmissionStatus={openAdmissionStatusService}
        />
      )}

      {editingRequest && (
        <EditRequestModal
          request={editingRequest}
          onClose={() => setEditingRequest(null)}
          onSave={saveRequestDetails}
        />
      )}

      {complaintRequest && (
        <ComplaintModal
          request={complaintRequest}
          onClose={() => setComplaintRequest(null)}
          onSubmit={createComplaint}
        />
      )}

      {paymentIssueModal && (
        <PaymentIssueModal
          onClose={() => setPaymentIssueModal(false)}
          onSubmit={createPaymentIssue}
        />
      )}

      {toast && <div className="db-toast" role="status">{toast}</div>}
    </div>
  );
}