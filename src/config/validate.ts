import { z } from "zod";
import { RESOLUTIONS, QUALITIES, VISUAL_TAGS, SORT_FIELDS, type Config } from "./config";

const schema = z.object({
  clientId: z.string().min(1, "CLIENT_ID is required"),
  clientSecret: z.string().min(1, "CLIENT_SECRET is required"),
  refreshToken: z.string().min(1, "REFRESH_TOKEN is required"),
  tenant: z.string().min(1),
  resolutions: z.array(z.enum(RESOLUTIONS)).nonempty("at least one resolution required"),
  qualities: z.array(z.enum(QUALITIES)).nonempty(),
  visualTags: z.array(z.enum(VISUAL_TAGS)).nonempty(),
  sortBy: z.array(z.enum(SORT_FIELDS)).nonempty(),
  maxFilesToFetch: z.number().int().min(1).max(10000),
});

export function validateConfig(config: Config): void {
  const result = schema.safeParse(config);
  if (!result.success) {
    const msg = result.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid configuration: ${msg}`);
  }
}
