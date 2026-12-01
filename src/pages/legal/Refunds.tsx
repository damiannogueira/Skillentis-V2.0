import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackLink from "@/components/BackLink";

const CONTACT = "support@skillentisapp.com";

const ES = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Política de Reembolsos</h1>
    <p className="text-sm text-muted-foreground mb-8">Vigente desde: 22 de julio de 2026</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p>Ofrecemos una <strong className="text-foreground">garantía de reembolso de 30 días</strong>. Si no estás satisfecho con tu compra, puedes solicitar un reembolso completo dentro de los 30 días posteriores a la fecha de tu pedido.</p>

      <p><strong className="text-foreground">Cómo solicitar un reembolso.</strong> Los reembolsos son procesados por nuestro proveedor de pagos y Merchant of Record, Paddle. Puedes gestionar tu solicitud en <a href="https://paddle.net" target="_blank" rel="noopener noreferrer" className="text-primary underline">paddle.net</a> o escribiéndonos a {CONTACT} y te ayudaremos a iniciar el proceso.</p>

      <p><strong className="text-foreground">Suscripciones.</strong> Puedes cancelar tu suscripción en cualquier momento desde tu cuenta o mediante el portal de facturación de Paddle. Tras la cancelación conservarás el acceso hasta el final del periodo pagado. La solicitud de reembolso dentro de los 30 días te devolverá el importe de ese periodo.</p>

      <p><strong className="text-foreground">Renovaciones.</strong> Las renovaciones automáticas son reembolsables durante los 30 días posteriores a cada cobro si aún no has hecho un uso material del servicio en ese periodo.</p>

      <p><strong className="text-foreground">Contacto.</strong> {CONTACT}</p>
    </section>
  </>
);

const EN = () => (
  <>
    <h1 className="font-display text-3xl font-bold mb-2">Refund Policy</h1>
    <p className="text-sm text-muted-foreground mb-8">Effective: July 22, 2026</p>

    <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p>We offer a <strong className="text-foreground">30-day money-back guarantee</strong>. If you're not satisfied with your purchase, you can request a full refund within 30 days of your order date.</p>

      <p><strong className="text-foreground">How to request a refund.</strong> Refunds are processed by our payment provider and Merchant of Record, Paddle. You can request a refund at <a href="https://paddle.net" target="_blank" rel="noopener noreferrer" className="text-primary underline">paddle.net</a> or by contacting us at {CONTACT} and we will help you start the process.</p>

      <p><strong className="text-foreground">Subscriptions.</strong> You can cancel your subscription at any time from your account or via the Paddle billing portal. After cancellation you keep access until the end of the paid period. Requesting a refund within 30 days returns the amount charged for that period.</p>

      <p><strong className="text-foreground">Renewals.</strong> Automatic renewals are refundable within 30 days of each charge, provided you haven't materially used the service in that period.</p>

      <p><strong className="text-foreground">Contact.</strong> {CONTACT}</p>
    </section>
  </>
);

const Refunds = () => {
  const { i18n } = useTranslation();
  const es = i18n.language?.startsWith("es");
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{es ? "Política de Reembolsos · Skillentis" : "Refund Policy · Skillentis"}</title>
        <meta name="description" content={es ? "Garantía de reembolso de 30 días para todas las compras en Skillentis." : "30-day money-back guarantee on every Skillentis purchase."} />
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

export default Refunds;
