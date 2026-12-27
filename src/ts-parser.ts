import { readFile } from "node:fs/promises";
import { API } from "typescript/sync";
import { type Node } from "typescript/ast";
import {
  isIdentifier,
  isInterfaceDeclaration,
  isModuleBlock,
  isModuleDeclaration,
  isPropertySignatureDeclaration,
} from "typescript/ast/is";

interface ParsedDeclaration {
  jsDocJoined: string | undefined;
  inlineComments: RegExpMatchArray | null;
  env: string;
}

export default async function parseDeclarationFile(
  filename: string
): Promise<ParsedDeclaration[]> {
  const deferred: Function[] = []
  const tsCode = await readFile(filename, { encoding: "utf8" });
  const parsedEnv: ParsedDeclaration[] = [];

  try {
    const api = new API();
    deferred.push(api[Symbol.dispose].bind(api))
    const parsedFile = api.createSourceFile(filename, tsCode);
    deferred.push(parsedFile[Symbol.dispose].bind(parsedFile))

    const { sourceFile } = parsedFile;

    function parseProcessEnv(node: Node): void {
      if (
        !isModuleDeclaration(node) ||
        !isIdentifier(node.name) ||
        node.name.text !== "NodeJS" ||
        !node.body ||
        !isModuleBlock(node.body)
      ) {
        return;
      }

      for (const statement of node.body.statements) {
        if (
          !isInterfaceDeclaration(statement) ||
          statement.name.text !== "ProcessEnv"
        ) {
          continue;
        }

        for (const member of statement.members) {
          if (
            !isPropertySignatureDeclaration(member) ||
            !member.name ||
            !isIdentifier(member.name)
          ) {
            continue;
          }

          // Slice raw source text using node bounds instead of member.getFullText()
          const fullMemberText = tsCode.slice(member.pos, member.end);

          const jsDocContent = fullMemberText.match(
            /^\s*\/\*\*([\s\S]*?)\*\//
          )?.[1];
          const jsDocJoined = jsDocContent
            ?.replace(/^\s*\* ?/gm, "")
            .trim();
          const inlineComments = fullMemberText.match(/\/\/[^\n]*/gm);

          parsedEnv.push({
            jsDocJoined,
            inlineComments,
            env: member.name.text,
          });
        }
      }
    }

    // Walk top-level statements (or call sourceFile.forEachChild(parseProcessEnv))
    for (const statement of sourceFile.statements) {
      parseProcessEnv(statement);
    }

  } finally {
    for (const fn of deferred) {
      try {
        fn()
      } catch (error) {
        console.error("Deferred fn error:", error)
      }
    }
  }

  return parsedEnv;
}
