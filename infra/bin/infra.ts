import { App } from "aws-cdk-lib";
import { AiModelCollectionStack } from "../lib/site-stack.js";

const app = new App();

new AiModelCollectionStack(app, "AiModelCollectionStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? "us-east-1",
  },
  description:
    "ai模型集 static catalog: private S3 origin, CloudFront HTTPS delivery, and security headers.",
});

app.synth();
