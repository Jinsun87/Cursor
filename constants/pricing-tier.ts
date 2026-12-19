export interface Tier {
  name: "Starter" | "Pro";
  description: string;
  features: string[];
  featured?: boolean;
  priceId: {
    month: string;
    year: string;
  };
}

export const PricingTier: Tier[] = [
  {
    name: "Starter",
    description: "Free forever: every Walk reading, the reading plan, Calm me, Bible quizzes and Scripture for life\'s struggles.",
    features: [
      "Free forever, no card needed",
      "Walk: every recorded chapter read aloud, free, with the text on screen",
      "Sleep: Genesis and ten well-loved Psalms read softly for the night",
      "Reading plans for the whole Bible, free to read and hear in Walk",
      "Calm me: a prayer, box breathing, quiet sound, or a line to say",
      "Bible quizzes with a fact after every answer",
      "Scripture for anxiety, grief, anger and more",
    ],
    featured: false,
    priceId: {
      month: process.env.NEXT_PUBLIC_PADDLE_STARTER_MONTHLY_PRICE_ID || "",
      year: process.env.NEXT_PUBLIC_PADDLE_STARTER_ANNUAL_PRICE_ID || "",
    },
  },
  {
    name: "Pro",
    description: "Every Sleep chapter and Bible story, read softly for the night, with no ads anywhere.",
    features: [
      "7-day free trial on either plan",
      "$4.99/mo or $39.99/yr (save 33%)",
      "No ads anywhere on Lampstand",
      "Sleep: every book read softly for the night, with a sleep timer",
      "Bible stories: Women of the Bible and Bedtime Bible Stories",
      "5,000 bonus coins and a Premium badge",
      "Support independent, Scripture-first work",
    ],
    featured: true,
    priceId: {
      // No hard-coded fallbacks: a missing setting must not quietly point at another Paddle account.
      month: process.env.NEXT_PUBLIC_PADDLE_MONTHLY_PRICE_ID || "",
      year: process.env.NEXT_PUBLIC_PADDLE_ANNUAL_PRICE_ID || "",
    },
  },
];
