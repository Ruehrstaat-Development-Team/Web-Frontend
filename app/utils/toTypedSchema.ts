import type { TypedSchema, TypedSchemaError } from "vee-validate";
import type { z } from "zod";

/** vee-validate adapter for zod 4 schemas (`@vee-validate/zod` only supports zod 3). */
export function toTypedSchema<T extends z.ZodType>(schema: T): TypedSchema<z.input<T>, z.output<T>> {
  return {
    __type: "VVTypedSchema",
    async parse(values) {
      const result = await schema.safeParseAsync(values);
      if (result.success) return { value: result.data, errors: [] };
      const errors: Record<string, TypedSchemaError> = {};
      for (const issue of result.error.issues) {
        // vee-validate paths use brackets for array indices: `items[0].name`.
        const path = issue.path.map((key, i) => (i === 0 ? String(key) : typeof key === "number" ? `[${key}]` : `.${String(key)}`)).join("");
        (errors[path] ??= { path, errors: [] }).errors.push(issue.message);
      }
      return { errors: Object.values(errors) };
    },
    // vee-validate runs initial and reset values through `cast`; values that don't parse yet stay as given.
    cast(values) {
      const result = schema.safeParse(values);
      return (result.success ? result.data : values) as z.input<T>;
    },
  };
}
