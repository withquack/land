// Where each of our machines is, by its name, as Service Status shows beside it; and what no customer uses yet,
// which it lists apart. Written from our ledger of machines: change it there and write this file again, rather
// than by hand.

export const machineWhere: Record<string, string> = {
  "teal": "Frankfurt, Germany",
};

export const inDevelopment: string[] = ["teal", "livery.quack.host"];
