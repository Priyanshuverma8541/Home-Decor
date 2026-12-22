import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingBag, IndianRupee, Users, Calendar, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { orderAPI, leadAPI } from "../../services/api.js";
import { StatCard, PageLoader, EmptyState, StatusBadge } from "../ui/index.jsx";
import toast from "react-hot-toast";

const fd = (d=0) => ({ initial:{opacity:0,y:14}, animate:{opacity:1,y:0}, transition:{duration:.4,delay:d} });

export default function Dashboard() {
  const [orderStats, setOrderStats] = useState(null);
  const [leadStats,  setLeadStats]  = useState(null);
  const [recent,     setRecent]     = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    Promise.all([
      orderAPI.stats(),
      leadAPI.stats(),
      orderAPI.list({ limit: 5 }),
    ]).then(([os, ls, ro]) => {
      setOrderStats(os.data);
      setLeadStats(ls.data);
      setRecent(ro.data.orders || []);
    }).catch(() => toast.error("Failed to load dashboard"))
    .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader/>;

  const newLeads = leadStats?.byStatus?.find(s => s._id === "new")?.count || 0;
  const monthRev = orderStats?.stats?.monthRevenue || 0;

  return (
    <div>
      <motion.div {...fd(0)} style={{ marginBottom:"1.75rem" }}>
        <p className="section-tag">Dashboard</p>
        <h1 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1.75rem", color:"#0a0a0a" }}>Welcome back!</h1>
        <p style={{ fontSize:"0.875rem", color:"#71717a", marginTop:4 }}>Here's how BuildHub is performing today.</p>
      </motion.div>

      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:"0.875rem", marginBottom:"1.5rem" }} className="dash-stats">
        <motion.div {...fd(.05)}><StatCard label="Month Revenue"  value={`₹${monthRev.toLocaleString("en-IN")}`} sub="From paid orders"            color="#10b981" icon={IndianRupee}/></motion.div>
        <motion.div {...fd(.1)}> <StatCard label="Total Orders"   value={orderStats?.stats?.total||0}            sub={`${orderStats?.stats?.todayCount||0} today`} color="#7c3aed" icon={ShoppingBag}/></motion.div>
        <motion.div {...fd(.15)}><StatCard label="Pending Payment" value={orderStats?.stats?.pending||0}          sub="Need to verify"              color="#f59e0b" icon={AlertCircle}/></motion.div>
        <motion.div {...fd(.2)}> <StatCard label="New Leads"      value={newLeads}                                sub="Awaiting contact"            color="#3b82f6" icon={Users}/></motion.div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:"1.25rem" }} className="dash-grid">
        {/* Recent orders */}
        <motion.div {...fd(.25)} className="card" style={{ overflow:"hidden" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"1rem 1.25rem", borderBottom:"1px solid #e4e4e7" }}>
            <div>
              <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1rem", color:"#0a0a0a", marginBottom:2 }}>Recent Orders</h2>
              <p style={{ fontSize:"0.75rem", color:"#71717a" }}>Last 5 orders received</p>
            </div>
            <Link to="/orders" style={{ display:"flex", alignItems:"center", gap:4, fontSize:"0.8rem", color:"#7c3aed", textDecoration:"none" }}>View all <ArrowRight style={{ width:13, height:13 }}/></Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No orders yet" message="Once you launch and someone purchases, you'll see them here."/>
          ) : (
            <div>
              {recent.map(o => (
                <div key={o._id} style={{ display:"flex", alignItems:"center", gap:12, padding:"0.875rem 1.25rem", borderBottom:"1px solid #f4f4f5" }}>
                  <div style={{ minWidth:0, flex:1 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:2 }}>
                      <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.75rem", color:"#7c3aed", fontWeight:600 }}>{o.orderNumber}</span>
                      <StatusBadge status={o.paymentStatus}/>
                    </div>
                    <p style={{ fontSize:"0.825rem", color:"#0a0a0a", fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{o.fullName} — {o.projectName}</p>
                    <p style={{ fontSize:"0.7rem", color:"#71717a", marginTop:1 }}>{o.tierLabel}</p>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.95rem", fontWeight:700, color:"#0a0a0a" }}>₹{o.amount?.toLocaleString("en-IN")}</p>
                    <p style={{ fontSize:"0.65rem", color:"#a1a1aa", marginTop:1 }}>{new Date(o.createdAt).toLocaleString("en-IN",{ hour:"2-digit", minute:"2-digit", day:"numeric", month:"short" })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Top projects */}
        <motion.div {...fd(.3)} className="card" style={{ padding:"1rem 1.25rem" }}>
          <h2 style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"1rem", color:"#0a0a0a", marginBottom:"0.875rem" }}>Top Selling Projects</h2>
          {!orderStats?.byProject?.length ? (
            <p style={{ fontSize:"0.8rem", color:"#a1a1aa", padding:"1rem 0", textAlign:"center" }}>No data yet</p>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {orderStats.byProject.slice(0,5).map(({ _id, count, revenue }) => (
                <div key={_id} style={{ display:"flex", alignItems:"center", gap:10, padding:"0.5rem 0", borderBottom:"1px solid #f4f4f5" }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:"0.825rem", color:"#0a0a0a", fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{_id}</p>
                    <p style={{ fontSize:"0.7rem", color:"#71717a", marginTop:1 }}>{count} sale{count > 1 ? "s" : ""}</p>
                  </div>
                  <p style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:"0.9rem", fontWeight:700, color:"#10b981", flexShrink:0 }}>₹{revenue?.toLocaleString("en-IN")}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <style>{`@media(min-width:640px){.dash-stats{grid-template-columns:repeat(4,1fr)!important}}@media(min-width:1024px){.dash-grid{grid-template-columns:1.6fr 1fr!important}}`}</style>
    </div>
  );
}
