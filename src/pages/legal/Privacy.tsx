import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";

const SELLER = "Damián Ignacio Nogueira";
const CONTACT = "support@skillentisapp.com";

const ES = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Política de Privacidad</h1>
    <p className="text-sm text-muted-foreground mb-8">Vigente desde: 22 de julio de 2026</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p><strong className="text-foreground">1. Responsable del tratamiento.</strong> {SELLER}, persona física residente en Argentina, actúa como responsable (data controller) de los datos personales tratados en Skillentis. Contacto: {CONTACT}.</p>

      <p><strong className="text-foreground">2. Datos que recopilamos.</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Cuenta:</strong> email, contraseña cifrada (o token del proveedor OAuth), nombre de usuario de GitHub que decidas vincular.</li>
        <li><strong className="text-foreground">Actividad:</strong> análisis solicitados, historial de uso, badges obtenidos, notificaciones.</li>
        <li><strong className="text-foreground">Datos técnicos:</strong> dirección IP, identificadores de dispositivo, tipo de navegador, logs de errores.</li>
        <li><strong className="text-foreground">Soporte:</strong> mensajes que nos envíes.</li>
        <li><strong className="text-foreground">Datos de GitHub:</strong> información pública que la API de GitHub expone del usuario analizado (repositorios, commits públicos, lenguajes, etc.).</li>
      </ul>

      <p><strong className="text-foreground">3. Finalidades y base legal.</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Prestar el servicio y gestionar tu cuenta — ejecución del contrato.</li>
        <li>Procesar pagos y suscripciones — ejecución del contrato (los datos de pago los recoge Paddle directamente).</li>
        <li>Seguridad y prevención del fraude — interés legítimo.</li>
        <li>Mejora del producto y análisis técnico agregado — interés legítimo.</li>
        <li>Soporte al cliente — ejecución del contrato / interés legítimo.</li>
        <li>Comunicaciones comerciales — consentimiento (revocable en cualquier momento).</li>
      </ul>

      <p><strong className="text-foreground">4. Destinatarios y subprocesadores.</strong> Compartimos datos con proveedores estrictamente necesarios:</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Paddle</strong> — Merchant of Record, procesa pagos, facturación, impuestos y gestión de reembolsos.</li>
        <li><strong className="text-foreground">Lovable Cloud (Supabase)</strong> — hosting, base de datos, autenticación y funciones serverless.</li>
        <li><strong className="text-foreground">Lovable AI Gateway</strong> — modelos de IA usados para generar los análisis.</li>
        <li><strong className="text-foreground">GitHub</strong> — origen de los datos públicos analizados.</li>
        <li>Asesores profesionales y autoridades cuando la ley lo exija.</li>
      </ul>

      <p><strong className="text-foreground">5. Transferencias internacionales.</strong> Algunos proveedores pueden tratar datos fuera de Argentina. Nos aseguramos de que existan garantías adecuadas (cláusulas contractuales estándar u equivalentes).</p>

      <p><strong className="text-foreground">6. Retención.</strong> Conservamos los datos mientras la cuenta esté activa y durante los plazos legales aplicables (facturación, prevención de fraude). Al eliminar tu cuenta, tus datos personales son borrados o anonimizados en un plazo razonable, salvo obligación legal de conservación.</p>

      <p><strong className="text-foreground">7. Tus derechos.</strong> Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad, así como retirar tu consentimiento, escribiendo a {CONTACT}. En Argentina puedes acudir a la Agencia de Acceso a la Información Pública si no estás conforme con la respuesta.</p>

      <p><strong className="text-foreground">8. Seguridad.</strong> Aplicamos medidas técnicas y organizativas razonables: cifrado en tránsito (TLS), control de acceso por roles, políticas de RLS en base de datos, hashing de credenciales y auditoría de accesos.</p>

      <p><strong className="text-foreground">9. Cookies.</strong> Usamos cookies estrictamente necesarias para mantener tu sesión y preferencias (por ejemplo, idioma). No usamos cookies publicitarias de terceros. Si en el futuro añadimos analítica, se te informará y se solicitará consentimiento cuando corresponda.</p>

      <p><strong className="text-foreground">10. Menores.</strong> El servicio no está dirigido a menores de 16 años.</p>

      <p><strong className="text-foreground">11. Cambios.</strong> Publicaremos cualquier cambio en esta página con una nueva fecha de vigencia.</p>

      <p><strong className="text-foreground">12. Contacto.</strong> {CONTACT}</p>
    </section>
  </>
);

const EN = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Privacy Notice</h1>
    <p className="text-sm text-muted-foreground mb-8">Effective: July 22, 2026</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p><strong className="text-foreground">1. Controller.</strong> {SELLER}, an individual resident in Argentina, acts as data controller for personal data processed on Skillentis. Contact: {CONTACT}.</p>

      <p><strong className="text-foreground">2. Data we collect.</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Account:</strong> email, hashed password (or OAuth provider token), GitHub username you choose to link.</li>
        <li><strong className="text-foreground">Activity:</strong> analyses requested, usage history, badges earned, notifications.</li>
        <li><strong className="text-foreground">Technical data:</strong> IP address, device identifiers, browser type, error logs.</li>
        <li><strong className="text-foreground">Support:</strong> messages you send us.</li>
        <li><strong className="text-foreground">GitHub data:</strong> public information exposed by the GitHub API for the analyzed user (repositories, public commits, languages, etc.).</li>
      </ul>

      <p><strong className="text-foreground">3. Purposes and legal basis.</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Providing the service and managing your account — contract performance.</li>
        <li>Processing payments and subscriptions — contract performance (payment data is collected directly by Paddle).</li>
        <li>Security and fraud prevention — legitimate interest.</li>
        <li>Product improvement and aggregated technical analytics — legitimate interest.</li>
        <li>Customer support — contract performance / legitimate interest.</li>
        <li>Marketing communications — consent (revocable at any time).</li>
      </ul>

      <p><strong className="text-foreground">4. Recipients and subprocessors.</strong> We share data with strictly necessary providers:</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Paddle</strong> — Merchant of Record, handles payments, billing, taxes and refunds.</li>
        <li><strong className="text-foreground">Lovable Cloud (Supabase)</strong> — hosting, database, authentication and serverless functions.</li>
        <li><strong className="text-foreground">Lovable AI Gateway</strong> — AI models used to generate analyses.</li>
        <li><strong className="text-foreground">GitHub</strong> — source of the public data analyzed.</li>
        <li>Professional advisers and authorities where required by law.</li>
      </ul>

      <p><strong className="text-foreground">5. International transfers.</strong> Some providers may process data outside Argentina. We ensure appropriate safeguards are in place (standard contractual clauses or equivalent).</p>

      <p><strong className="text-foreground">6. Retention.</strong> We keep data while the account is active and during applicable legal periods (billing, fraud prevention). When you delete your account, your personal data is deleted or anonymized within a reasonable period, except where legal retention applies.</p>

      <p><strong className="text-foreground">7. Your rights.</strong> You may exercise the rights of access, rectification, erasure, objection, restriction and portability, and withdraw consent, by contacting {CONTACT}. In Argentina you may lodge a complaint with the Agencia de Acceso a la Información Pública.</p>

      <p><strong className="text-foreground">8. Security.</strong> We apply reasonable technical and organizational measures: encryption in transit (TLS), role-based access control, database RLS policies, credential hashing and access auditing.</p>

      <p><strong className="text-foreground">9. Cookies.</strong> We use strictly necessary cookies to keep your session and preferences (e.g. language). We do not use third-party advertising cookies. If we later add analytics, we will inform you and request consent where required.</p>

      <p><strong className="text-foreground">10. Minors.</strong> The service is not directed at users under 16.</p>

      <p><strong className="text-foreground">11. Changes.</strong> Any changes will be posted on this page with a new effective date.</p>

      <p><strong className="text-foreground">12. Contact.</strong> {CONTACT}</p>
    </section>
  </>
);

const Privacy = () => {
  const { i18n } = useTranslation();
  const es = i18n.language?.startsWith("es");
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{es ? "Política de Privacidad · Skillentis" : "Privacy Notice · Skillentis"}</title>
        <meta name="description" content={es ? "Cómo trata Skillentis tus datos personales." : "How Skillentis handles your personal data."} />
      </Helmet>
      <Navbar />
      <main className="container max-w-3xl mx-auto px-6 pt-24 pb-16">
        <BackLink />
        {es ? <ES /> : <EN />}
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
