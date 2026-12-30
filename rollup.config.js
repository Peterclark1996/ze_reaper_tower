import commonjs from "@rollup/plugin-commonjs"
import { nodeResolve } from "@rollup/plugin-node-resolve"
import typescript from "@rollup/plugin-typescript"

// Add an entry here for every point_script you have. The output .js file is
// what your point_script entity's "cs_script" field should reference.
const targets = [
    {
        input: "scripts/vscripts/main.ts",
        output: "scripts/vscripts/build/main.js"
    }
]

export default targets.map(({ input, output }) => ({
    input,
    output: {
        file: output,
        format: "esm"
    },
    external: ["cs_script/point_script"],
    plugins: [typescript({ tsconfig: "./tsconfig.json" }), nodeResolve({ dedupe: ["@s2ze/math"] }), commonjs()],
    onwarn: (warning, defaultHandler) => {
        if (warning.code === "CIRCULAR_DEPENDENCY") return
        if (warning.code === "UNRESOLVED_IMPORT") {
            // CS2 only allows importing "cs_script/point_script" - anything else left
            // as a bare import in the output crashes the script at load time.
            throw new Error(
                `${warning.message}. CS2 scripts can only import "cs_script/point_script", ` +
                    `so every other module must be installed and bundled. Try: bun add ${warning.exporter}`
            )
        }
        defaultHandler(warning)
    }
}))
