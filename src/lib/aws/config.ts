function env(name: string): string {
  return (process.env[name] ?? (import.meta.env as Record<string, string | undefined>)[name] ?? '').trim();
}

export const awsConfig = {
  get region() {
    return env('AWS_APP_REGION') || env('AWS_REGION') || 'us-east-1';
  },
  get dynamoTable() {
    return env('DYNAMODB_TABLE');
  },
  get s3Bucket() {
    return env('S3_MEDIA_BUCKET');
  },
  get s3PublicBaseUrl() {
    const explicit = env('S3_PUBLIC_BASE_URL');
    if (explicit) return explicit.replace(/\/+$/, '');
    const bucket = this.s3Bucket;
    return bucket ? `https://${bucket}.s3.${this.region}.amazonaws.com` : '';
  },
  get cognitoUserPoolId() {
    return env('COGNITO_USER_POOL_ID');
  },
  get cognitoClientId() {
    return env('COGNITO_CLIENT_ID');
  },
};

export const isDynamoConfigured = () => Boolean(awsConfig.dynamoTable);
export const isS3Configured = () => Boolean(awsConfig.s3Bucket);
export const isCognitoConfigured = () => Boolean(awsConfig.cognitoUserPoolId && awsConfig.cognitoClientId);
