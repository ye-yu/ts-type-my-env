import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import parseDeclarationFile from "../src/ts-parser.ts";

async function withDeclarationFile<T>(
  declaration: string,
  run: (filename: string) => Promise<T>
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "type-my-env-"));
  const filename = join(directory, "type-my-env.d.ts");

  try {
    await writeFile(filename, declaration);
    return await run(filename);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("parses ProcessEnv declarations with comments", async () => {
  await withDeclarationFile(
    `declare namespace NodeJS {
  interface ProcessEnv {
    /** A documented environment variable */
    // An inline comment
    FOO?: string;
  }
}
`,
    async (filename) => {
      assert.deepEqual(await parseDeclarationFile(filename), [
        {
          jsDocJoined: "A documented environment variable",
          inlineComments: ["// An inline comment"],
          env: "FOO",
        },
      ]);
    }
  );
});

test("ignores declarations outside NodeJS.ProcessEnv", async () => {
  await withDeclarationFile(
    `declare namespace Other {
  interface ProcessEnv {
    OTHER?: string;
  }
}
declare namespace NodeJS {
  interface Other {
    ALSO_OTHER?: string;
  }
}
`,
    async (filename) => {
      assert.deepEqual(await parseDeclarationFile(filename), []);
    }
  );
});
