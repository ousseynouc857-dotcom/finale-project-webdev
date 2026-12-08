// Runs when the server starts: puts the two rooms in an empty database
// and creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index.js";
import { rooms, users } from "./schema.js";

export async function seed() {
  const existingRooms = await db.select().from(rooms);
  if (existingRooms.length === 0) {
    await db.insert(rooms).values([
      {
        name: "Shared room",
        description: "One double bed or two single beds, with a key and desk. Bathroom may be shared or private.",
        price: 75000,
        image: "shared-room.jpg",
      },
      {
        name: "Private room",
        description: "A quiet room just for you. Ask us about room size and bathroom arrangements.",
        price: 100000,
        image: "private-room.jpg",
      },
    ]);
    console.log("Seeded 2 rooms.");
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const [admin] = await db.select().from(users).where(eq(users.email, ADMIN_EMAIL));
    if (!admin) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await db.insert(users).values({ name: "Admin", email: ADMIN_EMAIL, passwordHash, role: "admin" });
      console.log(`Created admin account ${ADMIN_EMAIL}.`);
    }
  }
}
