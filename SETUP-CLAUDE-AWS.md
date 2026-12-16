IAM Policy

{
"Sid": "InvokeClaudeSonnet5EuProfile",
"Effect": "Allow",
"Action": [
"bedrock:InvokeModel",
"bedrock:InvokeModelWithResponseStream"
],
"Resource": [
"arn:aws:bedrock:eu-north-1:216105310217:inference-profile/eu.anthropic.claude-sonnet-5"
]
},
{
"Sid": "InvokeClaudeSonnet5InEuRegions",
"Effect": "Allow",
"Action": [
"bedrock:InvokeModel",
"bedrock:InvokeModelWithResponseStream"
],
"Resource": [
"arn:aws:bedrock:eu-central-1::foundation-model/anthropic.claude-sonnet-5",
"arn:aws:bedrock:eu-north-1::foundation-model/anthropic.claude-sonnet-5",
"arn:aws:bedrock:eu-south-1::foundation-model/anthropic.claude-sonnet-5",
"arn:aws:bedrock:eu-south-2::foundation-model/anthropic.claude-sonnet-5",
"arn:aws:bedrock:eu-west-1::foundation-model/anthropic.claude-sonnet-5",
"arn:aws:bedrock:eu-west-3::foundation-model/anthropic.claude-sonnet-5"
],
"Condition": {
"StringEquals": {
"bedrock:InferenceProfileArn": "arn:aws:bedrock:eu-north-1:216105310217:inference-profile/eu.anthropic.claude-sonnet-5"
}
}
}
