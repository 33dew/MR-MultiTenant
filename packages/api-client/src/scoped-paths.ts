type HttpMethod = "get" | "put" | "post" | "delete" | "options" | "head" | "patch" | "trace";

type RemainingHeaders<Header, Name extends string> = Omit<NonNullable<Header>, Name>;

type WithoutHeaders<Params, Name extends string> = Params extends { header?: infer Header }
  ? [NonNullable<Header>] extends [never]
    ? Params
    : Record<string, never> extends RemainingHeaders<Header, Name>
      ? Omit<Params, "header"> & { header?: RemainingHeaders<Header, Name> }
      : Omit<Params, "header"> & { header: RemainingHeaders<Header, Name> }
  : Params;

type ScopedOperation<Operation, Name extends string> = Operation extends {
  parameters: infer Params;
}
  ? Omit<Operation, "parameters"> & { parameters: WithoutHeaders<Params, Name> }
  : Operation;

export type ScopedPaths<Paths, Name extends string> = [Name] extends [never]
  ? Paths
  : {
      [Path in keyof Paths]: {
        [Key in keyof Paths[Path]]: Key extends HttpMethod
          ? ScopedOperation<Paths[Path][Key], Name>
          : Paths[Path][Key];
      };
    };
