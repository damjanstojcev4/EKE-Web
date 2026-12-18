import Markdown from "react-markdown";
import styles from "./markdown.module.css";

export default function MarkdownContent({ text }: { text: string }) {
  return (
    <div className={styles.content}>
      <Markdown skipHtml disallowedElements={["img"]}>
        {text}
      </Markdown>
    </div>
  );
}
