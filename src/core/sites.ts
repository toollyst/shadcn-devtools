import { parse } from "@babel/parser"

/** One string of classes in a component's source. `start`/`end` include the quotes. */
export type Site = {
  /** Where it stands: the top-level declaration, and for cva the way down to the variant. */
  scope: string
  value: string
  start: number
  end: number
  kind: "string" | "template" | "attribute"
}

type Node = { type: string; start: number; end: number; [key: string]: unknown }

const CLASS_ATTRIBUTE = /class(name)?s?$/i
const CLASS_CALLS = new Set(["cn", "cva", "clsx", "twMerge", "cx"])

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && typeof (value as Node).type === "string"
}

/** Every string that holds classes: in className, in cn() and in cva(). */
export function collectSites(code: string): Site[] {
  const ast = parse(code, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
    errorRecovery: true,
  })
  const sites: Site[] = []

  const visit = (node: Node, scope: string, holds: boolean) => {
    switch (node.type) {
      case "StringLiteral":
        if (holds) {
          sites.push({
            scope,
            value: node.value as string,
            start: node.start,
            end: node.end,
            kind: "string",
          })
        }
        return
      case "TemplateLiteral": {
        const quasis = node.quasis as Array<{ value: { cooked: string } }>
        if (holds && quasis.length === 1) {
          sites.push({
            scope,
            value: quasis[0]!.value.cooked,
            start: node.start,
            end: node.end,
            kind: "template",
          })
          return
        }
        break
      }
      case "JSXAttribute": {
        const name = (node.name as Node).name
        const value = node.value
        if (!isNode(value)) return
        const isClass = typeof name === "string" && CLASS_ATTRIBUTE.test(name)
        const from = sites.length
        visit(value, scope, isClass)
        if (value.type === "StringLiteral" && sites.length > from) {
          sites[from]!.kind = "attribute"
        }
        return
      }
      case "CallExpression": {
        const callee = node.callee as Node
        const name = callee.type === "Identifier" ? (callee.name as string) : ""
        const isClass = CLASS_CALLS.has(name)
        visit(callee, scope, false)
        for (const argument of node.arguments as Node[]) {
          visit(argument, scope, isClass || (holds && argument.type !== "StringLiteral"))
        }
        return
      }
      case "ObjectProperty": {
        const key = node.key as Node
        const name = String(key.name ?? key.value ?? "")
        const value = node.value as Node
        visit(value, holds ? `${scope}.${name}` : scope, holds || CLASS_ATTRIBUTE.test(name))
        return
      }
      case "BinaryExpression":
        // `variant === "line" && "..."`: the compared word is not a class.
        return
      case "ConditionalExpression":
        visit(node.consequent as Node, scope, holds)
        visit(node.alternate as Node, scope, holds)
        return
      case "JSXElement":
      case "JSXFragment":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        holds = node.type === "ArrowFunctionExpression" ? holds : false
        break
    }
    for (const key in node) {
      if (key === "loc" || key === "extra" || key.endsWith("Comments")) continue
      const child = node[key]
      if (Array.isArray(child)) {
        for (const item of child) if (isNode(item)) visit(item, scope, holds)
      } else if (isNode(child)) {
        visit(child, scope, holds)
      }
    }
  }

  for (const statement of ast.program.body as unknown as Node[]) {
    let declaration = statement
    if (isNode(statement.declaration)) declaration = statement.declaration
    if (declaration.type === "VariableDeclaration") {
      for (const item of declaration.declarations as Node[]) {
        visit(item, String((item.id as Node).name ?? ""), false)
      }
    } else {
      const id = declaration.id
      visit(declaration, isNode(id) ? String(id.name ?? "") : "", false)
    }
  }
  return sites
}
