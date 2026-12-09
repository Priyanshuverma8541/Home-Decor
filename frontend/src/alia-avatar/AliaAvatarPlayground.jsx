import React, { useState } from 'react';
import AliaRealisticAvatar from './AliaRealisticAvatar';
import { aliaAvatar } from './aliaAvatarBridge';

/**
 * Developer-only test page. Mount it on a temporary route (e.g. /alia-avatar-test)
 * to verify the face, lip-sync, moods and listening/thinking WITHOUT using ALIA's AI.
 * Remove the route when you are happy.
 */
export default function AliaAvatarPlayground() {
  const [text, setText] = useState('Hello! I am ALIA. It is lovely to meet you. How can I help you today?');
  const btn = { padding: '8px 12px', margin: '4px 6px 4px 0', cursor: 'pointer' };
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16, font: '15px/1.5 system-ui, sans-serif' }}>
      <div style={{ height: 460, background: '#1b1b1f', borderRadius: 8, overflow: 'hidden' }}>
        <AliaRealisticAvatar />
      </div>
      <label htmlFor="alia-test-text" style={{ display: 'block', marginTop: 12 }}>Test sentence</label>
      <textarea
        id="alia-test-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        style={{ width: '100%', boxSizing: 'border-box', padding: 8 }}
      />
      <div style={{ marginTop: 8 }}>
        <button style={btn} onClick={() => aliaAvatar.speak({ text })}>Speak (silent driver)</button>
        <button style={btn} onClick={() => aliaAvatar.stop()}>Stop</button>
        <button style={btn} onClick={() => aliaAvatar.setListening(true)}>Listening on</button>
        <button style={btn} onClick={() => aliaAvatar.setListening(false)}>Listening off</button>
        <button style={btn} onClick={() => aliaAvatar.setThinking(true)}>Thinking on</button>
        <button style={btn} onClick={() => aliaAvatar.setThinking(false)}>Thinking off</button>
      </div>
      <div style={{ marginTop: 8 }}>
        {['neutral', 'happy', 'sad', 'angry', 'fear', 'love'].map((m) => (
          <button key={m} style={btn} onClick={() => aliaAvatar.setMood(m)}>{m}</button>
        ))}
        {['😊', '😮', '😢', '🤔'].map((e) => (
          <button key={e} style={btn} onClick={() => aliaAvatar.react(e)} aria-label={`React ${e}`}>{e}</button>
        ))}
      </div>
    </div>
  );
}
