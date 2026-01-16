import { createContext, h } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";

/**
 * @typedef {object} QueryState
 * @property {any} data
 * @property {number} dataUpdatedAt
 * @property {unknown | null} error
 * @property {boolean} isInvalidated
 * @property {"error" | "loading" | "success"} status
 */

/**
 * @typedef {{ state: QueryState, queryHash: string }[]} Queries
 */

/** @param {string[]} key */
const QueryHash = (key) => key.map(encodeURIComponent).join("/");

export class QueryClient {
  state =
    /** @type {{ queries: Queries, setQueries: (map: (queries: Queries) => Queries) => void }} */ ({
      queries: [],
      setQueries: (map) => {
        this.state.queries = map(this.state.queries);
      }
    });

  /** @param {{ defaultOptions: { queries: { staleTime: number }}}} props */
  constructor({ defaultOptions }) {
    this.defaultOptions = defaultOptions;
  }

  /** @param {{ queryKey?: string[] }} props */
  invalidateQueries({ queryKey } = {}) {
    if (queryKey) {
      const queryHash = QueryHash(queryKey);
      this.state.setQueries((queries) =>
        queries.map((query) =>
          query.queryHash == queryHash ||
          query.queryHash.startsWith(queryHash + "/")
            ? { ...query, state: { ...query.state, isInvalidated: true } }
            : query
        )
      );
    } else {
      this.state.setQueries((queries) =>
        queries.map((query) => ({
          ...query,
          state: { ...query.state, isInvalidated: true }
        }))
      );
    }
  }

  /** @param {{ queryKey: string[], queryFn: () => Promise<any> }} props */
  async prefetchQuery({ queryFn, queryKey }) {
    const queryHash = QueryHash(queryKey);
    /** @param {(queries: Queries) => QueryState} map */
    const setQueryState = (map) =>
      this.state.setQueries((queries) => {
        const state = map(queries);
        const existing = queries.find(
          (query) => query.queryHash == queryHash
        )?.state;
        return existing
          ? queries.map((query) =>
              query.state == existing ? { queryHash, state } : query
            )
          : [...queries, { queryHash, state }];
      });

    const state = this.state.queries.find(
      (query) => query.queryHash == queryHash
    )?.state;
    if (
      !state ||
      (state.status != "loading" &&
        (state.isInvalidated ||
          state.dataUpdatedAt <
            Date.now() - this.defaultOptions.queries.staleTime))
    ) {
      setQueryState(() => ({
        data: state?.data ?? null,
        dataUpdatedAt: state?.dataUpdatedAt ?? 0,
        error: state?.error ?? null,
        isInvalidated: false,
        status: "loading"
      }));
      try {
        const data = await queryFn();
        setQueryState(() => ({
          data,
          dataUpdatedAt: Date.now(),
          error: null,
          isInvalidated: false,
          status: "success"
        }));
      } catch (error) {
        setQueryState((queries) => ({
          data:
            queries.find((query) => query.queryHash == queryHash)?.state.data ??
            null,
          dataUpdatedAt: Date.now(),
          error,
          isInvalidated: false,
          status: "error"
        }));
      }
    }
  }
}

/**
 * @param {QueryClient} queryClient
 * @param {{ shouldRedactErrors: (error: unknown) => boolean}} options
 */
export function dehydrate(queryClient, options) {
  return {
    queries: queryClient.state.queries
      .filter(
        ({ state }) => !state.error || !options.shouldRedactErrors(state.error)
      )
      .map((query) => {
        const error = /** @type {Error | undefined} */ (query.state.error);
        return error && Number(error.name)
          ? {
              ...query,
              state: {
                ...query.state,
                error: { message: error.message, name: error.name }
              }
            }
          : error
            ? {
                ...query,
                state: { ...query.state, error: { message: error.message } }
              }
            : query;
      })
  };
}

const QueryClientContext = createContext(
  /** @type {QueryClient} */ (/** @type {any} */ (undefined))
);

/** @param {{ children?: import("preact").ComponentChildren, state: { queries: Queries } | undefined }} props */
export function Hydrate(props) {
  const originalQueryClient = useContext(QueryClientContext);
  const [queries, setQueries] = useState(() =>
    (props.state?.queries || []).map(({ queryHash, state }) => {
      const error =
        /** @type {{ message: string, name?: string } | undefined} */ (
          state.error
        );
      return {
        queryHash,
        state: {
          ...state,
          error:
            error && error.name
              ? (() => {
                  const e = new Error(error.message);
                  e.name = error.name;
                  return /** @type {unknown} */ (e);
                })()
              : error
                ? /** @type {unknown} */ (new Error(error.message))
                : error
        }
      };
    })
  );
  const [queryClient, setQueryClient] = useState(() => {
    originalQueryClient.state = { queries, setQueries };
    return originalQueryClient;
  });

  useEffect(() => {
    if (queryClient.state.queries != queries) {
      const nextQueryClient = new QueryClient({
        defaultOptions: queryClient.defaultOptions
      });
      nextQueryClient.state = { queries, setQueries };
      setQueryClient(nextQueryClient);
    }
  }, [queries]);

  return h(QueryClientContext.Provider, { value: queryClient }, props.children);
}

/** @param {{ client: QueryClient, children?: import("preact").ComponentChildren }} props */
export function QueryClientProvider(props) {
  const [queries, setQueries] = useState(/** @type {Queries} */ ([]));
  const [queryClient, setQueryClient] = useState(() => {
    props.client.state = { queries, setQueries };
    return props.client;
  });

  useEffect(() => {
    const nextQueryClient = new QueryClient({
      defaultOptions: queryClient.defaultOptions
    });
    nextQueryClient.state = { queries, setQueries };
    setQueryClient(nextQueryClient);
  }, [queries]);

  return h(QueryClientContext.Provider, { value: queryClient }, props.children);
}

/** @param {{ queryKey: string[], queryFn: () => Promise<any> }} props */
export function useQuery({ queryFn, queryKey }) {
  const queryClient = useQueryClient();
  const queryHash = QueryHash(queryKey);
  const query = queryClient.state.queries.find(
    (query) => query.queryHash == queryHash
  );
  const state = query?.state;

  useEffect(() => {
    queryClient.prefetchQuery({ queryFn, queryKey });
  }, [queryHash, state?.status, state?.isInvalidated, state?.dataUpdatedAt]);

  const { data, error, status } = query?.state || { status: "loading" };
  return { data, error, status };
}

export function useQueryClient() {
  return useContext(QueryClientContext);
}
