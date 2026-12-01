import { Link } from 'wouter';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background px-5 text-center text-primary">
      <p className="text-sm tracking-widest">ALTHEA · 404</p>
      <h1 className="font-display text-4xl">Esta página no está aquí</h1>
      <p>Vuelve al inicio para encontrar tu espacio.</p>
      <Link href="/" className="rounded-full bg-primary px-6 py-3 text-primary-foreground">Volver al inicio</Link>
    </div>
  );
}
