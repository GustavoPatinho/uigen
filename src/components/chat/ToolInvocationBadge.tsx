"use client";

import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

interface ToolInvocationBadgeProps {
  toolInvocation: ToolInvocation;
}

function getLabel(toolName: string, args: Record<string, unknown>): string {
  const filename = typeof args.path === "string"
    ? args.path.split("/").pop() ?? args.path
    : undefined;

  if (toolName === "str_replace_editor") {
    switch (args.command) {
      case "create":     return filename ? `Creating ${filename}` : "Creating file";
      case "str_replace":
      case "insert":     return filename ? `Editing ${filename}` : "Editing file";
      case "view":       return filename ? `Viewing ${filename}` : "Viewing file";
      case "undo_edit":  return "Undoing edit";
    }
  }

  if (toolName === "file_manager") {
    switch (args.command) {
      case "rename": return filename ? `Renaming ${filename}` : "Renaming file";
      case "delete": return filename ? `Deleting ${filename}` : "Deleting file";
    }
  }

  return toolName;
}

export function ToolInvocationBadge({ toolInvocation }: ToolInvocationBadgeProps) {
  const { toolName, args, state } = toolInvocation;
  const completed = state === "result" && (toolInvocation as { result?: unknown }).result != null;
  const label = getLabel(toolName, (args ?? {}) as Record<string, unknown>);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {completed ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
