import React from 'react';
import { WORDMARK } from './wordmark.js';

// The EmoBot wordmark (traced SVG). "Emo" follows the text colour; "Bot" is the brand blue.
export default function Wordmark({ height = 28 }) {
  return (
    <svg className="wordmark" viewBox={WORDMARK.viewBox} height={height} role="img" aria-label="EmoBot">
      <path className="wm-emo" fillRule="evenodd" d={WORDMARK.emo} />
      <path className="wm-bot" fillRule="evenodd" d={WORDMARK.bot} />
    </svg>
  );
}
