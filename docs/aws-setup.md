# AWS-Native Dynamic Stack Setup Guide

This guide deploys the 100% AWS-native backend for **AWS Student Builder Group OAU** using CloudFormation and connects it to **AWS Amplify Hosting (SSR)**.

## 1. Deploy the CloudFormation Stack (One-Click)

1. Open the **AWS CloudFormation Console** in the same AWS region as your Amplify app (e.g., `us-east-1` or `eu-west-1`).
2. Click **Create stack → With new resources (standard)**.
3. Under **Specify template**, choose **Upload a template file** and select `infra/aws-stack.yaml`.
4. Name the stack `awssbg-oau-stack` and fill in the parameters:
   - `ProjectName`: `awssbg-oau`
   - `SiteOrigin`: `https://awssbgoau.app`
   - `InitialAdminEmail`: Your email address (Cognito will email you a temporary password to log into `/admin`).
5. Check **"I acknowledge that AWS CloudFormation might create IAM resources with custom names"** and click **Submit**.
6. Wait ~1–2 minutes until status is **`CREATE_COMPLETE`**, then open the **Outputs** tab.

---

## 2. Configure AWS Amplify Hosting

In the **AWS Amplify Console** for your app:

### A. Attach the IAM Compute Role
1. Go to **App settings → IAM roles**.
2. Under **Compute role**, select **`awssbg-oau-amplify-ssr-role`** (from the CloudFormation Outputs).

### B. Add Environment Variables
Go to **Hosting → Environment variables** and paste the values from your CloudFormation **Outputs** tab:

| Variable | Example / Source |
| :--- | :--- |
| `PUBLIC_SITE_URL` | `https://awssbgoau.app` |
| `AWS_APP_REGION` | Output `AwsRegion` (e.g., `us-east-1`) |
| `DYNAMODB_TABLE` | Output `DynamoDBTableName` (`awssbg-oau-content`) |
| `S3_MEDIA_BUCKET` | Output `S3MediaBucketName` |
| `S3_PUBLIC_BASE_URL` | Output `S3PublicBaseUrl` |
| `COGNITO_USER_POOL_ID` | Output `CognitoUserPoolId` |
| `COGNITO_CLIENT_ID` | Output `CognitoClientId` |

### C. Update Build Settings (`amplify.yml`)
For SSR with `astro-aws-amplify`, make sure your Amplify build spec uses Node 22 and outputs `.amplify-hosting`:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - nvm install 22
        - nvm use 22
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .amplify-hosting
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

*(Note: If your existing Amplify app was created as a Static/WEB app, Amplify may require creating an SSR/WEB_COMPUTE app or updating the platform type to `WEB_COMPUTE` via CLI: `aws amplify update-app --app-id <APP_ID> --platform WEB_COMPUTE`.)*

---

## 3. Seed Existing Spotlights into DynamoDB

Once the stack is deployed and you have local AWS credentials configured (or `.env` set):

```sh
node scripts/seed-dynamo.mjs
```

This imports your existing Markdown entries from `src/content/showcase/` into DynamoDB (skipping any that already exist).

---

## 4. Log In to `/admin`

1. Visit **`https://awssbgoau.app/admin`** (or `http://localhost:4321/admin` locally).
2. Sign in with the `InitialAdminEmail` and temporary password sent by Amazon Cognito.
3. On first login, `/admin/login` will prompt you to set your permanent password, then log you straight into the **Spotlights Manager**!
