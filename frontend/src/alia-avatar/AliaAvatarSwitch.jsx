import React from 'react';
import { ALIA_AVATAR_CONFIG as CFG } from './aliaAvatarConfig';
import { hasWebGL } from './loadTalkingHead';
import AliaRealisticAvatar from './AliaRealisticAvatar';

class Boundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.error('[alia-avatar] crashed, using fallback', e); this.props.onFail?.(e); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * <AliaAvatarSwitch fallback={<YourExistingAvatar />} />
 * Drop this where ALIA's current avatar is rendered, and pass the CURRENT avatar as `fallback`.
 * The realistic avatar shows only when the flag is on and WebGL works; on any failure the
 * old avatar is shown again, so ALIA never disappears.
 */
export default function AliaAvatarSwitch({ fallback = null, ...props }) {
  const [failed, setFailed] = React.useState(false);
  if (!CFG.enabled || failed || !hasWebGL()) return fallback;
  return (
    <Boundary fallback={fallback} onFail={() => setFailed(true)}>
      <AliaRealisticAvatar {...props} onError={() => setFailed(true)} />
    </Boundary>
  );
}
