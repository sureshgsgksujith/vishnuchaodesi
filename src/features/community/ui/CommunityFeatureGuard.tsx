import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getCommunityFeatureFlags } from "../api/communityApi";

type GuardState = "loading" | "enabled" | "disabled" | "error";

const cardStyle = {
  background: "#fff",
  padding: "clamp(22px, 6vw, 35px)",
  borderRadius: 16,
  textAlign: "center" as const,
  width: "100%",
  maxWidth: 480,
  boxSizing: "border-box" as const,
  overflowWrap: "anywhere" as const,
};

export default function CommunityFeatureGuard({ feature, children }: { feature: string; children: ReactNode }) {
  const [state, setState] = useState<GuardState>("loading");
  const load = useCallback(() => {
    let active = true;
    setState("loading");
    getCommunityFeatureFlags()
      .then((flags) => active && setState(flags[feature] === true ? "enabled" : "disabled"))
      // A failed request is not the same as the feature being switched off.
      .catch(() => active && setState("error"));
    return () => { active = false; };
  }, [feature]);
  useEffect(() => load(), [load]);

  if (state === "loading") return <div style={{ minHeight: "65vh", background: "#f5f7fb" }} />;
  if (state === "enabled") return children;
  const unavailable = state === "disabled";
  return (
    <main style={{ minHeight: "65vh", display: "grid", placeItems: "center", background: "#f5f7fb", padding: 16, boxSizing: "border-box" }}>
      <div style={cardStyle}>
        <span className="material-icons" style={{ fontSize: 45, color: "#9aa6b8" }}>{unavailable ? "toggle_off" : "cloud_off"}</span>
        <h1 style={{ fontSize: "clamp(22px, 6vw, 30px)" }}>{unavailable ? "Feature unavailable" : "Couldn't load this page"}</h1>
        <p>
          {unavailable
            ? "This Groups & Communities capability is currently disabled by ChaoDesi."
            : "Check your connection and try again in a moment."}
        </p>
        {unavailable ? null : (
          <button type="button" onClick={() => load()} style={{ border: 0, borderRadius: 10, padding: "10px 20px", background: "#1767b1", color: "#fff", fontWeight: 700, marginBottom: 12, cursor: "pointer" }}>
            Try again
          </button>
        )}
        <div><Link to="/community">Back to Groups & Communities</Link></div>
      </div>
    </main>
  );
}
