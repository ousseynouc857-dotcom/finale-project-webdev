// Runs when the server starts: puts the two rooms in an empty database.
import { db } from "./index.js";
import { rooms } from "./schema.js";

export async function seed() {
  const existingRooms = await db.select().from(rooms);
  if (existingRooms.length > 0) return;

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
