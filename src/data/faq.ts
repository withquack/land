/**
 * Frequently asked questions, shown on the home page, under the boxes
 * that say why QuackHost. A question whose whole answer is one of those
 * boxes is left out: DDoS protection, backups and moving a server in are
 * said there.
 */

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    id: "setup-time",
    question: "How quickly can I get my server online?",
    answer:
      "In under two minutes. Once you have paid, the server is set up by itself, and an email says when it is ready, with the address players join at.",
  },
  {
    // Pricing says the same, under "How billing works".
    id: "size",
    question: "Can I change size later?",
    answer:
      "Yes, at any time, in the Client Portal. A bigger size is yours once you have paid the difference for the days left in the month. A smaller one is instant, as long as your files fit in it, and the difference comes back as credit. Your worlds, files and settings stay where they are.",
  },
  {
    id: "payment",
    question: "What payment methods do you accept?",
    answer:
      "Major credit cards and PayPal. Billing is monthly, with no contracts, and you can change your payment method at any time in the Client Portal.",
  },
  {
    // From the Terms of Service, "Refunds".
    id: "refund",
    question: "Can I get my money back?",
    answer:
      "Yes. If you are not happy with your first order, take it back within 72 hours of placing it, on the server's page in the Client Portal, and we refund it in full. If you buy as a consumer in the EU, the EEA or the UK, you also keep your legal right to withdraw within 14 days, on the same page.",
  },
  {
    id: "help",
    question: "Where do I get help?",
    answer:
      "Start with Guides & Tutorials on QuackVault, which take the common jobs one step at a time: plugins, mods, worlds, whitelists and inviting friends. For anything else, write to us in the Client Portal, where we answer within a day, or ask our Discord flock, where fellow server administrators are happy to share what they know.",
  },
];
