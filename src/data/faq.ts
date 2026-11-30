/**
 * Frequently asked questions, shown on the home page, under the boxes
 * that say why QuackHost. A question whose whole answer is one of those
 * boxes is left out: DDoS protection, backups and changing size are said
 * there.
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
      "In under two minutes. Once you have paid, the server is set up automatically and the login details are sent to you.",
  },
  {
    id: "migration",
    question: "Can I transfer my server to QuackHost?",
    answer:
      "Yes. Upload your world files, plugins and configs through QuackPlane's file manager, and if you would like a hand with the move, we help for free.",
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
      "Yes. If you are not happy with your first order, tell us within 72 hours of placing it and we refund it in full. If you buy as a consumer in the EU, the EEA or the UK, you also keep your legal right to withdraw within 14 days. To ask for either, write to legal@quack.host.",
  },
  {
    id: "help",
    question: "Where do I get help?",
    answer:
      "Start with Guides & Tutorials on QuackVault, which take the common jobs one step at a time: plugins, mods, worlds, whitelists, and getting console players onto a Bedrock server. For anything else, ask our Discord flock, where fellow server administrators are happy to share what they know.",
  },
];
