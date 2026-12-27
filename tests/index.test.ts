import { parseEnv, type ParseResult } from "../src/dotenv-parser.ts";
import { compileToTypeScript } from "../src/dts.util.ts";
import { describe, it } from "node:test";
import assert from "node:assert"

// fixtures
const plainEnv = `
KEY=value
KEY2=value
`;

const documentedEnv = `
# this is a string
STR_KEY=str

# this is a number
NUM_KEY=2

# this is a boolean

BOOL_KEY=off

#this has no space after #
HELLO=world
`;

const documentedWithInline = `
# this has document
KEY=value #inline
`;

describe("Dotenv Parser", () => {
  it("should be able to parse plain env", () => {
    const result = parseEnv(plainEnv);
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0].key, "KEY");
    assert.strictEqual(result[1].key, "KEY2");
    assert.strictEqual(result[0].value, "value");
    assert.strictEqual(result[1].value, "value");
    assert.strictEqual(result[0].type, "string");
    assert.strictEqual(result[1].type, "string");

    assert.ok(result[0].document === undefined)
    assert.ok(result[0].inline === undefined)
    assert.ok(result[1].document === undefined)
    assert.ok(result[1].inline === undefined)
  });

  it("should be able to parse documented env", () => {
    const result = parseEnv(documentedEnv);
    assert.ok(result)

    let singleResult: ParseResult | undefined;
    assert.ok(
      (singleResult = result.find((e) => e.key === "STR_KEY"))
    )
    assert.ok(singleResult?.document);
    assert.ok(
      singleResult?.document?.some((e) => e.includes("this is a string"))
    );
    assert.strictEqual(singleResult?.type, "string");

    assert.ok(
      (singleResult = result.find((e) => e.key === "NUM_KEY"))
    )
    assert.ok(singleResult?.document);
    assert.ok(
      singleResult?.document?.some((e) => e.includes("this is a number"))
    );
    assert.strictEqual(singleResult?.type, "integer");

    assert.ok(
      (singleResult = result.find((e) => e.key === "BOOL_KEY"))
    )
    assert.ok(singleResult?.document);
    assert.ok(
      singleResult?.document?.some((e) => e.includes("this is a boolean"))
    );
    assert.strictEqual(singleResult?.type, "boolean");
  });

  it("should be able to parse inline documented env", () => {
    const result = parseEnv(documentedWithInline);
    assert.ok(result);

    let singleResult: ParseResult | undefined;
    assert.ok((singleResult = result.find((e) => e.key === "KEY")));
    assert.ok(singleResult?.document);
    assert.ok(
      singleResult?.document?.some((e) => e.includes("this has document"))
    );
    assert.strictEqual(singleResult?.type, "string");
    assert.ok(singleResult?.inline);
    assert.strictEqual(singleResult?.inline?.includes("inline"), true);
  });
});

describe("DTS Generator", () => {
  it("should compile undocumented env", () => {
    const dts = compileToTypeScript(parseEnv(plainEnv));
    assert.ok(!dts[0].match(/\/\*/g));
    assert.ok(!dts[1].match(/\/\*/g));
  });

  it("should quote environment keys that are not valid TypeScript identifiers", () => {
    const dts = compileToTypeScript(parseEnv("keys.key=value\nREGULAR_KEY=value"));

    assert.deepStrictEqual(dts, [
      '    "keys.key"?: string;',
      "    REGULAR_KEY?: string;",
    ]);
  });

  it("should compile documented env", () => {
    const dts = compileToTypeScript(parseEnv(documentedEnv));
    assert.ok(dts[0].match(/\/\*/g));
    assert.ok(dts[1].match(/\/\*/g));
    assert.ok(dts[2].match(/\/\*/g));
  });

  it("should compile inline documented env", () => {
    const dts = compileToTypeScript(parseEnv(documentedWithInline));
    assert.ok(dts[0].match(/\/\//g));
  });
});
