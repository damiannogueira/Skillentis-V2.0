import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";

const EFFECTIVE_DATE = "22 de julio de 2026";
const SELLER = "Damián Ignacio Nogueira";
const CONTACT = "support@skillentisapp.com";

const ES = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Términos y Condiciones</h1>
    <p className="text-sm text-muted-foreground mb-8">Vigente desde: {EFFECTIVE_DATE}</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p><strong className="text-foreground">1. Vendedor.</strong> Skillentis es operado por {SELLER}, persona física residente en Argentina ("nosotros"). Al utilizar Skillentis (la "Plataforma") aceptas estos Términos.</p>

      <p><strong className="text-foreground">2. Servicio.</strong> Skillentis analiza la actividad pública de perfiles de GitHub y genera métricas de evolución del desarrollador. No garantizamos disponibilidad ininterrumpida ni ausencia de errores.</p>

      <p><strong className="text-foreground">3. Cuenta.</strong> Debes proporcionar información veraz, mantenerla actualizada y ser responsable de la confidencialidad de tus credenciales y de la actividad realizada con tu cuenta. Debes tener capacidad legal para contratar.</p>

      <p><strong className="text-foreground">4. Uso aceptable.</strong> No podrás: (a) usar el servicio de forma ilegal o fraudulenta; (b) enviar spam o contenido malicioso; (c) infringir derechos de propiedad intelectual; (d) interferir con la seguridad de la Plataforma, incluyendo scraping masivo, pruebas de intrusión, malware o elusión de límites técnicos.</p>

      <p><strong className="text-foreground">5. Propiedad intelectual.</strong> El software, diseño, marca y contenidos de Skillentis son de nuestra propiedad. Te otorgamos una licencia limitada, no exclusiva, no transferible y revocable para usar la Plataforma dentro del plan contratado. Queda prohibido el ingeniería inversa, reventa o redistribución del servicio.</p>

      <p><strong className="text-foreground">6. Contenido de terceros (GitHub, IA).</strong> Skillentis procesa datos públicos obtenidos de la API de GitHub y utiliza modelos de IA para generar análisis. Los resultados pueden contener imprecisiones y no constituyen asesoramiento profesional, laboral ni financiero. Eres responsable de verificar la información antes de tomar decisiones basadas en ella.</p>

      <p><strong className="text-foreground">7. Pagos y suscripciones.</strong> Nuestros pedidos son gestionados por nuestro reseller online Paddle.com. Paddle.com es el Merchant of Record de todos nuestros pedidos. Paddle atiende todas las consultas de servicio al cliente y gestiona las devoluciones. Las condiciones de pago, facturación, impuestos, cancelación y reembolso se rigen por los <a href="https://www.paddle.com/legal/checkout-buyer-terms" target="_blank" rel="noopener noreferrer" className="text-primary underline">Buyer Terms de Paddle</a> y por nuestra Política de Reembolsos.</p>

      <p><strong className="text-foreground">8. Suspensión y terminación.</strong> Podemos suspender o terminar el acceso en caso de: (a) incumplimiento material de estos Términos; (b) impago; (c) riesgo de seguridad o fraude; (d) violaciones repetidas o graves de nuestras políticas. Al terminar, tu acceso cesa y podremos eliminar tus datos tras un plazo razonable.</p>

      <p><strong className="text-foreground">9. Garantías y responsabilidad.</strong> El servicio se ofrece "tal cual". En la máxima medida permitida por la ley, excluimos garantías implícitas de comerciabilidad e idoneidad para un propósito particular. Nuestra responsabilidad total agregada estará limitada al importe pagado en los 12 meses previos. No respondemos por daños indirectos, lucro cesante, pérdida de datos o de goodwill. No se excluye la responsabilidad por dolo o daños que la ley no permita limitar.</p>

      <p><strong className="text-foreground">10. Indemnidad.</strong> Nos indemnizarás por reclamos derivados de tu contenido, del uso ilícito del servicio o del incumplimiento de estos Términos.</p>

      <p><strong className="text-foreground">11. Ley aplicable.</strong> Estos Términos se rigen por las leyes de la República Argentina. Las controversias se someterán a los tribunales competentes del domicilio del vendedor, sin perjuicio de los derechos imperativos del consumidor.</p>

      <p><strong className="text-foreground">12. Cambios.</strong> Podemos actualizar estos Términos. Te notificaremos los cambios materiales con antelación razonable.</p>

      <p><strong className="text-foreground">13. Contacto.</strong> {CONTACT}</p>
    </section>
  </>
);

const EN = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Terms &amp; Conditions</h1>
    <p className="text-sm text-muted-foreground mb-8">Effective: July 22, 2026</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p><strong className="text-foreground">1. Seller.</strong> Skillentis is operated by {SELLER}, an individual resident in Argentina ("we", "us"). By using Skillentis (the "Platform") you agree to these Terms.</p>

      <p><strong className="text-foreground">2. Service.</strong> Skillentis analyzes public GitHub profile activity and produces developer-evolution metrics. We do not guarantee uninterrupted or error-free service.</p>

      <p><strong className="text-foreground">3. Account.</strong> You must provide accurate information, keep it updated, and are responsible for the confidentiality of your credentials and activity under your account. You must have legal capacity to contract.</p>

      <p><strong className="text-foreground">4. Acceptable use.</strong> You must not: (a) use the service unlawfully or fraudulently; (b) send spam or malicious content; (c) infringe intellectual-property rights; (d) interfere with the Platform's security, including mass scraping, intrusion testing, malware or circumvention of technical limits.</p>

      <p><strong className="text-foreground">5. Intellectual property.</strong> The Skillentis software, design, brand and content are our property. We grant you a limited, non-exclusive, non-transferable and revocable license to use the Platform within the plan you subscribe to. Reverse engineering, resale and redistribution are prohibited.</p>

      <p><strong className="text-foreground">6. Third-party content (GitHub, AI).</strong> Skillentis processes public data from the GitHub API and uses AI models to generate analyses. Outputs may contain inaccuracies and do not constitute professional, employment or financial advice. You are responsible for verifying information before acting on it.</p>

      <p><strong className="text-foreground">7. Payments and subscriptions.</strong> Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns. Payment, billing, tax, cancellation and refund mechanics are governed by <a href="https://www.paddle.com/legal/checkout-buyer-terms" target="_blank" rel="noopener noreferrer" className="text-primary underline">Paddle's Buyer Terms</a> and by our Refund Policy.</p>

      <p><strong className="text-foreground">8. Suspension and termination.</strong> We may suspend or terminate access for: (a) material breach of these Terms; (b) non-payment; (c) security or fraud risk; (d) repeated or serious policy violations. On termination your access ends and we may delete your data after a reasonable period.</p>

      <p><strong className="text-foreground">9. Warranties and liability.</strong> The service is provided "as is". To the fullest extent permitted by law, we disclaim implied warranties of merchantability and fitness for a particular purpose. Our aggregate liability is capped at the amount paid in the previous 12 months. We are not liable for indirect, consequential or special damages, loss of profits, data or goodwill. Liability that cannot be limited by law is not excluded.</p>

      <p><strong className="text-foreground">10. Indemnity.</strong> You will indemnify us for claims arising from your content, unlawful use of the service, or breach of these Terms.</p>

      <p><strong className="text-foreground">11. Governing law.</strong> These Terms are governed by the laws of Argentina. Disputes are submitted to the competent courts of the seller's domicile, without prejudice to mandatory consumer rights.</p>

      <p><strong className="text-foreground">12. Changes.</strong> We may update these Terms and will give reasonable notice of material changes.</p>

      <p><strong className="text-foreground">13. Contact.</strong> {CONTACT}</p>
    </section>
  </>
);

const Terms = () => {
  const { i18n } = useTranslation();
  const es = i18n.language?.startsWith("es");
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{es ? "Términos y Condiciones · Skillentis" : "Terms & Conditions · Skillentis"}</title>
        <meta name="description" content={es ? "Términos y Condiciones de uso de Skillentis." : "Skillentis Terms & Conditions."} />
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

export default Terms;
