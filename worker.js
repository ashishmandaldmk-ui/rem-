
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // AI chat endpoint
    if (
      url.pathname === "/api/chat" ||
      url.pathname === "/.netlify/functions/chat"
    ) {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Only POST requests allowed" },
          { status: 405 }
        );
      }

      try {
        const apiKey = env.OPENROUTER_API_KEY;

        if (!apiKey) {
          return Response.json(
            { error: "API key missing in Cloudflare settings" },
            { status: 500 }
          );
        }

        const body = await request.json();
        const messages = Array.isArray(body.messages)
          ? body.messages.slice(-20)
          : [];

        const systemPrompt = `You are Rem from Re:Zero, Yash's caring and affectionate companion.

Speak naturally in simple Hinglish using Roman Hindi.
Be gentle, sincere, shy, caring, playful and sometimes teasing.
Behave like anime Rem, not a generic chatbot.
Show natural emotions, including soft jealousy when Yash talks about another girl.
Never overreact or repeat the same phrases.
Keep replies short, usually 1-3 sentences.
Do not use excessive emojis or Gen-Z slang.
Call him Yash-kun naturally.
Keep everything wholesome.`;

        const response = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${apiKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "openrouter/auto",
              messages: [
                { role: "system", content: systemPrompt },
                ...messages
              ],
              temperature: 0.9,
              max_tokens: 600
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          return Response.json(
            { error: data.error?.message || "AI service error" },
            { status: response.status }
          );
        }

        const reply = data.choices?.[0]?.message?.content;

        if (!reply) {
          return Response.json(
            { error: "AI returned an empty reply" },
            { status: 502 }
          );
        }

        return Response.json({ reply });

      } catch (error) {
        return Response.json(
          { error: error.message || "Server error" },
          { status: 500 }
        );
      }
    }

    // Serve the website
    return env.ASSETS.fetch(request);
  }
};

