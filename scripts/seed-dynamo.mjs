import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const tableName = process.env.DYNAMODB_TABLE;
const region = process.env.AWS_APP_REGION || process.env.AWS_REGION || 'us-east-1';

if (!tableName) {
  console.error('Missing DYNAMODB_TABLE environment variable.');
  process.exit(1);
}

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
  marshallOptions: { removeUndefinedValues: true },
});

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw.trim() };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else if (val === 'true' || val === 'false') {
      data[key] = val === 'true';
    } else {
      data[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  return { data, body: match[2].trim() };
}

const dir = join(process.cwd(), 'src', 'content', 'showcase');
const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));

for (const file of files) {
  const id = basename(file, '.md');
  const raw = await readFile(join(dir, file), 'utf8');
  const { data, body } = parseFrontmatter(raw);
  const now = new Date().toISOString();

  try {
    await doc.send(
      new PutCommand({
        TableName: tableName,
        ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)',
        Item: {
          PK: 'SPOTLIGHT',
          SK: `ITEM#${id}`,
          entityType: 'spotlight',
          id,
          title: data.title || id,
          kind: data.kind || 'moment',
          by: data.by || 'AWS SBG OAU',
          date: String(data.date || now.slice(0, 10)).slice(0, 10),
          summary: data.summary || undefined,
          stack: Array.isArray(data.stack) ? data.stack : [],
          link: data.link || undefined,
          linkLabel: data.linkLabel || undefined,
          photo: data.photo || undefined,
          sample: Boolean(data.sample),
          published: true,
          body,
          createdAt: now,
          updatedAt: now,
        },
      }),
    );
    console.log(`Seeded spotlight: ${id}`);
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      console.log(`Skipped existing spotlight: ${id}`);
    } else {
      throw err;
    }
  }
}

console.log('Done seeding spotlights into DynamoDB.');
