import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { CodeBlock } from "./CodeBlock";
import type { ComponentPropsWithoutRef } from "react";

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
}

export function MarkdownRenderer({
  content,
  isStreaming,
}: MarkdownRendererProps) {
  return (
    <div
      className={`prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent ${isStreaming ? "streaming-cursor" : ""}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          // Custom code block renderer
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children, ...rest }) {
            const match = /language-(\w+)/.exec(className || "");
            const codeString = extractText(children);

            // Check if this is an inline code or a block code
            // Block code has a language class or is inside a pre
            const isBlock =
              match || (typeof children === "string" && children.includes("\n"));

            if (isBlock) {
              return (
                <CodeBlock language={match?.[1]}>{codeString}</CodeBlock>
              );
            }

            // Inline code
            return (
              <code
                className="rounded bg-surface-active px-1.5 py-0.5 text-sm text-blue-300"
                {...rest}
              >
                {children}
              </code>
            );
          },
          // Style tables
          table({ children, ...props }: ComponentPropsWithoutRef<"table">) {
            return (
              <div className="my-4 overflow-x-auto">
                <table
                  className="min-w-full border-collapse border border-border"
                  {...props}
                >
                  {children}
                </table>
              </div>
            );
          },
          th({ children, ...props }: ComponentPropsWithoutRef<"th">) {
            return (
              <th
                className="border border-border bg-surface px-4 py-2 text-left text-sm font-medium"
                {...props}
              >
                {children}
              </th>
            );
          },
          td({ children, ...props }: ComponentPropsWithoutRef<"td">) {
            return (
              <td className="border border-border px-4 py-2 text-sm" {...props}>
                {children}
              </td>
            );
          },
          // Style links
          a({
            children,
            href,
            ...props
          }: ComponentPropsWithoutRef<"a">) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
                {...props}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function extractText(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = (node as { props: { children?: unknown } }).props;
    return extractText(props.children);
  }
  return String(node ?? "");
}
