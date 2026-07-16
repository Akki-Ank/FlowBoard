"use client";

/**
 * Testimonials — glass cards from (fictional) teams using FlowBoard.
 */
import { motion } from "framer-motion";
import { Quote } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

const TESTIMONIALS = [
  {
    quote:
      "Our design reviews went from screen-share chaos to everyone sketching on the same board. The cursors alone sold the team.",
    name: "Priya N.",
    role: "Head of Design, Nimbusly",
    color: "#6E62FF",
  },
  {
    quote:
      "We replaced three tools with FlowBoard. Retro boards, architecture diagrams, and the chat threads keep every decision in one place.",
    name: "Marcus T.",
    role: "Engineering Lead, Quantia",
    color: "#37C8FF",
  },
  {
    quote:
      "Facilitating workshops remotely used to drain me. Now I drop a template, share a join code, and the room just works.",
    name: "Elena R.",
    role: "Agile Coach, Halcyon Labs",
    color: "#4ADE80",
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="scroll-mt-24 bg-subtle/50 py-20 sm:py-28" aria-labelledby="testimonials-heading">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Loved by teams</span>
          <h2 id="testimonials-heading" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            The whiteboard people actually open
          </h2>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial, index) => (
            <motion.figure
              key={testimonial.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.1, ease: EASE }}
              className="glass flex flex-col justify-between rounded-2xl p-6 shadow-sm transition-transform duration-300 hover:-translate-y-1"
            >
              <div>
                <Quote className="size-5 opacity-40" style={{ color: testimonial.color }} />
                <blockquote className="mt-4 text-sm leading-relaxed">{testimonial.quote}</blockquote>
              </div>
              <figcaption className="mt-6 flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-9 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: testimonial.color }}
                >
                  {testimonial.name[0]}
                </span>
                <div>
                  <div className="text-sm font-semibold">{testimonial.name}</div>
                  <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
