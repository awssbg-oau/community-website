import { getCollection } from 'astro:content';
import { marked } from 'marked';
import {
  getSpotlightFromDynamo,
  listSpotlightsFromDynamo,
  type SpotlightKind,
  type SpotlightRecord,
} from './aws/dynamo';
import { isDynamoConfigured } from './aws/config';

export interface UnifiedSpotlight {
  id: string;
  source: 'dynamo' | 'markdown';
  body: string;
  data: {
    title: string;
    kind: SpotlightKind;
    by: string;
    date: Date;
    summary?: string;
    stack: string[];
    link?: string;
    linkLabel?: string;
    photo?: string;
    sample: boolean;
  };
}

function fromDynamo(item: SpotlightRecord): UnifiedSpotlight {
  return {
    id: item.id,
    source: 'dynamo',
    body: item.body ?? '',
    data: {
      title: item.title,
      kind: item.kind,
      by: item.by,
      date: new Date(item.date),
      summary: item.summary,
      stack: Array.isArray(item.stack) ? item.stack : [],
      link: item.link,
      linkLabel: item.linkLabel,
      photo: item.photo,
      sample: Boolean(item.sample),
    },
  };
}

export async function getAllSpotlights(): Promise<UnifiedSpotlight[]> {
  const [dynamoItems, markdownEntries] = await Promise.all([
    isDynamoConfigured() ? listSpotlightsFromDynamo(false).catch(() => []) : Promise.resolve([]),
    getCollection('showcase').catch(() => []),
  ]);

  const byId = new Map<string, UnifiedSpotlight>();

  for (const entry of markdownEntries) {
    byId.set(entry.id, {
      id: entry.id,
      source: 'markdown',
      body: entry.body ?? '',
      data: {
        title: entry.data.title,
        kind: entry.data.kind,
        by: entry.data.by,
        date: entry.data.date,
        summary: entry.data.summary,
        stack: entry.data.stack ?? [],
        link: entry.data.link,
        linkLabel: entry.data.linkLabel,
        photo: entry.data.photo,
        sample: Boolean(entry.data.sample),
      },
    });
  }

  for (const item of dynamoItems) {
    byId.set(item.id, fromDynamo(item));
  }

  return Array.from(byId.values()).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getSpotlightById(id: string): Promise<UnifiedSpotlight | null> {
  if (isDynamoConfigured()) {
    try {
      const dynamoItem = await getSpotlightFromDynamo(id);
      if (dynamoItem && dynamoItem.published !== false) {
        return fromDynamo(dynamoItem);
      }
    } catch {}
  }

  const markdownEntries = await getCollection('showcase').catch(() => []);
  const entry = markdownEntries.find((e) => e.id === id);
  if (!entry) return null;

  return {
    id: entry.id,
    source: 'markdown',
    body: entry.body ?? '',
    data: {
      title: entry.data.title,
      kind: entry.data.kind,
      by: entry.data.by,
      date: entry.data.date,
      summary: entry.data.summary,
      stack: entry.data.stack ?? [],
      link: entry.data.link,
      linkLabel: entry.data.linkLabel,
      photo: entry.data.photo,
      sample: Boolean(entry.data.sample),
    },
  };
}

export function sanitizeMarkdownHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed|form|meta|base)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, '$1=$2#$2');
}

export function renderSpotlightMarkdown(markdown: string): string {
  const rawHtml = marked.parse(markdown || '', { async: false }) as string;
  return sanitizeMarkdownHtml(rawHtml);
}
