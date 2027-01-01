export async function sendOtpSms(phone: string, code: string) {
  const username = process.env.AFRICAS_TALKING_USERNAME;
  const apiKey = process.env.AFRICAS_TALKING_API_KEY;
  const provider = process.env.SMS_PROVIDER;
  if (provider !== "africas_talking") {
    if (process.env.NODE_ENV === "development") {
      console.info(`[LearnHub] Development OTP for ${phone}: ${code}`);
      return;
    }
    throw new Error("SMS provider is not configured");
  }
  if (!username || !apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.info(`[LearnHub] Development OTP for ${phone}: ${code}`);
      return;
    }
    throw new Error("Africa's Talking SMS credentials are missing");
  }
  const body = new URLSearchParams({
    username,
    to: phone,
    message: `Your LearnHub one-time code is ${code}. It expires in 5 minutes.`,
  });
  const sender = process.env.AFRICAS_TALKING_SENDER_ID;
  if (sender) body.set("from", sender);
  const endpoint =
    username === "sandbox"
      ? "https://api.sandbox.africastalking.com/version1/messaging"
      : "https://api.africastalking.com/version1/messaging";
  const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apiKey,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );
  if (!response.ok) {
    throw new Error(`SMS provider returned ${response.status}`);
  }
  const payload = (await response.json()) as {
    SMSMessageData?: {
      Recipients?: { status?: string }[];
    };
  };
  const status = payload.SMSMessageData?.Recipients?.[0]?.status;
  if (status !== "Success") {
    throw new Error("SMS provider did not accept the message");
  }
}
