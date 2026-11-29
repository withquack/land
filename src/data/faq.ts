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
      "Your server is ready in under 2 minutes! Once you complete payment, our system automatically provisions your server and sends you the login details. No waiting around – you can start building your world immediately.",
  },
  {
    id: "migration",
    question: "Can I transfer my server to QuackHost?",
    answer:
      "Yes! We'll help you migrate your server to QuackHost for free. Just upload your world files, plugins, and configs through QuackPlane's file manager. Our support team can also assist with the transfer to make sure everything works perfectly on our platform.",
  },
  {
    id: "payment",
    question: "What payment methods do you accept?",
    answer:
      "We accept all major credit cards, PayPal, and various digital payment methods. Billing is monthly with no long-term contracts required. You can update your payment method anytime through the client portal.",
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
