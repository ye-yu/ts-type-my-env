import { readFile } from "node:fs/promises";
import { API } from "typescript/sync";
import { type Node, type PropertySignatureDeclaration } from "typescript/ast";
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

function parsePropertySignature(
  member: PropertySignatureDeclaration,
  sourceText: string
): ParsedDeclaration | undefined {
  if (!isIdentifier(member.name)) {
    return undefined;
  }

  // Slice raw source text using node bounds instead of member.getFullText()
  const fullMemberText = sourceText.slice(member.pos, member.end);
  const jsDocContent = fullMemberText.match(/^\s*\/\*\*([\s\S]*?)\*\//)?.[1];
  const jsDocJoined = jsDocContent?.replace(/^\s*\* ?/gm, "").trim();

  return {
    jsDocJoined,
    inlineComments: fullMemberText.match(/\/\/[^\n]*/gm),
    env: member.name.text,
  };
}

function parseProcessEnv(node: Node, sourceText: string): ParsedDeclaration[] {
  if (
    !isModuleDeclaration(node) ||
    !isIdentifier(node.name) ||
    node.name.text !== "NodeJS" ||
    !node.body ||
    !isModuleBlock(node.body)
  ) {
    return [];
  }

  const declarations: ParsedDeclaration[] = [];

  for (const statement of node.body.statements) {
    if (
      !isInterfaceDeclaration(statement) ||
      statement.name.text !== "ProcessEnv"
    ) {
      continue;
    }

    for (const member of statement.members) {
      if (!isPropertySignatureDeclaration(member)) {
        continue;
      }

      const declaration = parsePropertySignature(member, sourceText);
      if (declaration) {
        declarations.push(declaration);
      }
    }
  }

  return declarations;
}

export default async function parseDeclarationFile(
  filename: string
): Promise<ParsedDeclaration[]> {
  const deferred: Function[] = []
  const sourceText = await readFile(filename, { encoding: "utf8" });

  // Dispose in reverse creation order so the source file releases before its API.
  try {
    const api = new API();
    deferred.push(api[Symbol.dispose].bind(api))
    const parsedFile = api.createSourceFile(filename, sourceText);
    deferred.push(parsedFile[Symbol.dispose].bind(parsedFile))

    return parsedFile.sourceFile.statements.flatMap((statement) =>
      parseProcessEnv(statement, sourceText)
    );

  } finally {
    for (const fn of deferred) {
      try {
        fn()
      } catch (error) {
        console.warn("Error at running deferred fn", error)
      }
    }
  }
}
