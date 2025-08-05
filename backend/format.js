import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export function markdownToCleanHtml(markdown) {
  try {
    const rawHtml = marked.parse(markdown);
    const cleanHtml = sanitizeHtml(rawHtml, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
      allowedAttributes: {
        a: ["href", "name", "target"],
        img: ["src", "alt"],
      },
    });
    return cleanHtml;
  } catch (error) {
    console.error("Error converting Markdown to HTML:", error.message);
    return markdown; // Fallback to raw markdown
  }
}
