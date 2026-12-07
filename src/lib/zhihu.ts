/**
 * Client for the Zhihu open platform (https://developer.zhihu.com).
 * Checked against the live API on 2026-11-16; see docs/RESEARCH.md for what each call returns.
 * Server-side only: the Access Secret must never reach the browser.
 */
const BASE = "https://developer.zhihu.com";

export interface ZhihuItem {
  Title: string;
  ContentType: string;
  ContentID: string;
  /** An excerpt of about 1,000 characters, not the full post. */
  ContentText: string;
  Url: string;
  CommentCount: number;
  VoteUpCount: number;
  AuthorName: string;
  AuthorBadgeText: string;
  EditTime: number;
  CreateTime?: number;
  /** "1" low to "4" very high. */
  AuthorityLevel: string;
  RankingScore?: number;
}

export class ZhihuError extends Error {
  constructor(public code: number | string, message: string) { super(message); }
}

export function zhihuConfigured(): boolean {
  return !!process.env.ZHIHU_ACCESS_SECRET;
}

async function call<T>(path: string, init: { query?: Record<string, string | number>; body?: unknown } = {}): Promise<T> {
  const secret = process.env.ZHIHU_ACCESS_SECRET;
  if (!secret) throw new ZhihuError("no_secret", "ZHIHU_ACCESS_SECRET is not set");
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    method: init.body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
      "Content-Type": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let json: any;
  try { json = JSON.parse(text); } catch { throw new ZhihuError(res.status, `Non-JSON response (HTTP ${res.status})`); }
  return json as T;
}

type Envelope<T> = { Code: number; Message: string; Data: T };
function unwrap<T>(e: Envelope<T>): T {
  // 30001 rate limit, 30002 quota used up, 20001 auth.
  if (e.Code !== 0) throw new ZhihuError(e.Code, e.Message);
  return e.Data;
}

/** Zhihu content only. At most 10 results, no paging. `sortBy` e.g. "VoteUpCount:none:(10,)". */
export async function zhihuSearch(query: string, sortBy?: string): Promise<ZhihuItem[]> {
  const q: Record<string, string | number> = { Query: query, Count: 10 };
  if (sortBy) q.SortBy = sortBy;
  return unwrap(await call<Envelope<{ Items: ZhihuItem[] }>>("/api/v1/content/zhihu_search", { query: q })).Items;
}

/** The wider web plus Zhihu. At most 20 results; excerpts are longer than zhihuSearch's. */
export async function globalSearch(query: string, filter?: string): Promise<ZhihuItem[]> {
  const q: Record<string, string | number> = { Query: query, Count: 20 };
  if (filter) q.Filter = filter;
  return unwrap(await call<Envelope<{ Items: ZhihuItem[] }>>("/api/v1/content/global_search", { query: q })).Items;
}

/** Summaries (about 200 characters) of the answers under one question, 50 per page. */
export async function questionAnswers(questionUrl: string, offset = 0) {
  return unwrap(await call<Envelope<{ Items: { ContentToken: string; Url: string; Summary: string }[]; Paging: { IsEnd: boolean; NextOffset?: number } }>>(
    "/api/v1/content/question_answers", { query: { QuestionUrl: questionUrl, Offset: offset, Limit: 50 } }));
}

export type ZhidaModel = "zhida-fast-1p5" | "zhida-thinking-1p5" | "zhida-agent";

/**
 * Zhihu Direct Answer (直答). The fast model answered in about 13 seconds in testing.
 * The agent model timed out (HTTP 504) without streaming, so the fast model is the default.
 * The answer names its sources in prose and returns no links.
 */
export async function zhida(question: string, model: ZhidaModel = "zhida-fast-1p5"): Promise<string> {
  const res = await call<{ choices?: { message: { content: string } }[]; error?: { message: string; code: string } }>(
    "/v1/chat/completions", { body: { model, stream: false, messages: [{ role: "user", content: question }] } });
  if (res.error) throw new ZhihuError(res.error.code, res.error.message);
  return res.choices?.[0]?.message.content ?? "";
}

export async function quota() {
  return unwrap(await call<Envelope<{ APIID: string; APIName: string; TotalQuota: number; TotalUsed: number; RemainingQuota: number }[]>>("/api/v1/quota"));
}
