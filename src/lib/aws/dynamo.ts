import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { awsConfig, isDynamoConfigured } from './config';

export type SpotlightKind = 'build' | 'win' | 'moment' | 'announcement' | 'article';

export interface SpotlightRecord {
  id: string;
  title: string;
  kind: SpotlightKind;
  by: string;
  date: string; // YYYY-MM-DD
  summary?: string;
  stack: string[];
  link?: string;
  linkLabel?: string;
  photo?: string;
  body: string;
  sample?: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

const SPOTLIGHT_PK = 'SPOTLIGHT';
const skFor = (id: string) => `ITEM#${id}`;

let docClient: DynamoDBDocumentClient | null = null;

function getClient(): DynamoDBDocumentClient {
  if (!docClient) {
    const client = new DynamoDBClient({ region: awsConfig.region });
    docClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return docClient;
}

export function slugifySpotlightId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 72);
}

export async function listSpotlightsFromDynamo(includeUnpublished = false): Promise<SpotlightRecord[]> {
  if (!isDynamoConfigured()) return [];
  const res = await getClient().send(
    new QueryCommand({
      TableName: awsConfig.dynamoTable,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
      ExpressionAttributeValues: {
        ':pk': SPOTLIGHT_PK,
        ':prefix': 'ITEM#',
      },
    }),
  );

  const items = (res.Items ?? []) as SpotlightRecord[];
  const filtered = includeUnpublished ? items : items.filter((item) => item.published !== false);
  return filtered.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export async function getSpotlightFromDynamo(id: string): Promise<SpotlightRecord | null> {
  if (!isDynamoConfigured()) return null;
  const res = await getClient().send(
    new GetCommand({
      TableName: awsConfig.dynamoTable,
      Key: { PK: SPOTLIGHT_PK, SK: skFor(id) },
    }),
  );
  return (res.Item as SpotlightRecord | undefined) ?? null;
}

export async function putSpotlightToDynamo(record: SpotlightRecord): Promise<SpotlightRecord> {
  if (!isDynamoConfigured()) {
    throw new Error('DYNAMODB_TABLE is not configured.');
  }
  await getClient().send(
    new PutCommand({
      TableName: awsConfig.dynamoTable,
      Item: {
        PK: SPOTLIGHT_PK,
        SK: skFor(record.id),
        entityType: 'spotlight',
        ...record,
      },
    }),
  );
  return record;
}

export async function deleteSpotlightFromDynamo(id: string): Promise<void> {
  if (!isDynamoConfigured()) {
    throw new Error('DYNAMODB_TABLE is not configured.');
  }
  await getClient().send(
    new DeleteCommand({
      TableName: awsConfig.dynamoTable,
      Key: { PK: SPOTLIGHT_PK, SK: skFor(id) },
    }),
  );
}
