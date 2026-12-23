import { useEffect } from 'react';
import AliaRealisticAvatar from './AliaRealisticAvatar';
import { aliaAvatar } from './aliaAvatarBridge';

/** Admin-only harness: drives the production TalkingHead GLB renderer without calling ALIA chat. */
export default function AliaRealisticPreview({ state = 'idle', modelUrl, renderOptions = {} }) {
  useEffect(() => {
    aliaAvatar.stop();
    aliaAvatar.setListening(state === 'listening');
    aliaAvatar.setThinking(state === 'thinking');
    if (state === 'speaking') aliaAvatar.speak({
      text: 'Hello, I am ALIA. Welcome to Savitri Livings.',
      useKokoro: true,
      voice: 'af_heart',
    });
    return () => {
      aliaAvatar.stop();
      aliaAvatar.setListening(false);
      aliaAvatar.setThinking(false);
    };
  }, [state]);
  return <AliaRealisticAvatar modelUrl={modelUrl} renderOptions={renderOptions} />;
}
