'use client';

import { useEffect, useRef, useState } from 'react';
import { answers } from '@/lib/onboarding/guide.mjs';

const questions = [
  ['Have you ever written down your trades?', ['No, this is my first time', 'Yes, a few times', 'Yes, after most trades']],
  ['What would you like PropLogAI to help you do?', ['Keep track of my trades', 'Stick to my rules', 'Learn from my mistakes']]
];

const features = [
  ['Set up your rules','Start with the ready-made rules and set your own limits.','/onboarding/rules.webp','Daily loss limit, trades per day and maximum size per trade'],
  ['Add a chart screenshot to a trade','Save a picture of your chart alongside your trade details.','/onboarding/trade.webp','Trade form with the chart screenshot picker'],
  ['See AI Analytics','See how often you follow your rules across your trades.','/landing/demo/analytics.webp','A sample trading discipline report'],
  ['Add a trading expense','Record what you paid for a challenge, a reset or another trading cost.','/landing/demo/expenses.webp','Trading expenses and payouts'],
  ['Add an achievement','Save certificates for the challenges you pass and the payouts you receive.','/onboarding/trophies.webp','Three sample PropLogAI certificates']
];

export default function WelcomeQuestions({initial, save, onFinish}) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const [values,setValues] = useState(initial);
  const [page,setPage] = useState(initial.every(Boolean) ? questions.length : 0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const question = questions[page];
  const index = question ? page : page-questions.length;
  const total = question ? questions.length : features.length;
  const last = !question && index === total-1;
  const [title,description,src,alt] = question || features[index];

  useEffect(() => {
    const box = dialog.current;
    box.showModal();
    return () => box.close();
  },[]);
  useEffect(() => {
    dialog.current.scrollTop = 0;
    heading.current.focus({preventScroll:true});
  },[page]);

  async function next(skip) {
    if (busy) return;
    setError(false);
    setBusy(true);
    try {
      if (skip || last) await onFinish(skip);
      else {
        if (question && index === total-1) await save({action:'answers',answers:values});
        setPage(page+1);
      }
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <dialog ref={dialog} className="wt-intro" aria-labelledby="wt-question" onCancel={e=>{e.preventDefault();next(true);}}>
    <header className="wt-row">
      <img width="132" src="/logo-full.svg" alt="PropLogAI" />
      <button disabled={busy} onClick={()=>next(true)}>Skip for now</button>
    </header>
    <div className="wt-body">
      <div className="wt-row">
        <small>{question?'Question':'Feature'} {index+1} of {total}</small>
        <div aria-hidden="true">{Array.from({length:total},(_,i)=><i key={i} data-lit={i<=index} />)}</div>
      </div>
      <h2 tabIndex="-1" id="wt-question" ref={heading}>{title}</h2>
      {question ? <fieldset disabled={busy} aria-labelledby="wt-question">
        <legend>Choose one answer.</legend>
        {description.map((label,i)=><label key={label}>
          <input type="radio" name="choice" checked={values[page]===answers[page][i]}
            onChange={()=>setValues(values.map((value,j)=>page===j?answers[page][i]:value))} />
          {label}
        </label>)}
      </fieldset> : <>
        <p>{description}</p>
        <img className="wt-capture" src={src} alt={alt} />
      </>}
      {error && <p role="alert">We couldn’t save that. Please try again.</p>}
    </div>
    <footer className="wt-row wt-controls">
      {page > 0 && <button disabled={busy} onClick={()=>{setError(false);setPage(page-1);}}>← Back</button>}
      <button className="ws-primary" disabled={busy || Boolean(question && !values[page])} onClick={()=>next(false)}>
        {busy?'Saving…':last?'Go to dashboard →':'Next →'}
      </button>
    </footer>
  </dialog>;
}
