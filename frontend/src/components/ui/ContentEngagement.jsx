import { useEffect, useState } from "react";
import { Heart, Star, Flag, Send, BadgeCheck } from "lucide-react";
import { audienceExperienceAPI } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const panel = { marginTop: 26, padding: "20px clamp(14px,3vw,25px)", border: "1px solid #eadfd4", borderRadius: 18, background: "#fffdf9" };
export default function ContentEngagement({ targetType = "product", targetId, targetName }) {
  const { isAuthenticated } = useAuth();
  const [summary, setSummary] = useState({ likes: 0, liked: false, reviewCount: 0, averageRating: 0 });
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const signedIn = isAuthenticated;
  const refresh = () => Promise.all([audienceExperienceAPI.engagement(targetType, targetId), audienceExperienceAPI.reviews(targetType, targetId)]).then(([a, b]) => { setSummary(a.data); setReviews(b.data.reviews || []); }).catch(() => {});
  useEffect(() => { refresh(); }, [targetType, targetId]);
  const like = async () => {
    if (!signedIn) { setMessage("Sign in to like this item."); return; }
    try { const { data } = await audienceExperienceAPI.like(targetType, targetId, targetName); setSummary((old) => ({ ...old, likes: data.likes, liked: data.liked })); }
    catch (error) { setMessage(error.response?.data?.message || "Could not update your like."); }
  };
  const submit = async (event) => {
    event.preventDefault(); if (!signedIn) { setMessage("Sign in to write a review."); return; }
    setBusy(true); setMessage("");
    try { const { data } = await audienceExperienceAPI.submitReview(targetType, targetId, { rating, text, targetName }); setText(""); setMessage(data.message || "Review submitted for moderation."); }
    catch (error) { setMessage(error.response?.data?.message || "Could not submit review."); }
    finally { setBusy(false); }
  };
  const report = async (id) => { if (!signedIn) { setMessage("Sign in to report a review."); return; } try { await audienceExperienceAPI.reportReview(id); setMessage("Thanks. This review was sent to moderation."); refresh(); } catch (error) { setMessage(error.response?.data?.message || "Could not report review."); } };

  return <section style={panel} aria-label="Ratings and reviews"><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}><div><span style={{ display: "flex", alignItems: "center", gap: 8, color: "#a65b33", fontSize: 12, fontWeight: 800, letterSpacing: ".1em" }}>CUSTOMER FEEDBACK</span><h2 style={{ margin: "5px 0", color: "#2c1f14", fontSize: 22 }}>Ratings & reviews</h2><p style={{ margin: 0, color: "#7e6b58", fontSize: 13 }}>{summary.averageRating ? `${summary.averageRating} out of 5 · ` : ""}{summary.reviewCount} {summary.reviewCount === 1 ? "review" : "reviews"}</p></div><button type="button" onClick={like} aria-pressed={summary.liked} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 13px", borderRadius: 10, border: "1px solid #e7dacf", background: summary.liked ? "#fff0ed" : "white", color: summary.liked ? "#b34738" : "#5f4b38", cursor: "pointer" }}><Heart size={17} fill={summary.liked ? "currentColor" : "none"}/>{summary.likes} likes</button></div>
    <form onSubmit={submit} style={{ display: "grid", gap: 10, marginTop: 18, padding: 14, borderRadius: 13, background: "#faf6ef" }}><strong style={{ color: "#443526", fontSize: 14 }}>Share your experience</strong><div role="radiogroup" aria-label="Rating" style={{ display: "flex", gap: 3 }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} style={{ border: 0, background: "none", padding: 2, color: n <= rating ? "#d38b28" : "#c7bba9", cursor: "pointer" }}><Star size={21} fill={n <= rating ? "currentColor" : "none"}/></button>)}</div><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={3} placeholder="What did you think? Reviews are checked before they appear." style={{ resize: "vertical", border: "1px solid #e4d8ca", borderRadius: 9, padding: 10, font: "inherit", fontSize: 13 }}/><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}><small style={{ color: "#867463" }}>{signedIn ? "Product reviews are marked verified after a delivered order." : "Sign in to like or write a review."}</small><button disabled={busy || !text.trim()} style={{ display: "inline-flex", gap: 7, alignItems: "center", border: 0, borderRadius: 9, background: "#2c1f14", color: "white", padding: "9px 12px", fontWeight: 700, cursor: "pointer" }}><Send size={14}/>{busy ? "Submitting…" : "Submit review"}</button></div></form>
    {message && <p role="status" style={{ color: "#42644c", fontSize: 13 }}>{message}</p>}
    <div style={{ display: "grid", gap: 10, marginTop: 14 }}>{reviews.map((review) => <article key={review._id} style={{ padding: "13px 0", borderTop: "1px solid #eee6dc" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><div><strong style={{ color: "#49392b" }}>{review.name}</strong>{review.verifiedCustomer && <small style={{ display: "inline-flex", gap: 4, alignItems: "center", marginLeft: 8, color: "#39724e" }}><BadgeCheck size={13}/>Verified customer</small>}<div style={{ display: "flex", color: "#d38b28", marginTop: 3 }}>{Array.from({ length: review.rating }, (_, i) => <Star key={i} size={13} fill="currentColor"/>)}</div></div><button type="button" onClick={() => report(review._id)} title="Report review" aria-label="Report review" style={{ border: 0, background: "transparent", color: "#887868", cursor: "pointer" }}><Flag size={15}/></button></div><p style={{ color: "#635344", fontSize: 13, lineHeight: 1.6, margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{review.text}</p></article>)}{!reviews.length && <p style={{ color: "#887868", fontSize: 13 }}>No published reviews yet. Be the first to share feedback.</p>}</div>
  </section>;
}
