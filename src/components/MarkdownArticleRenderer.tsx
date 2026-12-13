import React from "react";

export function MarkdownArticleRenderer({ content }: { content: string }) {
  if (!content) return null;

  // Split into blocks by double newlines or lines
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = "";
  let inList = false;
  let listBuffer: string[] = [];

  const flushList = (key: number) => {
    if (listBuffer.length > 0) {
      elements.push(
        <ul key={`list-${key}`} className="list-disc list-inside space-y-2 text-slate-700 pl-4 my-4">
          {listBuffer.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      listBuffer = [];
      inList = false;
    }
  };

  const flushCode = (key: number) => {
    if (codeBuffer.length > 0) {
      elements.push(
        <div key={`code-${key}`} className="my-6 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-md">
          {codeLang && (
            <div className="bg-slate-800/80 px-4 py-1.5 text-xs font-mono text-slate-300 border-b border-slate-700">
              {codeLang}
            </div>
          )}
          <pre className="p-4 text-xs font-mono text-slate-100 overflow-x-auto leading-relaxed">
            <code>{codeBuffer.join("\n")}</code>
          </pre>
        </div>
      );
      codeBuffer = [];
      codeLang = "";
      inCodeBlock = false;
    }
  };

  const renderInline = (text: string): React.ReactNode => {
    // Process bold (**text**), code (`code`), links ([text](url))
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let pKey = 0;

    // Simple parser for **bold** and `code`
    const regex = /(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))/g;
    let match;
    let lastIndex = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        parts.push(
          <strong key={pKey++} className="font-bold text-brand-dark">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith("`") && token.endsWith("`")) {
        parts.push(
          <code key={pKey++} className="px-1.5 py-0.5 rounded bg-slate-100 text-brand-blue font-mono text-xs border border-slate-200">
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith("[") && token.includes("](") && token.endsWith(")")) {
        const textMatch = token.match(/\[(.*?)\]\((.*?)\)/);
        if (textMatch) {
          parts.push(
            <a key={pKey++} href={textMatch[2]} className="text-brand-blue hover:underline font-semibold" target="_blank" rel="noopener noreferrer">
              {textMatch[1]}
            </a>
          );
        } else {
          parts.push(token);
        }
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code block toggle
    if (line.trim().startsWith("```")) {
      if (inCodeBlock) {
        flushCode(i);
      } else {
        if (inList) flushList(i);
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Unordered list item
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      inList = true;
      listBuffer.push(line.trim().substring(2));
      continue;
    } else if (inList) {
      flushList(i);
    }

    // Headings
    if (line.startsWith("# ")) {
      elements.push(
        <h1 key={i} className="text-2xl sm:text-3xl font-extrabold text-brand-dark mt-8 mb-4 leading-tight">
          {renderInline(line.substring(2))}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2 key={i} className="text-xl sm:text-2xl font-bold text-brand-dark mt-8 mb-3 leading-snug">
          {renderInline(line.substring(3))}
        </h2>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <h3 key={i} className="text-lg sm:text-xl font-bold text-brand-dark mt-6 mb-2 leading-snug">
          {renderInline(line.substring(4))}
        </h3>
      );
    } else if (line.startsWith("> ")) {
      elements.push(
        <blockquote key={i} className="border-l-4 border-brand-blue pl-4 py-2 italic text-slate-600 my-4 bg-blue-50/50 rounded-r-lg">
          {renderInline(line.substring(2))}
        </blockquote>
      );
    } else if (line.trim() === "") {
      // Empty line spacer
      continue;
    } else {
      elements.push(
        <p key={i} className="text-slate-700 leading-relaxed text-base my-3">
          {renderInline(line)}
        </p>
      );
    }
  }

  if (inCodeBlock) flushCode(lines.length);
  if (inList) flushList(lines.length);

  return <div className="article-body prose prose-slate max-w-none space-y-2">{elements}</div>;
}
