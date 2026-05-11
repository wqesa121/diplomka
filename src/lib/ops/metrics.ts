type CounterName =
  | "ops_live_requests_total"
  | "ops_health_requests_total"
  | "ops_health_failures_total"
  | "ops_ready_requests_total"
  | "ops_ready_failures_total";

type CounterStore = Record<CounterName, number>;

type EndpointName = "live" | "health" | "ready";

type HistogramPoint = {
  upperBound: number;
  count: number;
};

type HistogramState = {
  buckets: HistogramPoint[];
  count: number;
  sum: number;
};

type HistogramStore = Record<EndpointName, HistogramState>;

const LATENCY_BUCKETS_MS = [
  5,
  10,
  25,
  50,
  100,
  250,
  500,
  1000,
  2000,
  Number.POSITIVE_INFINITY,
];

declare global {
  var neuracmsMetrics: CounterStore | undefined;
  var neuracmsLatencyMetrics: HistogramStore | undefined;
}

function initialStore(): CounterStore {
  return {
    ops_live_requests_total: 0,
    ops_health_requests_total: 0,
    ops_health_failures_total: 0,
    ops_ready_requests_total: 0,
    ops_ready_failures_total: 0,
  };
}

function createEmptyHistogramState(): HistogramState {
  return {
    buckets: LATENCY_BUCKETS_MS.map((upperBound) => ({ upperBound, count: 0 })),
    count: 0,
    sum: 0,
  };
}

function initialHistogramStore(): HistogramStore {
  return {
    live: createEmptyHistogramState(),
    health: createEmptyHistogramState(),
    ready: createEmptyHistogramState(),
  };
}

const store = global.neuracmsMetrics ?? initialStore();
if (!global.neuracmsMetrics) {
  global.neuracmsMetrics = store;
}

const histogramStore = global.neuracmsLatencyMetrics ?? initialHistogramStore();
if (!global.neuracmsLatencyMetrics) {
  global.neuracmsLatencyMetrics = histogramStore;
}

export function incrementCounter(name: CounterName, by = 1): void {
  store[name] += by;
}

export function getCounterSnapshot(): CounterStore {
  return { ...store };
}

export function observeLatency(endpoint: EndpointName, durationMs: number): void {
  const state = histogramStore[endpoint];
  const safeDuration = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;

  state.count += 1;
  state.sum += safeDuration;

  for (const bucket of state.buckets) {
    if (safeDuration <= bucket.upperBound) {
      bucket.count += 1;
    }
  }
}

function renderLatencyHistogramLines(endpoint: EndpointName): string[] {
  const state = histogramStore[endpoint];
  const baseName = "ops_endpoint_latency_ms";

  const bucketLines = state.buckets.map((bucket) => {
    const le = Number.isFinite(bucket.upperBound)
      ? String(bucket.upperBound)
      : "+Inf";
    return `${baseName}_bucket{endpoint="${endpoint}",le="${le}"} ${bucket.count}`;
  });

  return [
    ...bucketLines,
    `${baseName}_sum{endpoint="${endpoint}"} ${state.sum.toFixed(3)}`,
    `${baseName}_count{endpoint="${endpoint}"} ${state.count}`,
  ];
}

export function renderPrometheusMetrics(): string {
  const snapshot = getCounterSnapshot();

  const lines = [
    "# HELP ops_live_requests_total Total liveness endpoint requests.",
    "# TYPE ops_live_requests_total counter",
    `ops_live_requests_total ${snapshot.ops_live_requests_total}`,
    "# HELP ops_health_requests_total Total health endpoint requests.",
    "# TYPE ops_health_requests_total counter",
    `ops_health_requests_total ${snapshot.ops_health_requests_total}`,
    "# HELP ops_health_failures_total Total failed health checks.",
    "# TYPE ops_health_failures_total counter",
    `ops_health_failures_total ${snapshot.ops_health_failures_total}`,
    "# HELP ops_ready_requests_total Total readiness endpoint requests.",
    "# TYPE ops_ready_requests_total counter",
    `ops_ready_requests_total ${snapshot.ops_ready_requests_total}`,
    "# HELP ops_ready_failures_total Total failed readiness checks.",
    "# TYPE ops_ready_failures_total counter",
    `ops_ready_failures_total ${snapshot.ops_ready_failures_total}`,
    "# HELP ops_endpoint_latency_ms Endpoint latency in milliseconds.",
    "# TYPE ops_endpoint_latency_ms histogram",
    ...renderLatencyHistogramLines("live"),
    ...renderLatencyHistogramLines("health"),
    ...renderLatencyHistogramLines("ready"),
  ];

  return lines.join("\n") + "\n";
}

export function resetMetrics(): void {
  const emptyCounters = initialStore();
  store.ops_live_requests_total = emptyCounters.ops_live_requests_total;
  store.ops_health_requests_total = emptyCounters.ops_health_requests_total;
  store.ops_health_failures_total = emptyCounters.ops_health_failures_total;
  store.ops_ready_requests_total = emptyCounters.ops_ready_requests_total;
  store.ops_ready_failures_total = emptyCounters.ops_ready_failures_total;

  const emptyHistograms = initialHistogramStore();
  for (const endpoint of ["live", "health", "ready"] as const) {
    const target = histogramStore[endpoint];
    const source = emptyHistograms[endpoint];
    target.count = source.count;
    target.sum = source.sum;

    target.buckets = source.buckets.map((bucket) => ({
      upperBound: bucket.upperBound,
      count: bucket.count,
    }));
  }
}
