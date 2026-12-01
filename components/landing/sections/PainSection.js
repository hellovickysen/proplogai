import { demoJournal as demo, demoRuleSessions } from '../demoJournal.mjs';

const mistakes = [
  ['You revenge trade after losses', 'Two losses hit. You take the next entry to win them back.'],
  ['You break your own rules', 'The market moves and you skip the setup you wrote down.'],
  ['You can’t see the pattern', 'By Friday, the same mistake is buried in trades that look different.'],
];

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const sessionDates = demoRuleSessions.map(session => shortDate.format(new Date(session.date)));

function DisciplineReport() {
  return (
    <figure className="discipline-report" data-reveal data-chart-reveal>
      <figcaption className="session-window-bar">
        <span><i aria-hidden="true" />Discipline report</span>
      </figcaption>
      <div className="discipline-plot">
        <h3>Rule adherence by session</h3>
        <div className="discipline-total">
          <strong>{demo.ruleAdherence}<small>%</small></strong>
          <p>of setup and size checks<br />met this month</p>
        </div>
        <div className="discipline-chart">
          <div className="discipline-axis" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
          <div className="discipline-grid">
            <ol className="discipline-bars" role="list" aria-label="Daily share of rule checks met" data-session-bars>
              {demoRuleSessions.map((session, i) => {
                const description = sessionDates[i] + ' · ' + session.met + ' of ' + session.checks + ' checks met (' + session.rate + '%)';
                return (
                  <li key={session.date} data-complete={session.met === session.checks} title={description} style={{ height: session.rate + '%' }}>
                    <span className="sr-only">{description}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="discipline-dates" aria-hidden="true">
            <span>{sessionDates[0]}</span><span>{sessionDates[Math.floor(sessionDates.length / 2)]}</span><span>{sessionDates[sessionDates.length - 1]}</span>
          </div>
        </div>
        <div className="discipline-key"><span><i />All checks met</span><span><i />Some checks missed</span></div>
      </div>
      <dl className="discipline-readings">
        <div><dt>Post-loss trades that kept both rules</dt><dd>{demo.checked}{' '}<small>of {demo.followUps}</small></dd></div>
        <div><dt>Trades that followed the setup</dt><dd>{demo.setupAdherence}<small>%</small></dd></div>
      </dl>
    </figure>
  );
}

export default function PainSection() {
  return (
    <section id="the-pattern" className="discipline-section" aria-labelledby="pattern-heading">
      <div className="discipline-inner">
        <div className="discipline-layout">
          <header className="discipline-intro" data-reveal>
            <span className="story-kicker"><i aria-hidden="true" />Trading discipline</span>
            <h2 id="pattern-heading">The cycle that’s <em>bleeding your account.</em></h2>
          </header>
          <DisciplineReport />
          <ol className="discipline-mistakes" role="list" aria-label="Three recurring trading mistakes" data-reveal>
            {mistakes.map(([title, detail]) => (
              <li key={title}><h3>{title}</h3><p>{detail}</p></li>
            ))}
          </ol>
          <a className="discipline-next" href="#how-it-works">Follow a trade through review <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
