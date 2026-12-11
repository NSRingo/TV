import app from "../src/Hono.js";

export const onRequest = context => app.fetch(context.request, context.env, context);
