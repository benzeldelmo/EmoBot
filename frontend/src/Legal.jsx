import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import Wordmark from './Wordmark.jsx';

const UPDATED = 'December 1, 2026';
const REPO = 'https://github.com/benzeldelmo/EmoBot';

const PRIVACY = (
  <>
    <p>EmoBots is a free CPU scheduling simulator made by the AmbotSaEmo student group for learning. This page explains, in plain words, what happens to information when you use it.</p>
    <h2>No accounts, no personal details</h2>
    <p>You never sign up or log in, and we never ask for your name, email or any other personal details.</p>
    <h2>What stays in your browser</h2>
    <p>Your browser keeps a few small settings on your own device: light or dark theme, sound on or off, which EmoBot you last picked, and whether you have already seen the welcome window. You can clear them at any time by clearing this site's data in your browser.</p>
    <h2>What is sent to our server</h2>
    <p>When you press Run, the processes you typed (arrival, burst and priority numbers) are sent to the EmoBots engine so it can calculate the schedule. The engine sends the result back and does not save it.</p>
    <p>To stop overuse, the server remembers your connection's IP address for about one minute while counting requests. It is not stored after that.</p>
    <h2>Questions you ask EmoBot</h2>
    <p>When you type a question in the chat, your question and the current simulator data (your processes and results) are sent to Google's Gemini service so it can write an explanation. Do not type personal information into the chat. Google handles that data under its own terms and privacy policy.</p>
    <h2>Hosting</h2>
    <p>The site is hosted on Vercel, which may keep standard technical logs (such as request times and IP addresses) to run and protect the service.</p>
    <h2>Children</h2>
    <p>EmoBots is meant for students. It does not knowingly collect personal information from anyone.</p>
    <h2>Changes and contact</h2>
    <p>If this policy changes, the date at the top will change too. Questions? Open an issue on our <a href={REPO} target="_blank" rel="noreferrer">GitHub repository</a>.</p>
  </>
);

const TERMS = (
  <>
    <p>By using EmoBots you agree to these simple terms.</p>
    <h2>What EmoBots is</h2>
    <p>EmoBots is a free learning tool for CPU scheduling (FCFS, SJF, SRTF and Priority), built by the AmbotSaEmo student group as a university project.</p>
    <h2>Use it to learn</h2>
    <p>You may use EmoBots for studying, teaching and class work. Please do not try to overload, break into or misuse the service, and do not use it to send harmful content.</p>
    <h2>Results and AI answers</h2>
    <p>Every schedule and metric comes from the EmoBots engine and follows the rules shown in the app. The chat's explanations come from Google Gemini and can sometimes be wrong, so check them against the results table and your course materials before relying on them.</p>
    <h2>No guarantees</h2>
    <p>EmoBots is provided "as is", without any warranty. We do our best to keep it correct and available, but we cannot promise it will always work or be error-free, and we are not responsible for grades or decisions based on it.</p>
    <h2>Changes</h2>
    <p>We may update the app or these terms at any time. The date at the top shows the latest version.</p>
    <h2>Contact</h2>
    <p>Questions or problems? Open an issue on our <a href={REPO} target="_blank" rel="noreferrer">GitHub repository</a>.</p>
  </>
);

// Privacy Policy (#privacy) and Terms of Use (#terms): plain reading pages.
export default function Legal({ page }) {
  const privacy = page === 'privacy';
  useEffect(() => { document.title = `${privacy ? 'Privacy Policy' : 'Terms of Use'} · EmoBots`; return () => { document.title = 'EmoBot — CPU Scheduling Simulator'; }; }, [privacy]);
  return (
    <div className="legal">
      <header className="legal-bar">
        <a className="brand" href="#" aria-label="EmoBots home"><Wordmark size={24} /></a>
        <a className="btn btn-ghost btn-pill" href="#"><ArrowLeft size={16} aria-hidden="true" /> Back to home</a>
      </header>
      <main className="legal-body">
        <h1>{privacy ? 'Privacy Policy' : 'Terms of Use'}</h1>
        <p className="legal-date">Last updated {UPDATED}</p>
        {privacy ? PRIVACY : TERMS}
      </main>
    </div>
  );
}
