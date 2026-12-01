import FeatureWorkspace from '../FeatureWorkspace';

export default function FeaturesSection() {
  return (
    <>
      <FeatureWorkspace />

      <section className="field-notes" aria-labelledby="notes-heading">
        <div className="notes-inner">
          <header className="notes-intro">
            <span className="story-kicker"><i />Fictional journal notes</span>
            <h2 id="notes-heading">What goes between the numbers.</h2>
            <p>A re-entry, a fee and a payout, in the words a trader might write at the end of the day.</p>
          </header>
          <div className="notes-rail" role="region" aria-label="Sample notes from the demo journal" tabIndex={0}>
            {[
              ['Jan 01 · Re-entry', 'I made money on the second trade. My entry note is the bit I want to look at tomorrow.'],
              ['Jan 10 · Activation', 'My funded account opened today. Logged the activation fee while the receipt was still in my inbox.'],
              ['Jan 28 · Second payout', 'The payout landed. I put it beside both challenge fees to see where I actually stand.'],
            ].map(([context, note]) => (
              <figure key={context} className="field-note"><blockquote>“{note}”</blockquote><figcaption className="note-meta">{context}</figcaption></figure>
            ))}
          </div>
        </div>
      </section>

      <section id="philosophy" className="philosophy-section" aria-labelledby="philosophy-heading">
        <div className="philosophy-inner">
          <div className="philosophy-lead">
            <header className="philosophy-intro" data-reveal>
              <span className="story-kicker"><i aria-hidden="true" />Our philosophy</span>
              <h2 id="philosophy-heading">Why we don’t connect to <em>your broker.</em></h2>
              <p>Your broker records the fill. Only you know why you took the trade. That’s the part we ask you to write down.</p>
            </header>
            <figure className="philosophy-note" data-reveal>
              <figcaption className="session-window-bar">
                <span><i aria-hidden="true" />Trade journal</span>
              </figcaption>
              <div className="philosophy-entry">
                <span className="note-meta">What was on my mind?</span>
                <blockquote>“I revenge traded after two losses.”</blockquote>
                <div className="philosophy-rule">
                  <span className="note-meta">My rule for next time</span>
                  <p>After a loss, check my setup again before I re-enter.</p>
                </div>
              </div>
            </figure>
          </div>
          <dl className="philosophy-reasons">
            <div>
              <dt>Pause long enough to reflect</dt>
              <dd>When you log the trade yourself, you revisit the setup, the emotion and the decision while they’re still fresh.</dd>
            </div>
            <div>
              <dt>Your broker credentials stay yours</dt>
              <dd>Keep your MT4 or MT5 login, API keys and broker password private. You can journal every trade without connecting your funded account.</dd>
            </div>
            <div>
              <dt>Put the habit into words</dt>
              <dd>Writing down why you chased a loss gives you something specific to look for when you review the week.</dd>
            </div>
            <div>
              <dt>Give Propol the full picture</dt>
              <dd>Your setup tags, emotions and notes give your AI coach the context to spot decisions you keep repeating.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
