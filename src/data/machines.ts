// Our machines, by name, as Service Status shows beside each: where it is, and whether it is a test machine, with
// no customers' servers on it. Written from our ledger of machines: change it there and write this file again,
// rather than by hand.

export const machines: Record<string, { where: string; test: boolean }> = {
  "teal": { where: "Frankfurt, Germany", test: true },
};
