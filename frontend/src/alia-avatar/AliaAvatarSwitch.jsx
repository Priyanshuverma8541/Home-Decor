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

/** Existing fallback remains active unless the feature flag is enabled, or an admin preview explicitly requests the real model. */
export default function AliaAvatarSwitch({ fallback = null, forceRealistic = false, ...props }) {
  const [failed, setFailed] = React.useState(false);
  if ((!CFG.enabled && !forceRealistic) || failed || !hasWebGL()) return fallback;
  return <Boundary fallback={fallback} onFail={() => setFailed(true)}>
    <AliaRealisticAvatar {...props} onError={() => setFailed(true)} />
  </Boundary>;
}
