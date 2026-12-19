import styles from './performance.module.css';
import { formatPips } from '@/lib/redwick/product.mjs';

export default function MonthlyResults({months}) {
  const max=Math.max(0,...months.map(month=>month.net));
  const min=Math.min(0,...months.map(month=>month.net));
  const range=max-min || 1;
  return <figure className={styles.monthly}>
    <figcaption>Monthly net pips <span>Last 12 months</span></figcaption>
    <ol aria-label="Monthly net pips and trade counts from December 2025 through December 2026"
      style={{'--zero-line':max/range*100+'%','--zero-x':-min/range*100+'%'}}>
      {months.map(({date,label,net,trades})=><li key={date} data-empty={trades===0} data-negative={net<0}>
        <span>{label}</span>
        <div aria-hidden="true"><i style={{
          '--top':(max-Math.max(net,0))/range*100+'%',
          '--size':Math.abs(net)/range*100+'%',
          '--left':(Math.min(net,0)-min)/range*100+'%'
        }}/></div>
        <b>{trades===0?'No trades':formatPips(net)}</b>
        <small>{trades} {trades===1?'trade':'trades'}</small>
      </li>)}
    </ol>
    <small>*December 2025 starts on the 18th. December 2026 includes data through the 17th. February 2026 had no trades.</small>
  </figure>;
}
