import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, RefreshCw, Edit2, Mail, MessageCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { orderAPI } from "../../services/api.js";
import { PageLoader, EmptyState, Modal, Button, StatusBadge } from "../ui/index.jsx";
import toast from "react-hot-toast";

const PAYMENT_STATUSES = ["","pending","paid","refunded","cancelled"];
const DELIVERY_STATUSES = ["","pending","delivered","needs_action"];

export default function Orders() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState({ paymentStatus:"", deliveryStatus:"", search:"" });
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.paymentStatus)  params.paymentStatus  = filter.paymentStatus;
      if (filter.deliveryStatus) params.deliveryStatus = filter.deliveryStatus;
      if (filter.search)         params.search         = filter.search;
      const { data } = await orderAPI.list(params);
      setOrders(data.orders || []);
    } catch { toast.error("Failed to load"); }
    finally { setLoading(false); }
  };

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [filter]);

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.5rem", flexWrap:"wrap", gap:10 }}>
        <div>
          <p className="section-tag">Orders</p>
          <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", color:"#0a0a0a" }}>All Orders</h1>
        </div>
        <Button variant="ghost" onClick={load}><RefreshCw style={{ width:13, height:13 }}/>Refresh</Button>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:"1.25rem", flexWrap:"wrap" }}>
        <div style={{ position:"relative", flex:1, minWidth:220 }}>
          <Search style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", width:14, height:14, color:"#a1a1aa", pointerEvents:"none" }}/>
          <input className="input" style={{ paddingLeft:36 }} placeholder="Search by order #, name, email..."
            value={filter.search} onChange={e=>setFilter(f=>({...f,search:e.target.value}))}/>
        </div>
        <select className="input" style={{ width:"auto", minWidth:140 }} value={filter.paymentStatus} onChange={e=>setFilter(f=>({...f,paymentStatus:e.target.value}))}>
          {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{s ? `Payment: ${s}` : "All payment status"}</option>)}
        </select>
        <select className="input" style={{ width:"auto", minWidth:140 }} value={filter.deliveryStatus} onChange={e=>setFilter(f=>({...f,deliveryStatus:e.target.value}))}>
          {DELIVERY_STATUSES.map(s => <option key={s} value={s}>{s ? `Delivery: ${s}` : "All delivery status"}</option>)}
        </select>
      </div>

      {loading ? <PageLoader/> : orders.length === 0 ? (
        <EmptyState title="No orders found" message="Try clearing filters or wait for your first sale!"/>
      ) : (
        <div className="card" style={{ overflow:"hidden" }}>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"0.825rem" }}>
              <thead>
                <tr style={{ background:"#fafafa" }}>
                  {["Order","Customer","Project","Tier","Amount","Payment","Delivery","Date","Action"].map(h => (
                    <th key={h} style={{ padding:"0.75rem 1rem", textAlign:"left", color:"#71717a", fontWeight:500, fontSize:"0.7rem", textTransform:"uppercase", letterSpacing:"0.05em", whiteSpace:"nowrap", borderBottom:"1px solid #e4e4e7" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id} style={{ borderBottom:"1px solid #f4f4f5" }}>
                    <td style={{ padding:"0.75rem 1rem", fontFamily:"'JetBrains Mono',monospace", fontSize:"0.75rem", color:"#7c3aed", fontWeight:600, whiteSpace:"nowrap" }}>{o.orderNumber}</td>
                    <td style={{ padding:"0.75rem 1rem" }}>
                      <p style={{ color:"#0a0a0a", fontWeight:500 }}>{o.fullName}</p>
                      <p style={{ color:"#71717a", fontSize:"0.7rem" }}>{o.email}</p>
                    </td>
                    <td style={{ padding:"0.75rem 1rem", color:"#3f3f46" }}>{o.projectName}</td>
                    <td style={{ padding:"0.75rem 1rem" }}><span className="badge badge-violet">{o.tierLabel}</span></td>
                    <td style={{ padding:"0.75rem 1rem", fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:700, color:"#0a0a0a" }}>₹{o.amount?.toLocaleString("en-IN")}</td>
                    <td style={{ padding:"0.75rem 1rem" }}><StatusBadge status={o.paymentStatus}/></td>
                    <td style={{ padding:"0.75rem 1rem" }}><StatusBadge status={o.deliveryStatus}/></td>
                    <td style={{ padding:"0.75rem 1rem", color:"#71717a", fontSize:"0.75rem", whiteSpace:"nowrap" }}>
                      {new Date(o.createdAt).toLocaleString("en-IN",{ day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" })}
                    </td>
                    <td style={{ padding:"0.75rem 1rem" }}>
                      <Button variant="ghost" onClick={()=>setEditing(o)} style={{ minHeight:30, padding:"0 10px", fontSize:"0.75rem" }}>
                        <Edit2 style={{ width:11, height:11 }}/>Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {editing && <OrderEditModal order={editing} onClose={()=>setEditing(null)} onSaved={() => { setEditing(null); load(); }}/>}
      </AnimatePresence>
    </div>
  );
}

function OrderEditModal({ order, onClose, onSaved }) {
  const [form, setForm] = useState({
    paymentStatus:    order.paymentStatus,
    deliveryStatus:   order.deliveryStatus,
    paymentNotes:     order.paymentNotes || "",
    adminNotes:       order.adminNotes || "",
    zoomBookingLink:  order.zoomBookingLink || "",
    customDocsLink:   order.customDocsLink || "",
    githubInviteSent: order.githubInviteSent || false,
  });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await orderAPI.update(order._id, form);
      toast.success(form.deliveryStatus === "delivered" && order.deliveryStatus !== "delivered"
        ? "Order delivered & email sent!" : "Order updated");
      onSaved();
    } catch (err) { toast.error("Update failed"); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={`Order ${order.orderNumber}`} onClose={onClose} width={560}>
      <div style={{ background:"#fafafa", borderRadius:8, padding:"0.875rem 1rem", marginBottom:14, fontSize:"0.825rem" }}>
        <p style={{ fontWeight:600, color:"#0a0a0a", marginBottom:4 }}>{order.fullName} • {order.projectName}</p>
        <p style={{ color:"#71717a" }}>{order.email} · {order.phone}</p>
        {order.college && <p style={{ color:"#71717a", marginTop:2 }}>{order.college}</p>}
        {order.notes && <p style={{ color:"#52525b", marginTop:6, fontStyle:"italic" }}>"{order.notes}"</p>}
        <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.25rem", fontWeight:700, color:"#7c3aed", marginTop:8 }}>₹{order.amount?.toLocaleString("en-IN")} <span style={{ fontSize:"0.7rem", color:"#71717a", fontWeight:400 }}>({order.tierLabel})</span></p>

        <div style={{ display:"flex", gap:6, marginTop:10 }}>
          <a href={`https://wa.me/91${order.phone.replace(/\D/g,"")}`} target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ minHeight:32, padding:"0 10px", fontSize:"0.7rem" }}>
            <MessageCircle style={{ width:11, height:11 }}/>WhatsApp
          </a>
          <a href={`mailto:${order.email}`} className="btn-ghost" style={{ minHeight:32, padding:"0 10px", fontSize:"0.7rem" }}>
            <Mail style={{ width:11, height:11 }}/>Email
          </a>
        </div>
      </div>

      <form onSubmit={save} style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label className="label">Payment Status</label>
            <select className="input" value={form.paymentStatus} onChange={e=>setForm(f=>({...f,paymentStatus:e.target.value}))}>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="label">Delivery Status</label>
            <select className="input" value={form.deliveryStatus} onChange={e=>setForm(f=>({...f,deliveryStatus:e.target.value}))}>
              <option value="pending">Pending</option>
              <option value="delivered">Delivered (will email customer)</option>
              <option value="needs_action">Needs Action</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Zoom / Calendly Booking Link (for tiers with calls)</label>
          <input className="input" placeholder="https://calendly.com/yourname/30min"
            value={form.zoomBookingLink} onChange={e=>setForm(f=>({...f,zoomBookingLink:e.target.value}))}/>
        </div>

        <div>
          <label className="label">Custom Docs Link (override default project docs)</label>
          <input className="input" placeholder="https://drive.google.com/..."
            value={form.customDocsLink} onChange={e=>setForm(f=>({...f,customDocsLink:e.target.value}))}/>
        </div>

        <div>
          <label className="label">Payment Notes (UPI ref, screenshot link, etc.)</label>
          <input className="input" value={form.paymentNotes} onChange={e=>setForm(f=>({...f,paymentNotes:e.target.value}))}/>
        </div>

        <div>
          <label className="label">Internal Admin Notes</label>
          <textarea className="input" rows={2} style={{ resize:"vertical" }} value={form.adminNotes} onChange={e=>setForm(f=>({...f,adminNotes:e.target.value}))}/>
        </div>

        <label style={{ display:"flex", alignItems:"center", gap:10, padding:"0.75rem 1rem", border:"1px solid #e4e4e7", borderRadius:8, cursor:"pointer", background: form.githubInviteSent ? "#ecfdf5" : "transparent" }}>
          <input type="checkbox" checked={form.githubInviteSent} onChange={e=>setForm(f=>({...f,githubInviteSent:e.target.checked}))} style={{ width:16, height:16, accentColor:"#7c3aed" }}/>
          <div>
            <p style={{ fontSize:"0.85rem", fontWeight:500, color:"#0a0a0a" }}>GitHub repo invite sent</p>
            <p style={{ fontSize:"0.7rem", color:"#71717a" }}>Manual checklist — confirm you've added them as collaborator</p>
          </div>
        </label>

        {form.deliveryStatus === "delivered" && order.deliveryStatus !== "delivered" && (
          <div style={{ background:"#fef3c7", border:"1px solid #fde68a", borderRadius:8, padding:"0.75rem 1rem" }}>
            <p style={{ fontSize:"0.8rem", color:"#78350f", lineHeight:1.55 }}>
              <strong>📧 Saving will trigger an email</strong> to <strong>{order.email}</strong> with GitHub link, docs, and Zoom link. Make sure all links are set above before saving.
            </p>
          </div>
        )}

        <div style={{ display:"flex", justifyContent:"flex-end", gap:8, marginTop:6 }}>
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}
