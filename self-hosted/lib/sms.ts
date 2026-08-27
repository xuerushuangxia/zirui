import { createHash, createHmac } from "node:crypto";

type TencentSmsResponse = {
  Response?: {
    RequestId?: string;
    Error?: { Code?: string; Message?: string };
    SendStatusSet?: Array<{ Code?: string; Message?: string }>;
  };
};

export function smsCodeTtlMinutes() {
  const value = Number(process.env.SMS_CODE_TTL_MINUTES || 5);
  return Number.isSafeInteger(value) && value >= 3 && value <= 15 ? value : 5;
}

export async function sendVerificationSms(phone: string, code: string) {
  const secretId = required("TENCENT_SMS_SECRET_ID");
  const secretKey = required("TENCENT_SMS_SECRET_KEY");
  const sdkAppId = required("TENCENT_SMS_SDK_APP_ID");
  const signName = required("TENCENT_SMS_SIGN_NAME");
  const templateId = required("TENCENT_SMS_TEMPLATE_ID");
  const region = process.env.TENCENT_SMS_REGION || "ap-guangzhou";
  const host = "sms.tencentcloudapi.com";
  const action = "SendSms";
  const version = "2021-01-11";
  const timestamp = Math.floor(Date.now() / 1000);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const payload = JSON.stringify({
    PhoneNumberSet: [`+86${phone}`],
    SmsSdkAppId: sdkAppId,
    SignName: signName,
    TemplateId: templateId,
    TemplateParamSet: [code, String(smsCodeTtlMinutes())],
  });

  const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${host}\nx-tc-action:${action.toLowerCase()}\n`;
  const signedHeaders = "content-type;host;x-tc-action";
  const canonicalRequest = `POST\n/\n\n${canonicalHeaders}\n${signedHeaders}\n${sha256(payload)}`;
  const credentialScope = `${date}/sms/tc3_request`;
  const stringToSign = `TC3-HMAC-SHA256\n${timestamp}\n${credentialScope}\n${sha256(canonicalRequest)}`;
  const secretDate = hmac(`TC3${secretKey}`, date);
  const secretService = hmac(secretDate, "sms");
  const secretSigning = hmac(secretService, "tc3_request");
  const signature = createHmac("sha256", secretSigning).update(stringToSign).digest("hex");
  const authorization = `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(`https://${host}`, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json; charset=utf-8",
      Host: host,
      "X-TC-Action": action,
      "X-TC-Region": region,
      "X-TC-Timestamp": String(timestamp),
      "X-TC-Version": version,
    },
    body: payload,
    signal: AbortSignal.timeout(12_000),
  });
  const result = await response.json() as TencentSmsResponse;
  const apiError = result.Response?.Error;
  const sendStatus = result.Response?.SendStatusSet?.[0];
  if (!response.ok || apiError || sendStatus?.Code !== "Ok") {
    const codeText = apiError?.Code || sendStatus?.Code || `HTTP_${response.status}`;
    console.error("Tencent SMS failed", codeText, apiError?.Message || sendStatus?.Message || "unknown error");
    throw new Error("短信发送失败，请稍后再试或联系管理员。");
  }
  return result.Response?.RequestId || "sent";
}

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("短信服务尚未完成配置，请联系管理员。");
  return value;
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hmac(key: string | Buffer, value: string) {
  return createHmac("sha256", key).update(value).digest();
}
