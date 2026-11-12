import { z } from "zod";
import { brand } from "./audienceSchemas.js";

export const optOutQuerySchema = z.object({ brand });

// Without `brand`, the migration runs for every brand with a Blip key
export const optOutMigrationQuerySchema = z.object({ brand: brand.optional() });
