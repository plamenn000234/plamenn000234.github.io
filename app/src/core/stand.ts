// How far the drawing ends above the lower edge of its 192 px picture, for the ones that leave a wide empty strip there.
// A tool or a lesson's icon stands on the steel rail of its page, so that strip has to go under the rail (0 to 1 of the picture's height).
const TOOL: Record<string, number> = { cost: 20, doneness: 19, gel: 26, oven: 18, pastry: 34, salt: 23, thaw: 29, trim: 18, buffet: 25, glossary: 16, cure: 16 };
const part = (m: Record<string, number>, id: string) => (m[id] ?? 10) / 192;
export const toolGap = (id: string) => part(TOOL, id);
