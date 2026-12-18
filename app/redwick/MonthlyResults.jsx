import styles from './performance.module.css';

const labels=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec*'];
const format=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'always'});

export default function MonthlyResults({months}) {
  const max=Math.max(...months);
  return <figure className={styles.monthly}>
    <figcaption>Monthly net pips <span>2026</span></figcaption>
    <ol aria-label="Net pips by month for 2026">
      {months.map((value,i)=><li key={labels[i]} data-empty={value===null}>
        <span>{labels[i]}</span>
        <div aria-hidden="true"><i style={{'--size':(value===null ? 0 : value/max*100)+'%'}}/></div>
        <b>{value===null?'No trades':format.format(value)}</b>
      </li>)}
    </ol>
    <small>*December includes sessions through 17 December. February had no trades.</small>
  </figure>;
}
