// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import ts from "typescript";

export function parseModule(source, filename = "index.ts") {
    return ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

export function pieceDefinition(module) {
    let definition;
    const visit = (node) => {
        if (
            ts.isCallExpression(node) &&
            node.expression.getText(module) === "createPiece" &&
            node.arguments[0] &&
            ts.isObjectLiteralExpression(node.arguments[0])
        ) {
            if (definition) throw new Error("Multiple piece definitions");
            definition = node.arguments[0];
        }
        ts.forEachChild(node, visit);
    };
    visit(module);
    return definition;
}

export function property(object, name) {
    const member = object?.properties.find(
        (node) =>
            (ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node)) &&
            node.name.getText().replace(/['"]/g, "") === name
    );
    return member && (ts.isShorthandPropertyAssignment(member) ? member.name : member.initializer);
}

export function unwrap(node) {
    while (node && (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node)))
        node = node.expression;
    return node;
}

export function literal(node) {
    node = unwrap(node);
    return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;
}

export function variable(module, name) {
    for (const statement of module.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        const declaration = statement.declarationList.declarations.find((item) => item.name.getText(module) === name);
        if (declaration) return declaration.initializer;
    }
}

export function importedSymbol(module, name) {
    for (const statement of module.statements) {
        if (!ts.isImportDeclaration(statement)) continue;
        const bindings = statement.importClause?.namedBindings;
        if (!bindings || !ts.isNamedImports(bindings)) continue;
        const binding = bindings.elements.find((item) => item.name.text === name);
        if (binding) return { path: statement.moduleSpecifier.text, name: (binding.propertyName ?? binding.name).text };
    }
}

export const AuthMethods = {
    OAuth2: "oauth2",
    OAuth1: "oauth1",
    SecretText: "secret",
    CustomAuth: "custom",
    BasicAuth: "basic",
    None: "none",
    OIDC: "oidc",
};

// Inspect only the auth expression: validators may contain unrelated credential properties.
export async function resolveAuth(node, module, filename, loadModule, seen = new Set()) {
    node = unwrap(node);
    if (!node) return ["unknown"];
    if (ts.isArrayLiteralExpression(node)) {
        return [
            ...new Set(
                (
                    await Promise.all(
                        node.elements.map((item) => resolveAuth(item, module, filename, loadModule, new Set(seen)))
                    )
                ).flat()
            ),
        ];
    }
    if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.expression.getText(module) === "PieceAuth"
    ) {
        return [AuthMethods[node.expression.name.text] ?? "unknown"];
    }
    if (ts.isSpreadElement(node)) return resolveAuth(node.expression, module, filename, loadModule, seen);
    if (ts.isPropertyAccessExpression(node)) {
        const target = await resolveValue(node.expression, module, filename, loadModule, new Set());
        return target && ts.isObjectLiteralExpression(unwrap(target.node))
            ? resolveAuth(
                  property(unwrap(target.node), node.name.text),
                  target.module,
                  target.filename,
                  loadModule,
                  seen
              )
            : ["unknown"];
    }
    if (!ts.isIdentifier(node)) return ["unknown"];
    const key = `${filename}:${node.text}`;
    if (seen.has(key) || seen.size > 8) return ["unknown"];
    seen.add(key);
    const local = variable(module, node.text);
    if (local) return resolveAuth(local, module, filename, loadModule, seen);
    const imported = importedSymbol(module, node.text);
    if (!imported?.path.startsWith(".")) return ["unknown"];
    const target = await loadModule(filename, imported.path);
    if (!target) return ["unknown"];
    return resolveAuth(ts.factory.createIdentifier(imported.name), target.module, target.filename, loadModule, seen);
}

export function readPiece(module, id) {
    const definition = pieceDefinition(module);
    if (!definition) throw new Error(`Missing createPiece: ${id}`);
    const name = literal(property(definition, "displayName"));
    if (!name) throw new Error(`Nonliteral displayName: ${id}`);
    const categories = property(definition, "categories");
    return {
        id,
        name,
        description: literal(property(definition, "description")) ?? "",
        logoUrl: literal(property(definition, "logoUrl")) ?? "",
        categories:
            categories && ts.isArrayLiteralExpression(categories)
                ? categories.elements.filter(ts.isPropertyAccessExpression).map((item) => item.name.text)
                : [],
        authNode: property(definition, "auth"),
    };
}

async function resolveValue(node, module, filename, loadModule, seen) {
    node = unwrap(node);
    if (!node) return null;
    if (!ts.isIdentifier(node)) return { node, module, filename };
    const key = `${filename}:${node.text}`;
    if (seen.has(key) || seen.size > 8) return null;
    seen.add(key);
    const local = variable(module, node.text);
    if (local) return resolveValue(local, module, filename, loadModule, seen);
    const imported = importedSymbol(module, node.text);
    if (!imported?.path.startsWith(".")) return null;
    const target = await loadModule(filename, imported.path);
    return target
        ? resolveValue(ts.factory.createIdentifier(imported.name), target.module, target.filename, loadModule, seen)
        : null;
}
