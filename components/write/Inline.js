import { runs } from "../../lib/write/inline";
import styles from "../../writing-article.module.css";

export default function Inline({ text }) {
  return runs(text).map(({ text, mask, href }, i) => {
    let node = text;
    if (mask & 1) node = <em key={i}>{node}</em>;
    if (mask & 2) node = <strong key={i}>{node}</strong>;
    return href ? (
      <a key={i} href={href} className={styles.articleLink}>{node}</a>
    ) : node;
  });
}
