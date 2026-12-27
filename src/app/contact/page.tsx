import type { Metadata } from "next";
import { Legend } from "@/components/ui";
import { ContactForm } from "@/components/contact/ContactForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact",
  description: "Contact VINZOLA CREATION — studio enquiries, bulk custom printing and support.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 md:px-8 md:py-16">
      <header className="border-b border-line pb-6">
        <Legend className="text-violet-2">Contact — studio hours 10:00 to 20:00 IST</Legend>
        <h1 className="display mt-4 text-[clamp(2.4rem,7vw,5.5rem)] text-chalk">
          Talk to us.
        </h1>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <ContactForm />

        <aside className="space-y-4">
          <div className="plate p-5">
            <Legend className="block border-b border-line pb-3">Direct lines</Legend>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <p className="legend">WhatsApp support</p>
                <a
                  href="https://wa.me/919820000001?text=Hi%20VINZOLA%20CREATION"
                  target="_blank"
                  rel="noreferrer"
                  className="text-chalk underline decoration-violet underline-offset-4 hover:text-violet-2"
                >
                  +91 98200 00001
                </a>
              </li>
              <li>
                <p className="legend">Studio orders</p>
                <a
                  href="mailto:studio@vinzolacreation.com"
                  className="text-chalk underline decoration-violet underline-offset-4 hover:text-violet-2"
                >
                  studio@vinzolacreation.com
                </a>
              </li>
              <li>
                <p className="legend">Bulk &amp; wholesale</p>
                <a
                  href="mailto:bulk@vinzolacreation.com"
                  className="text-chalk underline decoration-violet underline-offset-4 hover:text-violet-2"
                >
                  bulk@vinzolacreation.com
                </a>
              </li>
              <li>
                <p className="legend">Press</p>
                <a
                  href="mailto:press@vinzolacreation.com"
                  className="text-chalk underline decoration-violet underline-offset-4 hover:text-violet-2"
                >
                  press@vinzolacreation.com
                </a>
              </li>
            </ul>
          </div>

          <div className="plate p-5">
            <Legend className="block border-b border-line pb-3">Studio address</Legend>
            <address className="mt-4 not-ink not-italic text-sm leading-relaxed text-mute">
              VINZOLA CREATION
              <br />
              Unit 14, Raveline Industrial Estate
              <br />
              Off Dr Ambedkar Road
              <br />
              Mumbai, Maharashtra 400012
              <br />
              India
            </address>
          </div>

          <div className="plate p-5">
            <Legend className="block border-b border-line pb-3">Bulk custom printing</Legend>
            <p className="mt-3 text-sm leading-relaxed text-mute">
              Orders from 25 pieces get dedicated screens, size-run sorting and a named
              coordinator. Send artwork and quantities — a quote lands the same day.
            </p>
            <p className="legend mt-3">₹149 / pc at 100 units · setup waived above 250</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
