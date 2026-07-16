/**
 * Request validation middleware. Parses (and coerces/defaults) the chosen
 * request part with a shared Zod schema, replacing it with the typed result.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny, z } from "zod";

type Part = "body" | "query" | "params";

export function validate<S extends ZodTypeAny>(schema: S, part: Part = "body"): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (part === "query") {
      // Express 5 exposes `query` via a getter; stash parsed values instead.
      (req as Request & { validatedQuery: z.infer<S> }).validatedQuery = result.data;
    } else {
      req[part] = result.data;
    }
    next();
  };
}

/** Retrieve the query object previously parsed by `validate(schema, "query")`. */
export function validatedQuery<T>(req: Request): T {
  return (req as Request & { validatedQuery: T }).validatedQuery;
}
