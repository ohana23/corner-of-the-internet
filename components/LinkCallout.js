import styles from "./LinkCallout.module.css";

export default function LinkCallout({ href, children, action }) {
  return (
    <a className={styles.callout} href={href}>
      <span className={styles.copy}>
        <span>{children}</span>
        <span className={styles.action}>{action}</span>
      </span>
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 11 11 3M4.5 3H11v6.5" />
      </svg>
    </a>
  );
}
