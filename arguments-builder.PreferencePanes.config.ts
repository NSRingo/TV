import { defineConfig } from "@nsnanocat/arguments-builder";
import dev from "./arguments-builder.dev.config.ts";
import { argsFull } from "./arguments-builder.full.config.ts";

export const panels = [
	{ id: "iRingo.TVKit", scope: "@iRingo.TVKit.Settings", args: argsFull },
];

export const devPanels = [
	{ id: "iRingo.TVKit", scope: "@iRingo.TVKit.Settings", args: dev.args },
];

export default defineConfig({ args: panels[0].args });
