// The demo trusts json-server to return the shapes in types.ts. Validating them would add a schema library to an example,
// so this helper is the single place where the untyped response is asserted.
export function readJson<T>(res: Response): Promise<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return res.json() as Promise<T>
}
