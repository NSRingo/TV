import { defineConfig } from "@nsnanocat/arguments-builder";
import dev from "./arguments-builder.dev.config.ts";
import { argsFull } from "./arguments-builder.full.config.ts";

export const panels = [
	{ id: "iRingo.TV", scope: "@iRingo.TV.Settings", args: argsFull },
];

export const devPanels = [
	{ id: "iRingo.TV", scope: "@iRingo.TV.Settings", args: dev.args },
];

export default defineConfig({ args: panels[0].args });
