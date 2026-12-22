import Image from 'next/image';
import styles from './certificates.module.css';

const evaluations = [
  { image:'daytraders-funding', width:1800, height:1388, firm:'DayTraders', title:'300K funding', date:'2 Jan 2026' },
  { image:'phidias-evaluation', width:1800, height:1013, firm:'Phidias Propfirm', title:'150K evaluation', date:'17 Dec 2026' },
  { image:'doji-evaluation', width:1400, height:900, firm:'Doji Funding', title:'25K evaluation passed', date:'8 Dec 2026' },
  { image:'bulenox-qualification', width:1318, height:1016, firm:'Bulenox', title:'50K qualification', date:'2025' },
];

const payouts = [
  { image:'phidias-payout', width:1800, height:1013, firm:'Phidias Propfirm', title:'$1,500 payout', date:'16 Feb 2026' },
  { image:'fundedfirm-july-01', width:1800, height:1274, firm:'FundedFirm', title:'$1,025.58 payout', date:'1 Jul 2026' },
  { image:'fundedfirm-july-08', width:1800, height:1274, firm:'FundedFirm', title:'$544.28 payout', date:'8 Jul 2026' },
];

function Certificate({certificate}) {
  const {image, width, height, firm, title, date}=certificate;
  const src='/redwick/certificates/'+image+'.webp';
  return <a className={styles.card} href={src} target="_blank" rel="noopener noreferrer" aria-label={'Open '+firm+' '+title+' certificate in a new tab'}>
    <div className={styles.art}>
      <Image src={src} width={width} height={height} sizes="(max-width:759px) 45vw, (max-width:1050px) 30vw, 390px" alt={firm+' certificate of '+title}/>
      <span className={styles.expand} aria-hidden="true">↗</span>
    </div>
    <div className={styles.info}>
      <small>{firm}</small>
      <strong>{title}</strong>
      <span>{date}</span>
    </div>
  </a>;
}

export default function CertificateGallery() {
  return <section className={styles.gallery} aria-labelledby="certificate-heading">
    <h3 id="certificate-heading">From evaluations to payouts</h3>
    <p>These are my personal prop firm milestones. I used GoldPulse as part of my trading process. They reflect my individual experience; outcomes vary.</p>
    <div className={styles.evaluations}>
      {evaluations.map(certificate=><Certificate key={certificate.image} certificate={certificate}/>)}
    </div>
    <div className={styles.payouts}>
      {payouts.map(certificate=><Certificate key={certificate.image} certificate={certificate}/>)}
    </div>
    <p className={styles.note}>Past results do not guarantee future results.</p>
  </section>;
}
