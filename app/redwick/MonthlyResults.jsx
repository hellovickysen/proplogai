import styles from './performance.module.css';
import { formatPips } from '@/lib/redwick/product.mjs';

export default function MonthlyResults({months}) {
  const max=Math.max(0,...months.map(month=>month.net));
  const min=Math.min(0,...months.map(month=>month.net));
  const range=max-min || 1;
  return <figure className={styles.monthly}>
    <figcaption>Monthly net pips <span>2026</span></figcaption>
    <ol aria-label="Monthly net pips and trade counts from January through December 2026"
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
    <small>*December includes data through the 17th. February had no trades.</small>
  </figure>;
}
