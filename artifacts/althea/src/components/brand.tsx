import { useState } from "react";
import { Link } from "wouter";
import { Show } from "@clerk/react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const asset = (p: string) => `${import.meta.env.BASE_URL}assets/${p}`;

/** Crop of the supplied logo showing the botanical psi symbol. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block shrink-0 rounded-full bg-[#fbfbf8]", className)}
      style={{
        backgroundImage: `url(${asset("logo-althea.png")})`,
        backgroundSize: "260%",
        backgroundPosition: "50% 14%",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}

export function Wordmark() {
  return (
    <span className="flex flex-col leading-none">
      <span className="font-display text-[1.45rem] text-primary tracking-tight">althea</span>
      <span className="text-[0.58rem] tracking-[0.32em] text-primary/80 mt-0.5">PSICOLOGÍA</span>
    </span>
  );
}

const links = [
  { href: "#enfoque", label: "Enfoque" },
  { href: "#espacio", label: "El espacio" },
  { href: "#sesiones", label: "Sesiones" },
  { href: "#proceso", label: "Cómo empezar" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
        <Link href="/" className="flex items-center gap-3" data-testid="link-home">
          <LogoMark className="h-11 w-11 ring-1 ring-border" />
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-sm text-foreground/75 transition-colors hover:text-primary" data-testid={`link-nav-${l.href.slice(1)}`}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Show when="signed-in">
            <Link href="/recepcion" className="text-sm text-foreground/70 hover:text-primary" data-testid="link-recepcion">Recepción</Link>
          </Show>
          <Show when="signed-out">
            <Link href="/sign-in" className="text-sm text-foreground/60 hover:text-primary" data-testid="link-signin">Acceso equipo</Link>
          </Show>
          <a href="#solicitud" className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5" data-testid="button-header-cta">
            Solicitar primera cita
          </a>
        </div>
        <button className="md:hidden p-2" onClick={() => setOpen(!open)} aria-label="Menú" data-testid="button-menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-border/60 px-5 pb-5 md:hidden animate-in fade-in slide-in-from-top-2">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 font-display text-xl text-primary">
              {l.label}
            </a>
          ))}
          <Show when="signed-in">
            <Link href="/recepcion" className="block py-3 text-sm text-muted-foreground">Recepción</Link>
          </Show>
          <Show when="signed-out">
            <Link href="/sign-in" className="block py-3 text-sm text-muted-foreground">Acceso equipo</Link>
          </Show>
          <a href="#solicitud" onClick={() => setOpen(false)} className="mt-2 block rounded-full bg-primary py-3 text-center text-sm text-primary-foreground">
            Solicitar primera cita
          </a>
        </div>
      )}
    </header>
  );
}
