/**
 * Send alert notification to webhook (Feishu/DingTalk/WeCom)
 */
export async function sendWebhook(
  webhookUrl: string,
  webhookType: string,
  message: string,
): Promise<boolean> {
  let body: string;

  switch (webhookType) {
    case 'dingtalk':
      body = JSON.stringify({
        msgtype: 'text',
        text: { content: message },
      });
      break;
    case 'wecom':
      body = JSON.stringify({
        msgtype: 'text',
        text: { content: message },
      });
      break;
    case 'teams':
      body = JSON.stringify({
        type: 'message',
        attachments: [
          {
            contentType: 'application/vnd.microsoft.card.adaptive',
            content: {
              type: 'AdaptiveCard',
              $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
              version: '1.4',
              body: [{ type: 'TextBlock', text: message, wrap: true }],
            },
          },
        ],
      });
      break;
    case 'feishu':
    default:
      body = JSON.stringify({
        msg_type: 'text',
        content: { text: message },
      });
      break;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return response.ok;
  } catch (error) {
    console.error(`[Alert] Failed to send ${webhookType} webhook:`, error);
    return false;
  }
}
