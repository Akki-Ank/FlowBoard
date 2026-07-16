/**
 * Infinite logo marquee. The companies are illustrative brand marks for the
 * demo product — deliberately fictional.
 */
const COMPANIES = [
  "Nimbusly",
  "Quantia",
  "Fernworks",
  "Halcyon Labs",
  "Mooncrest",
  "Driftline",
  "Papertrail Co",
  "Orbital Eight",
  "Kestrel HQ",
  "Bloomfield",
];

function Row() {
  return (
    <div className="flex shrink-0 items-center gap-14 pr-14">
      {COMPANIES.map((name) => (
        <span
          key={name}
          className="whitespace-nowrap font-display text-lg font-semibold tracking-tight text-muted-foreground/60 transition-colors hover:text-foreground"
        >
          {name}
        </span>
      ))}
    </div>
  );
}

export function LogoMarquee() {
  return (
    <section className="py-14" aria-label="Teams building on FlowBoard">
      <p className="mb-8 text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        Powering whiteboards at forward-thinking teams
      </p>
      <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max motion-safe:animate-marquee motion-reduce:flex-wrap motion-reduce:justify-center">
          <Row />
          <Row aria-hidden />
        </div>
      </div>
    </section>
  );
}
