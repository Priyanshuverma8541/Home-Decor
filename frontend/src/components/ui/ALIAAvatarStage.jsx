import { useMemo, useState } from "react";
import { ALIA_CHARACTER_IDENTITY, getAliaExpression, getAliaExpressionAssetMap } from "./aliaIdentity.js";
import "./ALIAAvatarStage.css";

/** Portrait-based expression stage. It intentionally does not simulate a 3D rig or lip sync. */
export default function ALIAAvatarStage({ state = "idle", config = {}, className = "", compact = false }) {
  const expression = getAliaExpression(state);
  const assets = useMemo(() => getAliaExpressionAssetMap(config), [config.expressionAssets]);
  const candidate = assets[expression] || config.avatarUrl || ALIA_CHARACTER_IDENTITY.defaultPortrait;
  const [failedCandidate, setFailedCandidate] = useState("");
  const src = failedCandidate === candidate ? (config.avatarUrl || ALIA_CHARACTER_IDENTITY.defaultPortrait) : candidate;
  const name = config.displayName || ALIA_CHARACTER_IDENTITY.name;

  return <div className={`alia-avatar-stage ${compact ? "is-compact" : ""} is-${state} ${className}`.trim()} data-expression={expression} role="img" aria-label={`${name}, ${expression} portrait expression`}>
    <img key={src} src={src} alt="" onError={() => setFailedCandidate(candidate)} />
    <span className="alia-avatar-state" aria-hidden="true">{expression === "neutral" ? "Here with you" : expression}</span>
  </div>;
}
