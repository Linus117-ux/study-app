import { aiRoute, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { MATH_STYLE, structured } from "@/lib/ai/claude";
import { SolveSchema } from "@/lib/ai/schemas";

export const maxDuration = 300;

/** Photo of a question → worked solution. Body: multipart form with "image" (and optional "unit"). */
export const POST = aiRoute(async ({ supabase, req }) => {
  const form = await req.formData();
  const image = form.get("image");
  const unit = String(form.get("unit") ?? "");
  if (!(image instanceof File)) throw new UserError("Attach a photo of the question.");
  const mime = image.type;
  if (!/^image\/(jpeg|png|gif|webp)$/.test(mime)) throw new UserError("Use a JPEG, PNG, GIF or WebP photo.");
  if (image.size > 5 * 1024 * 1024) throw new UserError("Photo is too large (max 5 MB). Take it again at a lower resolution.");
  const bytes = Buffer.from(await image.arrayBuffer());
  const { data, cached: wasCached } = await cached(supabase, "solve", cacheKey(bytes.toString("base64").slice(0, 2000), bytes.length, unit), () =>
    structured({
      schema: SolveSchema,
      system: `You solve university exam questions${unit ? ` for the unit "${unit}"` : ""} for a Financial Engineering student. Transcribe the question exactly, then give a clear worked solution with one step per line, stating formulas before substituting numbers, and a final answer. If part of the photo is unreadable, say what you assumed. ${MATH_STYLE}`,
      content: [
        { type: "image", source: { type: "base64", media_type: mime as "image/jpeg", data: bytes.toString("base64") } },
        { type: "text", text: "Solve this question." },
      ],
      effort: "high",
      mock: () => ({ question: "Find $\\int_0^1 2x\\,dx$.", solution: "$$\\int_0^1 2x\\,dx = [x^2]_0^1$$\n$= 1$", final_answer: "$1$", topic: "Definite integrals" }),
    }),
  );
  return { ...data, cached: wasCached };
});
