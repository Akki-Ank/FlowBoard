"use client";

import { motion } from "framer-motion";
import type { BoardTemplate } from "@flowboard/shared";

interface TemplateDef {
  id: BoardTemplate;
  label: string;
  emoji: string;
  colors: [string, string];
}

const TEMPLATES: TemplateDef[] = [
  { id: "blank", label: "Blank board", emoji: "⬜", colors: ["#9CA3AF", "#D1D5DB"] },
  { id: "brainstorm", label: "Brainstorm", emoji: "💡", colors: ["#FDE68A", "#FBBF24"] },
  { id: "retro", label: "Retro", emoji: "🌤", colors: ["#BBF7D0", "#4ADE80"] },
  { id: "flowchart", label: "Flowchart", emoji: "🔀", colors: ["#BFDBFE", "#60A5FA"] },
  { id: "kanban", label: "Kanban", emoji: "📋", colors: ["#FBCFE8", "#F472B6"] },
  { id: "mindmap", label: "Mind map", emoji: "🧠", colors: ["#DDD6FE", "#A78BFA"] },
];

/**
 * Starter templates. Selecting one opens the create-workspace dialog with
 * the template carried along, so the workspace's first board is pre-seeded.
 */
export function TemplatesRow({ onSelect }: { onSelect: (template: BoardTemplate) => void }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {TEMPLATES.map((template, index) => (
        <motion.button
          key={template.id}
          type="button"
          onClick={() => onSelect(template.id)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.04 }}
          className="group flex w-32 shrink-0 flex-col gap-2 rounded-xl border bg-card p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
        >
          <span
            className="flex size-9 items-center justify-center rounded-lg text-lg"
            style={{ background: `linear-gradient(135deg, ${template.colors[0]}, ${template.colors[1]})` }}
          >
            {template.emoji}
          </span>
          <span className="text-xs font-medium">{template.label}</span>
        </motion.button>
      ))}
    </div>
  );
}
