import Chevron from "./Chevron";
import styles from "./LinkCallout.module.css";

export default function LinkCallout({ href, children, action }) {
  return (
    <a className={styles.callout} href={href}>
      <span className={styles.copy}>
        <span>{children}</span>
        <span className={styles.action}>{action}</span>
      </span>
      <Chevron direction="right" />
    </a>
  );
}
