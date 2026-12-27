/* VINZOLA CREATION — database seed (node scripts/seed.mjs) */
import "dotenv/config";
import pg from "pg";
import { randomBytes, scryptSync } from "crypto";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const c = await pool.connect();

function hash(pw) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
const q = async (text, params) => (await c.query(text, params)).rows;

const already = await q("select count(*)::int as n from products");
if (already[0].n > 0) {
  console.log("Seed skipped — products already exist:", already[0].n);
  c.release();
  await pool.end();
  process.exit(0);
}

/* ------------------------------ users ------------------------------ */
const admin = (
  await q(
    `insert into users (email, password_hash, name, phone, role, email_verified)
     values ($1,$2,$3,$4,'admin',true) returning id`,
    ["admin@vinzolacreation.com", hash("VinZola@2026"), "Vinzola Studio", "+91 98200 00001"]
  )
)[0];
await q(
  `insert into admin_users (user_id, title, permissions) values ($1,$2,$3::jsonb)`,
  [admin.id, "Founder / Super Admin", JSON.stringify(["all"])]
);

const customers = [];
for (const [name, email, phone] of [
  ["Aarav Mehta", "aarav.mehta@example.com", "+91 99870 11223"],
  ["Ishita Rao", "ishita.rao@example.com", "+91 99870 44556"],
  ["Kabir Singh", "kabir.singh@example.com", "+91 99870 77889"],
  ["Meera Nair", "meera.nair@example.com", "+91 99870 33445"],
]) {
  const u = (
    await q(
      `insert into users (email, password_hash, name, phone, role, email_verified)
       values ($1,$2,$3,$4,'customer',true) returning id`,
      [email, hash("password123"), name, phone]
    )
  )[0];
  await q(`insert into profiles (user_id, preferred_size) values ($1,$2)`, [u.id, "L"]);
  await q(
    `insert into addresses (user_id, label, full_name, phone, line1, line2, city, state, postal_code, is_default)
     values ($1,'Home',$2,$3,$4,$5,$6,$7,$8,true)`,
    [
      u.id,
      name,
      phone,
      "Flat 12B, Raveline Society",
      "Off Linking Road",
      "Mumbai",
      "Maharashtra",
      "400052",
    ]
  );
  customers.push({ id: u.id, email, name, phone });
}

/* --------------------------- categories --------------------------- */
const cats = {};
for (const [slug, name, description, sort] of [
  ["oversized-tees", "Oversized T-Shirts", "Boxy, dropped-shoulder heavyweight cotton.", 1],
  ["printed-tees", "Printed T-Shirts", "Screen printed graphics, water-based inks.", 2],
  ["hoodies", "Premium Hoodies", "Brushed fleece, 480 GSM, double-lined hoods.", 3],
  ["sweatshirts", "Premium Sweatshirts", "Loopback cotton, raglan construction.", 4],
  ["custom", "Custom & Personalised", "Your artwork, printed in our studio.", 5],
]) {
  const r = (
    await q(
      `insert into product_categories (slug, name, description, sort_order) values ($1,$2,$3,$4) returning id`,
      [slug, name, description, sort]
    )
  )[0];
  cats[slug] = r.id;
}

/* ---------------------------- products ---------------------------- */
const IMG = {
  tee: "/images/prod-tee.jpg",
  hoodie: "/images/prod-hoodie.jpg",
  sweat: "/images/prod-sweatshirt.jpg",
  look1: "/images/look-01.jpg",
  look2: "/images/look-02.jpg",
  studio: "/images/print-studio.jpg",
  atelier: "/images/atelier.jpg",
};

const products = [
  {
    slug: "void-oversized-tee",
    name: "Void Oversized Tee",
    cat: "oversized-tees",
    collection: "new",
    subtitle: "240 GSM · Boxy fit",
    description:
      "Cut wide through the body with a dropped shoulder and a ribbed collar that holds its shape. Heavyweight combed cotton, garment washed for a matte, broken-in hand. Screen printed in-house with a single pass of water-based ink.",
    price: 1299,
    compare: 1799,
    sku: "VC-OT-001",
    images: [IMG.tee, IMG.look2, IMG.atelier],
    colors: [["Matte Black", "#0C0C0F"], ["Bone White", "#EDEDE8"]],
    featured: true,
    sold: 412,
    rating: 5,
  },
  {
    slug: "shadow-box-tee",
    name: "Shadow Box Tee",
    cat: "oversized-tees",
    collection: "best",
    subtitle: "260 GSM · Heavyweight",
    description:
      "The heaviest tee we make. Dense jersey with a tight neck rib, side-seamed for structure and finished with a woven hem tab carrying the VC monogram.",
    price: 1399,
    compare: 1899,
    sku: "VC-OT-002",
    images: [IMG.look2, IMG.tee, IMG.atelier],
    colors: [["Charcoal", "#2A2A31"], ["Matte Black", "#0C0C0F"]],
    featured: true,
    sold: 388,
    rating: 5,
  },
  {
    slug: "silkscreen-riot-tee",
    name: "Silkscreen Riot Tee",
    cat: "printed-tees",
    collection: "best",
    subtitle: "Hand-pulled print",
    description:
      "Hand-pulled across four screens on a manual carousel. Slight registration variance is the signature, not a defect — no two pieces are identical.",
    price: 1599,
    compare: 2099,
    sku: "VC-PT-003",
    images: [IMG.studio, IMG.tee, IMG.look1],
    colors: [["Matte Black", "#0C0C0F"], ["Ash Grey", "#8A8A93"]],
    featured: true,
    sold: 265,
    rating: 4,
  },
  {
    slug: "monogram-tee-001",
    name: "Monogram Tee 001",
    cat: "printed-tees",
    collection: "new",
    subtitle: "Tonal VC monogram",
    description:
      "The VC monogram, machined into the chest in tonal ink with a metallic silver hit on the reverse yoke. Minimal from a distance, precise up close.",
    price: 1499,
    compare: null,
    sku: "VC-PT-004",
    images: [IMG.tee, IMG.look2],
    colors: [["Matte Black", "#0C0C0F"], ["Bone White", "#EDEDE8"]],
    featured: false,
    sold: 197,
    rating: 5,
  },
  {
    slug: "night-shift-hoodie",
    name: "Night Shift Hoodie",
    cat: "hoodies",
    collection: "hoodie",
    subtitle: "480 GSM · Brushed fleece",
    description:
      "Double-lined hood with a concealed drawcord channel, kangaroo pocket bar-tacked at both stress points, and ribbed cuffs that stay put. Built for 3am studio sessions.",
    price: 2999,
    compare: 3799,
    sku: "VC-HD-005",
    images: [IMG.hoodie, IMG.look1, IMG.atelier],
    colors: [["Matte Black", "#0C0C0F"], ["Charcoal", "#2A2A31"]],
    featured: true,
    sold: 521,
    rating: 5,
  },
  {
    slug: "carbon-panel-hoodie",
    name: "Carbon Panel Hoodie",
    cat: "hoodies",
    collection: "hoodie",
    subtitle: "Paneled construction",
    description:
      "Contrast paneling across the sleeve and hood in two weights of fleece, joined with a raised coverstitch. A quieter silhouette with a technical edge.",
    price: 3299,
    compare: 3999,
    sku: "VC-HD-006",
    images: [IMG.look1, IMG.hoodie],
    colors: [["Charcoal", "#2A2A31"], ["Matte Black", "#0C0C0F"]],
    featured: false,
    sold: 174,
    rating: 4,
  },
  {
    slug: "graphite-crew-sweatshirt",
    name: "Graphite Crew Sweatshirt",
    cat: "sweatshirts",
    collection: "sweatshirt",
    subtitle: "420 GSM · Loopback",
    description:
      "Raglan sleeves, a flat-knit crew collar and dense loopback cotton that drapes rather than balloons. The layer that does most of the work.",
    price: 2499,
    compare: 2999,
    sku: "VC-SW-007",
    images: [IMG.sweat, IMG.atelier, IMG.look2],
    colors: [["Charcoal", "#2A2A31"], ["Ash Grey", "#8A8A93"]],
    featured: true,
    sold: 302,
    rating: 5,
  },
  {
    slug: "ash-raglan-sweatshirt",
    name: "Ash Raglan Sweatshirt",
    cat: "sweatshirts",
    collection: "sweatshirt",
    subtitle: "Raglan · Tonal stitch",
    description:
      "A lighter loopback with a dropped raglan seam and tonal topstitch throughout. Wears equally well over a tee or under the Night Shift hoodie.",
    price: 2599,
    compare: null,
    sku: "VC-SW-008",
    images: [IMG.atelier, IMG.sweat],
    colors: [["Bone White", "#EDEDE8"], ["Ash Grey", "#8A8A93"]],
    featured: false,
    sold: 143,
    rating: 4,
  },
  {
    slug: "lot-001-heavyweight-hoodie",
    name: "LOT 001 Heavyweight Hoodie",
    cat: "hoodies",
    collection: "limited",
    subtitle: "Limited · 150 pieces",
    description:
      "Our first limited run. 550 GSM loopback, boxed fit, numbered woven label inside the hem. Each piece is inspected and logged before it ships.",
    price: 3499,
    compare: 4499,
    sku: "VC-LT-009",
    images: [IMG.hoodie, IMG.look1, IMG.studio],
    colors: [["Matte Black", "#0C0C0F"]],
    featured: true,
    sold: 150,
    rating: 5,
  },
  {
    slug: "personalised-name-tee",
    name: "Personalised Name Tee",
    cat: "custom",
    collection: "new",
    subtitle: "Your name, your font",
    description:
      "Choose the garment, type your name, pick a typeface and ink colour. Printed to order in the studio — approve the proof and we pull the print.",
    price: 1699,
    compare: null,
    sku: "VC-CU-010",
    images: [IMG.studio, IMG.tee],
    colors: [["Matte Black", "#0C0C0F"], ["Bone White", "#EDEDE8"], ["Deep Violet", "#3B2E7A"]],
    featured: false,
    sold: 96,
    rating: 5,
  },
  {
    slug: "studio-oversized-tee-bone",
    name: "Studio Oversized Tee — Bone",
    cat: "oversized-tees",
    collection: "new",
    subtitle: "240 GSM · Bone",
    description:
      "The Void pattern in undyed bone cotton. Same boxy block, same collar, a completely different attitude in daylight.",
    price: 1399,
    compare: 1799,
    sku: "VC-OT-011",
    images: [IMG.look2, IMG.tee, IMG.atelier],
    colors: [["Bone White", "#EDEDE8"]],
    featured: false,
    sold: 88,
    rating: 4,
  },
  {
    slug: "core-loopback-sweatshirt",
    name: "Core Loopback Sweatshirt",
    cat: "sweatshirts",
    collection: "best",
    subtitle: "400 GSM · Everyday",
    description:
      "The workhorse. Reinforced neck tape, set-in sleeves and a hem that holds its rib. Made to be worn three times a week.",
    price: 2299,
    compare: 2799,
    sku: "VC-SW-012",
    images: [IMG.sweat, IMG.look1],
    colors: [["Matte Black", "#0C0C0F"], ["Charcoal", "#2A2A31"]],
    featured: false,
    sold: 231,
    rating: 5,
  },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];
const stockSeed = [14, 22, 31, 18, 9, 26, 3, 17, 24, 12, 29, 6];

for (let i = 0; i < products.length; i++) {
  const p = products[i];
  const row = (
    await q(
      `insert into products (slug, name, category_id, collection, subtitle, description, price,
        compare_at_price, discount_percent, sku, is_published, is_featured, rating, review_count, sold_count)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11,$12,0,$13) returning id`,
      [
        p.slug,
        p.name,
        cats[p.cat],
        p.collection,
        p.subtitle,
        p.description,
        p.price,
        p.compare,
        p.compare ? Math.round(((p.compare - p.price) / p.compare) * 100) : 0,
        p.sku,
        p.featured,
        p.rating,
        p.sold,
      ]
    )
  )[0];

  for (let j = 0; j < p.images.length; j++) {
    await q(
      `insert into product_images (product_id, url, alt, position, is_primary) values ($1,$2,$3,$4,$5)`,
      [row.id, p.images[j], `${p.name} — view ${j + 1}`, j, j === 0]
    );
  }

  for (const [color, hex] of p.colors) {
    for (let s = 0; s < SIZES.length; s++) {
      const stock = Math.max(
        0,
        stockSeed[(i + s) % stockSeed.length] - (s % 3) * 4 - (p.colors.length > 1 ? 3 : 0)
      );
      await q(
        `insert into product_variants (product_id, size, color, color_hex, stock, sku)
         values ($1,$2,$3,$4,$5,$6)`,
        [row.id, SIZES[s], color, hex, stock, `${p.sku}-${SIZES[s]}-${color.slice(0, 3).toUpperCase()}`]
      );
    }
  }
}

/* ----------------------------- reviews ---------------------------- */
const allProducts = await q("select id, name from products");
const reviewData = [
  ["Aarav Mehta", 5, "Best oversized fit I've owned", "Shoulders sit exactly right and the collar hasn't stretched after ten washes. The print is still crisp."],
  ["Ishita Rao", 5, "Feels twice the price", "The fleece on the hoodie is genuinely heavy. Packaging and the woven label details feel luxury."],
  ["Kabir Singh", 4, "Slightly wide, size down if between", "I'm 5'9\" and took an L — perfect boxy look. Colour is exactly as photographed."],
  ["Meera Nair", 5, "Custom print turnaround was fast", "Uploaded my artwork on Tuesday, proof approved Wednesday, delivered Friday. Print quality is exact."],
  ["Rohan Das", 5, "My third order", "Ordered the Graphite Crew twice now. Loopback cotton holds up to machine washing without pilling."],
  ["Sana Kapoor", 4, "Great quality, shipping took a day longer", "Product itself is flawless. Stitching at the hem is the detail that gives it away as premium."],
  ["Dev Patel", 5, "LOT 001 is special", "Numbered label inside the hem, box arrived sealed. Worth every rupee."],
  ["Nisha Verma", 5, "Soft but structured", "Doesn't droop like other oversized tees. The 240 GSM makes all the difference."],
];
for (let i = 0; i < reviewData.length; i++) {
  const [author, rating, title, body] = reviewData[i];
  const p = allProducts[i % allProducts.length];
  await q(
    `insert into reviews (product_id, author, rating, title, body, is_approved) values ($1,$2,$3,$4,$5,true)`,
    [p.id, author, rating, title, body]
  );
}
await q(
  `update products p set review_count = (select count(*) from reviews r where r.product_id = p.id)`
);

/* ----------------------------- coupons ---------------------------- */
for (const c2 of [
  ["WELCOME10", "10% off your first VINZOLA order", "percent", 10, 999, 500, 500],
  ["IDENTITY20", "20% off orders above ₹2,499", "percent", 20, 2499, 800, 200],
  ["LOT001", "₹500 off the limited LOT 001 drop", "flat", 500, 3000, null, 150],
  ["STUDIO5", "₹50 off custom printing studio orders", "flat", 50, 799, null, 1000],
]) {
  await q(
    `insert into coupons (code, description, type, value, min_order, max_discount, max_uses, is_active)
     values ($1,$2,$3,$4,$5,$6,$7,true)`,
    c2
  );
}

/* -------------------------- custom designs ------------------------ */
const d1 = (
  await q(
    `insert into custom_designs (user_id, title, garment, base_color, side, layers, artwork_url, status, price)
     values ($1,'Midnight Type Study','hoodie','#0C0C0F','front',$2,'/images/print-studio.jpg','approved',600) returning id`,
    [customers[0].id, JSON.stringify([{ type: "text", value: "WEAR YOUR IDENTITY", x: 50, y: 38, size: 34, color: "#F4F4F5", font: "Archivo Black", rot: 0 }])]
  )
)[0];
await q(
  `insert into custom_print_orders (user_id, design_id, garment, quantity, instructions, print_charge, status, progress)
   values ($1,$2,'hoodie',6,'Water-based ink, front chest 12in wide. Match proof exactly.',600,'printing',60)`,
  [customers[0].id, d1.id]
);
const d2 = (
  await q(
    `insert into custom_designs (user_id, title, garment, base_color, side, layers, status, price)
     values ($1,'Crew Logo Placement','oversized-tee','#EDEDE8','back',$2,'submitted',350) returning id`,
    [customers[1].id, JSON.stringify([{ type: "text", value: "ATELIER 26", x: 50, y: 55, size: 26, color: "#0C0C0F", font: "Space Mono", rot: -4 }])]
  )
)[0];
await q(
  `insert into custom_print_orders (user_id, design_id, garment, quantity, instructions, print_charge, status, progress)
   values ($1,$2,'oversized-tee',24,'Bulk order for studio staff. Size run S–XL, neck label swapped.',350,'submitted',10)`,
  [customers[1].id, d2.id]
);

/* ----------------------------- orders ----------------------------- */
const variantRows = await q(
  `select v.id, v.size, v.color, v.stock, v.product_id, p.name, p.price,
          (select url from product_images i where i.product_id = p.id order by position limit 1) as image
   from product_variants v join products p on p.id = v.product_id order by random() limit 40`
);
const statuses = [
  "Delivered",
  "Shipped",
  "Printing",
  "Pending",
  "Confirmed",
  "Quality Check",
  "Out for Delivery",
  "Processing",
];
const methods = ["razorpay", "razorpay", "cod", "razorpay", "upi", "cod", "razorpay", "razorpay"];

for (let i = 0; i < 8; i++) {
  const cust = customers[i % customers.length];
  const items = variantRows.slice(i * 3, i * 3 + 2 + (i % 2));
  if (!items.length) continue;
  let subtotal = 0;
  const lines = items.map((v) => {
    const qty = 1 + (i % 3);
    const unit = v.price;
    subtotal += unit * qty;
    return { v, qty, unit, total: unit * qty };
  });
  const discount = i % 3 === 0 ? Math.round(subtotal * 0.1) : 0;
  const ship = subtotal - discount >= 2999 ? 0 : 99;
  const total = subtotal - discount + ship;
  const status = statuses[i];
  const daysAgo = (8 - i) * 2;
  const placed = new Date(Date.now() - daysAgo * 86400000);

  const order = (
    await q(
      `insert into orders (order_number, user_id, email, customer_name, phone, address, subtotal, discount,
         shipping, total, coupon_code, payment_method, payment_status, status, tracking_number, carrier, placed_at, updated_at)
       values ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17) returning id, order_number`,
      [
        `VC-LOT${String(1000 + i)}`,
        cust.id,
        cust.email ?? `customer${i}@example.com`,
        ["Aarav Mehta", "Ishita Rao", "Kabir Singh", "Meera Nair"][i % 4],
        "+91 99870 11223",
        JSON.stringify({
          fullName: "Aarav Mehta",
          line1: "Flat 12B, Raveline Society",
          line2: "Off Linking Road",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400052",
          country: "India",
          phone: "+91 99870 11223",
        }),
        subtotal,
        discount,
        ship,
        total,
        i % 3 === 0 ? "WELCOME10" : null,
        methods[i],
        methods[i] === "cod" ? "pending" : i < 5 ? "captured" : "authorized",
        status,
        i >= 4 ? `VCX${Math.floor(Math.random() * 900000 + 100000)}` : null,
        i >= 4 ? "Bluedart" : null,
        placed,
      ]
    )
  )[0];

  for (const l of lines) {
    await q(
      `insert into order_items (order_id, product_id, name, size, color, image, quantity, unit_price, total, side)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'front')`,
      [order.id, l.v.product_id, l.v.name, l.v.size, l.v.color, l.v.image, l.qty, l.unit, l.total]
    );
  }

  if (methods[i] !== "cod") {
    await q(
      `insert into payments (order_id, provider, razorpay_order_id, razorpay_payment_id, amount, status)
       values ($1,'razorpay',$2,$3,$4,$5)`,
      [
        order.id,
        `order_${randomBytes(8).toString("hex")}`,
        `pay_${randomBytes(8).toString("hex")}`,
        total,
        i < 5 ? "captured" : "authorized",
      ]
    );
  }

  await q(
    `insert into notifications (user_id, title, body, type, href) values ($1,$2,$3,'order',$4)`,
    [
      cust.id,
      `Order ${order.order_number ?? ""}`.trim() || "Order update",
      `Your order is now ${status}.`,
      "/account/orders",
    ]
  );
}

/* -------------------------- misc content -------------------------- */
for (const e of ["studio@vinzolacreation.com", "press@vinzolacreation.com", "drop@vinzolacreation.com"]) {
  await q(`insert into newsletter (email, source) values ($1,'footer') on conflict do nothing`, [e]);
}
await q(
  `insert into notifications (user_id, title, body, type, href) values ($1,'Welcome to VINZOLA CREATION','Your account is live. Wear your identity.','info','/shop')`,
  [customers[0].id]
);
await q(
  `update products set rating = 4 + (sold_count % 2) where rating = 0`
);

const counts = await q(
  `select (select count(*) from products) p, (select count(*) from product_variants) v,
          (select count(*) from orders) o, (select count(*) from reviews) r`
);
console.log("Seeded:", counts[0]);
c.release();
await pool.end();
