import { getCollection } from 'astro:content';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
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
    getCollection('showcase'),
  ]);

  const byId = new Map<string, UnifiedSpotlight>();

  // Markdown entries act as baseline / local fallback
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

  // DynamoDB entries take precedence when present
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

  const markdownEntries = await getCollection('showcase');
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

export function renderSpotlightMarkdown(markdown: string): string {
  const rawHtml = marked.parse(markdown || '', { async: false }) as string;
  return sanitizeHtml(rawHtml, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'h1',
      'h2',
      'h3',
      'h4',
      'img',
      'pre',
      'code',
      'blockquote',
      'hr',
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'title', 'loading'],
      a: ['href', 'name', 'target', 'rel'],
      code: ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
  });
}
