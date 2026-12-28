import ts from 'typescript'
import type { createApiChecker } from './api-checker'
import type { OrderQuery } from './orders'

// The sandbox accepts a literal query chain. Only its arguments cross into SQLite.
const declarations = `
type Row = { number: number; item: string; baked: boolean }
interface Query {
  where(filter: Partial<Row>): Query
  orderBy(column: keyof Row, direction?: 'asc'|'desc'): Query
  limit(count: number): Promise<Row[]>
}
declare const db: { select(table: 'orders'): Query }`
export function checkQuery(
  source: string,
  check: ReturnType<typeof createApiChecker>
) {
  const diagnostics = check({
    '/contract.ts': declarations,
    '/profile.ts': '',
    '/server.ts': source,
  })
  if (diagnostics.length) return { diagnostics }
  const file = ts.createSourceFile(
    'query.ts',
    source,
    ts.ScriptTarget.Latest,
    true
  )
  const fail = (
    node: ts.Node,
    message = "Use db.select('orders') with optional where, orderBy and limit calls. Use literal values."
  ) => ({
    diagnostics: [
      { start: node.getStart(file), length: node.getWidth(file), message },
    ],
  })
  const statement = file.statements[0]
  if (
    !statement ||
    file.statements.length !== 1 ||
    !ts.isExpressionStatement(statement)
  )
    return fail(file)
  let expr = statement.expression
  const seen = new Set<string>()
  const query: OrderQuery = { where: {}, order: 'number', direction: 'asc' }
  while (
    ts.isCallExpression(expr) &&
    ts.isPropertyAccessExpression(expr.expression)
  ) {
    const method = expr.expression.name.text
    if (seen.has(method))
      return fail(
        expr.expression.name,
        'Use each query method once in this example.'
      )
    seen.add(method)
    const [arg, direction] = expr.arguments
    if (!arg || expr.typeArguments) return fail(expr)
    if (method === 'limit' && ts.isNumericLiteral(arg)) {
      query.limit = Number(arg.text)
      if (!Number.isSafeInteger(query.limit) || query.limit < 1)
        return fail(arg, 'Use a positive integer for limit.')
    } else if (method === 'orderBy' && ts.isStringLiteral(arg)) {
      if (
        direction &&
        (!ts.isStringLiteral(direction) ||
          !['asc', 'desc'].includes(direction.text))
      )
        return fail(direction)
      query.order = arg.text as OrderQuery['order']
      query.direction =
        direction && ts.isStringLiteral(direction) && direction.text === 'desc'
          ? 'desc'
          : 'asc'
    } else if (method === 'where' && ts.isObjectLiteralExpression(arg)) {
      for (const prop of arg.properties) {
        if (
          !ts.isPropertyAssignment(prop) ||
          !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name))
        )
          return fail(prop)
        const key = prop.name.text
        const value = prop.initializer
        if (key === 'number' && ts.isNumericLiteral(value))
          query.where.number = Number(value.text)
        else if (key === 'item' && ts.isStringLiteral(value))
          query.where.item = value.text
        else if (
          key === 'baked' &&
          (value.kind === ts.SyntaxKind.TrueKeyword ||
            value.kind === ts.SyntaxKind.FalseKeyword)
        )
          query.where.baked = value.kind === ts.SyntaxKind.TrueKeyword
        else return fail(value, 'Use a literal string, number or boolean here.')
      }
    } else if (
      method === 'select' &&
      ts.isStringLiteral(arg) &&
      arg.text === 'orders' &&
      expr.expression.expression.getText(file) === 'db'
    )
      return { diagnostics, query }
    else return fail(expr)
    expr = expr.expression.expression
  }
  return fail(expr)
}
