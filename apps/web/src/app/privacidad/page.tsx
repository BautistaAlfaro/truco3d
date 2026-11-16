import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacidad y lista de espera — Liar's Truco",
  description: "Cómo tratamos los correos de la lista de espera y las analíticas opcionales.",
  alternates: { canonical: "/privacidad" }
};

export default function PrivacyPage() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <main id="contenido-principal" className="lg-legal">
      <Link href="/">← LIAR'S TRUCO</Link>
      <h1>PRIVACIDAD Y DATOS.</h1>
      <p>Última actualización: noviembre de 2026.</p>
      <h2>Lista de espera</h2>
      <p>Si elegís registrarte, utilizamos tu correo para enviarte un enlace de confirmación y un aviso relativo al lanzamiento. No registramos tu correo en la lista hasta que confirmás el enlace. Podés no registrarte y seguir viendo la página.</p>
      <h2>Proveedores</h2>
      <p>Usamos Resend para enviar correos y Supabase para guardar direcciones confirmadas, cuando el servicio esté habilitado. El formulario puede usar Cloudflare Turnstile para prevenir envíos automáticos.</p>
      <h2>Analíticas</h2>
      <p>Google Analytics 4 solo se carga si aceptás las analíticas opcionales. Recogemos eventos de navegación e interacción con la landing, sin enviar correos, manos privadas ni códigos de sala.</p>
      <h2>Conservación y baja</h2>
      <p>Conservaremos los registros hasta finalizar la campaña de lanzamiento o hasta que solicites su eliminación, lo que ocurra primero. No vendemos tus correos a anunciantes.</p>
      {contact ? <p>Para solicitar acceso, corrección o eliminación de tus datos escribí a <a href={"mailto:" + contact}>{contact}</a>.</p> : <p>El formulario permanecerá deshabilitado hasta publicar el contacto de privacidad.</p>}
      <p>Esta información describe la versión de prelanzamiento; revisaremos este aviso antes de habilitar nuevos servicios o publicidad.</p>
    </main>
  );
}
