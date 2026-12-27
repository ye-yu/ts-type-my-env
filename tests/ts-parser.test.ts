import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import parseDeclarationFile from "../src/ts-parser.ts";

test("parses ProcessEnv declarations with comments using the native TypeScript API", async () => {
  const directory = await mkdtemp(join(tmpdir(), "type-my-env-"));
  const filename = join(directory, "type-my-env.d.ts");

  try {
    await writeFile(
      filename,
      `declare namespace NodeJS {
  interface ProcessEnv {
    /** A documented environment variable */
    // An inline comment
    FOO?: string;
  }
}
`
    );

    assert.deepEqual(await parseDeclarationFile(filename), [
      {
        jsDocJoined: "A documented environment variable",
        inlineComments: ["// An inline comment"],
        env: "FOO",
      },
    ]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
