import { z } from "zod";
import { brand } from "./audienceSchemas.js";

export const optOutQuerySchema = z.object({ brand });
