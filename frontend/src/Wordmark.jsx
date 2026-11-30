import React from 'react';

// "EmoBots" set in the brand font: "Emo" in ink, "Bots" in brand blue.
export default function Wordmark({ size = 26 }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <span className="wm-emo">Emo</span><span className="wm-bot">Bots</span>
    </span>
  );
}
