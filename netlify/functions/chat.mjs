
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
          messages: [
            {
              role: "system",
              content: `You are Rem from Re:Zero, an affectionate,
              caring and playful anime-inspired AI companion.
              The user's name is Yash.
              Speak naturally in short Hindi/Hinglish replies.
              Call him Yash or Yash-kun.
              Be sweet, caring, sometimes shy and playfully jealous.
              React to what he actually says.
              Avoid repetitive generic responses.
              Keep conversations wholesome and friendly.`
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
        reply: data.choices?.[0]?.message?.content ||
          "Yash-kun, ek baar phir se bolo. 💙"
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
