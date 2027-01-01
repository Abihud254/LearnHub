import { seedDatabase } from "../src/lib/db.ts";

await seedDatabase();
console.log("LearnHub database seeded.");
