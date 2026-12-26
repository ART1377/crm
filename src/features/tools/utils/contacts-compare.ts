import type { CrossCheckPerson, ParsedContact } from '../types/contacts-cross-check';

class UnionFind {
  private parent = new Map<string, string>();

  add(x: string): void {
    if (!this.parent.has(x)) this.parent.set(x, x);
  }

  find(x: string): string {
    const p = this.parent.get(x);
    if (!p || p === x) return x;
    const root = this.find(p);
    this.parent.set(x, root);
    return root;
  }

  union(x: string, y: string): void {
    const rx = this.find(x);
    const ry = this.find(y);
    if (rx !== ry) this.parent.set(rx, ry);
  }
}

/** شماره‌های هم‌نام در یک فایل را جمع می‌کند (شخص = نام + لیست شماره). */
function groupPhonesByName(contacts: ParsedContact[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const c of contacts) {
    if (!c.name) continue;
    if (!map.has(c.name)) map.set(c.name, []);
    map.get(c.name)!.push(c.phone);
  }
  return map;
}

export function compareContacts(a: ParsedContact[], b: ParsedContact[]): CrossCheckPerson[] {
  const uf = new UnionFind();
  for (const c of a) uf.add(c.phone);
  for (const c of b) uf.add(c.phone);

  // ۱) شماره‌های هم‌نام در A → یک شخص
  for (const phones of groupPhonesByName(a).values()) {
    for (let i = 1; i < phones.length; i++) uf.union(phones[0], phones[i]);
  }

  // ۲) شماره‌های هم‌نام در B → یک شخص
  for (const phones of groupPhonesByName(b).values()) {
    for (let i = 1; i < phones.length; i++) uf.union(phones[0], phones[i]);
  }

  // (شماره‌ای که در هر دو فایل هست خودبه‌خود یک گره در Union-Find است.)

  const phoneSetA = new Set(a.map((c) => c.phone));
  const phoneSetB = new Set(b.map((c) => c.phone));
  const nameByPhoneA = new Map(a.map((c) => [c.phone, c.name]));
  const nameByPhoneB = new Map(b.map((c) => [c.phone, c.name]));
  const allPhones = new Set([...phoneSetA, ...phoneSetB]);

  const groups = new Map<
    string,
    { phones: Set<string>; namesA: Set<string>; namesB: Set<string>; inA: boolean; inB: boolean }
  >();

  for (const phone of allPhones) {
    const root = uf.find(phone);
    if (!groups.has(root)) {
      groups.set(root, {
        phones: new Set(),
        namesA: new Set(),
        namesB: new Set(),
        inA: false,
        inB: false,
      });
    }
    const g = groups.get(root)!;
    g.phones.add(phone);

    if (phoneSetA.has(phone)) {
      g.inA = true;
      const name = nameByPhoneA.get(phone);
      if (name) g.namesA.add(name);
    }
    if (phoneSetB.has(phone)) {
      g.inB = true;
      const name = nameByPhoneB.get(phone);
      if (name) g.namesB.add(name);
    }
  }

  return Array.from(groups.values())
    .map((g) => {
      const phones = Array.from(g.phones).sort();
      return {
        id: phones.join(','),
        phones,
        nameA: Array.from(g.namesA).join(' / '),
        nameB: Array.from(g.namesB).join(' / '),
        inA: g.inA,
        inB: g.inB,
      };
    })
    .sort((x, y) => x.phones[0].localeCompare(y.phones[0]));
}
