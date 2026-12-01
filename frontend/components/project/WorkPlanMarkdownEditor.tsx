"use client";

import React, { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Edit3,
  Eye,
  Heading,
  Bold,
  Italic,
  Quote,
  Code,
  Code2,
  Link2,
  List,
  ListOrdered,
  ListTodo,
} from "lucide-react";

interface WorkPlanMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  className?: string;
}

export function WorkPlanMarkdownRenderer({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  if (!content || !content.trim()) {
    return (
      <p className="text-xs text-slate-400 italic">
        No detailed work plan or scope instructions have been added yet.
      </p>
    );
  }

  return (
    <div className={`text-xs sm:text-sm leading-relaxed text-slate-800 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ node, ...props }) => (
            <p className="mb-2 whitespace-pre-wrap leading-relaxed last:mb-0 text-slate-700" {...props} />
          ),
          h1: ({ node, ...props }) => (
            <h1 className="mb-2 mt-3 text-lg font-bold text-slate-900 border-b border-slate-100 pb-1" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="mb-1.5 mt-2.5 text-base font-bold text-slate-900" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="mb-1 mt-2 text-sm font-bold text-slate-900" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="my-2 list-disc space-y-1 pl-5 text-slate-700" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5 text-slate-700" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote className="my-2 border-l-4 border-blue-500/50 bg-slate-50/80 px-3 py-1.5 italic text-slate-600 rounded-r" {...props} />
          ),
          code: ({ node, inline, ...props }: any) =>
            inline ? (
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-800" {...props} />
            ) : (
              <code className="block overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[12px] text-slate-100" {...props} />
            ),
          pre: ({ node, ...props }) => (
            <pre className="my-2 overflow-hidden rounded-lg bg-slate-900 text-slate-100" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a className="text-blue-600 underline hover:text-blue-800 font-medium" target="_blank" rel="noopener noreferrer" {...props} />
          ),
          table: ({ node, ...props }) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="border-b border-slate-200 bg-slate-100 px-3 py-2 font-bold text-slate-700" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="border-b border-slate-100 px-3 py-2 text-slate-600" {...props} />
          ),
          input: ({ node, ...props }) => (
            <input className="mr-1.5 rounded border-slate-300 text-blue-600 focus:ring-0" type="checkbox" disabled {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function WorkPlanMarkdownEditor({
  value,
  onChange,
  placeholder = "Write work instructions, scope, deliverables, monitoring rules...",
  disabled = false,
  rows = 8,
  className = "",
}: WorkPlanMarkdownEditorProps) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const applyMarkdown = (action: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const val = value;
    const selected = val.substring(start, end);

    let replacement = "";
    let selectStart = start;
    let selectEnd = end;

    switch (action) {
      case "bold": {
        if (selected) {
          replacement = `**${selected}**`;
          selectStart = start + 2;
          selectEnd = start + 2 + selected.length;
        } else {
          replacement = "**bold text**";
          selectStart = start + 2;
          selectEnd = start + 11;
        }
        break;
      }
      case "italic": {
        if (selected) {
          replacement = `*${selected}*`;
          selectStart = start + 1;
          selectEnd = start + 1 + selected.length;
        } else {
          replacement = "*italic text*";
          selectStart = start + 1;
          selectEnd = start + 12;
        }
        break;
      }
      case "heading": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n### " : "### ";
        if (selected) {
          replacement = `${prefix}${selected}`;
          selectStart = start + prefix.length;
          selectEnd = selectStart + selected.length;
        } else {
          replacement = `${prefix}Heading`;
          selectStart = start + prefix.length;
          selectEnd = selectStart + 7;
        }
        break;
      }
      case "link": {
        if (selected) {
          replacement = `[${selected}](url)`;
          selectStart = start + selected.length + 3;
          selectEnd = selectStart + 3;
        } else {
          replacement = `[link text](https://example.com)`;
          selectStart = start + 1;
          selectEnd = start + 10;
        }
        break;
      }
      case "ul": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}- List item`;
          selectStart = start + prefix.length + 2;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "ol": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+\.\s*/, "")}`).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}1. List item`;
          selectStart = start + prefix.length + 3;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "task": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.match(/^-\s*\[[ x]\]\s*/) ? l : `- [ ] ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}- [ ] Task item`;
          selectStart = start + prefix.length + 6;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "quote": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.startsWith("> ") ? l : `> ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}> Quote`;
          selectStart = start + prefix.length + 2;
          selectEnd = selectStart + 5;
        }
        break;
      }
      case "code": {
        if (selected) {
          replacement = `\`${selected}\``;
          selectStart = start + 1;
          selectEnd = start + 1 + selected.length;
        } else {
          replacement = "`code`";
          selectStart = start + 1;
          selectEnd = start + 5;
        }
        break;
      }
      case "codeblock": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          replacement = `${prefix}\`\`\`\n${selected}\n\`\`\`\n`;
          selectStart = start + prefix.length + 4;
          selectEnd = selectStart + selected.length;
        } else {
          replacement = `${prefix}\`\`\`\ncode block\n\`\`\`\n`;
          selectStart = start + prefix.length + 4;
          selectEnd = selectStart + 10;
        }
        break;
      }
      default:
        return;
    }

    const updated = val.substring(0, start) + replacement + val.substring(end);
    onChange(updated);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(selectStart, selectEnd);
      }
    });
  };

  return (
    <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 ${className}`}>
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5">
        {/* Mode Tabs */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
              tab === "write"
                ? "border border-slate-200/80 bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
              tab === "preview"
                ? "border border-slate-200/80 bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
        </div>

        {/* Formatting Actions (Visible in Write mode) */}
        {tab === "write" && (
          <div className="flex flex-wrap items-center gap-0.5">
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("heading")}
              title="Add heading (###)"
              aria-label="Add heading"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Heading className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("bold")}
              title="Add bold text (**bold**)"
              aria-label="Add bold text"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("italic")}
              title="Add italic text (*italic*)"
              aria-label="Add italic text"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>

            <div className="mx-1 h-3.5 w-px bg-slate-300" />

            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("quote")}
              title="Insert quote (> quote)"
              aria-label="Insert quote"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("code")}
              title="Insert inline code (`code`)"
              aria-label="Insert inline code"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Code className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("codeblock")}
              title="Insert code block (```)"
              aria-label="Insert code block"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Code2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("link")}
              title="Insert link ([text](url))"
              aria-label="Insert link"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>

            <div className="mx-1 h-3.5 w-px bg-slate-300" />

            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("ul")}
              title="Add bulleted list (- item)"
              aria-label="Add bulleted list"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("ol")}
              title="Add numbered list (1. item)"
              aria-label="Add numbered list"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyMarkdown("task")}
              title="Add task checklist (- [ ] task)"
              aria-label="Add task checklist"
              className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
            >
              <ListTodo className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Editor / Preview Area */}
      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
          className="min-h-[140px] w-full resize-y rounded-none border-0 bg-white p-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-0 leading-relaxed"
        />
      ) : (
        <div className="min-h-[140px] max-h-[450px] overflow-y-auto bg-slate-50/40 p-4">
          <WorkPlanMarkdownRenderer content={value} />
        </div>
      )}
    </div>
  );
}
