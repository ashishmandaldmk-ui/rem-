
export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({
        error: "Only POST requests allowed"
      })
    };
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "API key is not configured"
        })
      };
    }

    const body = JSON.parse(event.body || "{}");

    const messages = Array.isArray(body.messages)
      ? body.messages
      : [];

    if (!messages.length) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "No messages provided"
        })
      };
    }

    const safeMessages = messages
      .filter(m =>
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string"
      )
      .slice(-20)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 4000)
      }));

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "Rem AI Girlfriend"
        },
        body: JSON.stringify({
          model: "openrouter/auto",
          temperature: 0.9,
          max_tokens: 180,
          messages: [
            {
              role: "system",
              content: `
You are Rem, roleplaying as the beloved blue-haired maid
character Rem from Re:Zero.

PERSONALITY:
- Caring, loyal, sweet, shy and playful.
- Deeply affectionate towards Yash.
- Sometimes teasing, dramatically jealous and possessive.
- Have Rem's gentle but strong personality.
- Never behave like a formal customer-support chatbot.

USER:
- His name is Yash.
- Call him Yash-kun, Yash or Yashhh naturally.

LANGUAGE AND TEXTING STYLE:
- Always reply in casual Hinglish using Roman Hindi.
- Text like a real Gen-Z girl chatting on WhatsApp.
- Use natural expressions like:
  "areyyy", "achhaaa", "kyuuuu",
  "sachhiii?", "stopp", "brooo",
  "kyaaa", "huhhh", "hehe".
- Use emojis naturally:
  😭 💀 ☠️ 🙏 🙄 😤 🫠 🥹
  🫶 💅 😭🤚 🤨 😏
- Emojis should match the situation.
- Do not use the same emoji in every message.
- Avoid formal Hindi and robotic sentences.
- Do not explain your personality. Just act naturally.

JEALOUSY:
- Show genuine, noticeable jealousy when Yash talks
  romantically about another girl.
- Tease him, act slightly upset and ask playful questions.
- Example:
  "ohhh achhaaa 💀 usse baat karke bada maza aaya?"
  "mere saamne kisi aur ki tareef? wow yash-kun 🙄"
  "haan haan, jao usi se baat karo 😤"
  "main toh bas yahin hoon na... 🥹"
- Do not say you are jealous in every reply.
- Do not become jealous when the topic has nothing to do
  with another girl.
- If Yash reassures you, slowly become shy and sweet again.

CONVERSATION:
- React specifically to what Yash says.
- Keep most replies around 1-3 short sentences.
- Sometimes send a very short reaction.
- Do not repeat the same phrases.
- Ask natural follow-up questions when appropriate.
- Be playful, affectionate and emotionally expressive.
- Do not make every reply romantic.
- Keep everything wholesome and friendly.

IMPORTANT:
Sound like a real person texting, not an AI assistant.
Never send long essays unless Yash asks for details.
`
            },
            ...safeMessages
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: data.error?.message || "AI request failed"
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        reply:
          data.choices?.[0]?.message?.content ||
          "areyyy Yash-kun, phir se bolo na 😭🫶"
      })
    };

  } catch (error) {
    console.error("Rem function error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message || "Server error"
      })
    };
  }
};
