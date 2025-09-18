"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [voiceSession, setVoiceSession] = useState();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    // Dynamic import to avoid SSR issues
    import("../lib/voiceAgent.js").then(({ createSession }) => {
      const session = createSession();
      setVoiceSession(session);

      session.on("history_updated", (newHistory) => {
        setChatHistory(newHistory || []);
      });
    });
  }, []);

  const connect = async () => {
    if (!voiceSession) return;

    setConnecting(true);
    setErrorMsg("");

    try {
      const { getToken } = await import("../lib/voiceAgent.js");
      const token = await getToken();
      await voiceSession.connect({ apiKey: token });
      setConnected(true);
    } catch (err) {
      setErrorMsg(err.message || "Connection failed");
      console.error("Connection error:", err);
    }
    setConnecting(false);
    setChatHistory((prev) => [
      ...prev,
      {
        role: "assistant",
        type: "message",
        content: [
          {
            type: "output_text",
            text: "🎶 Hey, welcome! Ready to create some music?",
          },
        ],
      },
    ]);
  };

  const disconnect = () => {
    if (voiceSession) {
      voiceSession.close();
      setConnected(false);
    }
  };

  const stopTalking = () => {
    if (voiceSession) {
      voiceSession.interrupt();
    }
  };

  const markAsDone = () => {
    if (voiceSession) {
      voiceSession.sendMessage({
        type: "function_call",
        name: "save_progress",
        arguments: { status: "done", title: "Manual completion" },
      });
    }
  };

  const getMessageContent = (item) => {
    if (!item.content) return "Message";

    // Ensure we always deal with an array
    const contentArray = Array.isArray(item.content)
      ? item.content
      : [item.content];

    return contentArray
      .map((c) => {
        switch (c.type) {
          case "output_text":
            return c.text;
          case "tool_response":
            return `🔧 Tool response: ${c.output || "done"}`;
          case "input_text":
            return `🗣️ ${c.text}`;
          default:
            return JSON.stringify(c); // fallback for debugging
        }
      })
      .join("\n");
  };

  const formatFunctionCall = (item) => {
    let display = `🔧 Using tool: ${item.name || "Unknown tool"}`;

    if (item.parsedArguments) {
      display += `\n📝 Arguments: ${JSON.stringify(
        item.parsedArguments,
        null,
        2
      )}`;
    } else if (item.arguments) {
      display += `\n📝 Arguments: ${item.arguments}`;
    }

    return display;
  };

  const formatFunctionOutput = (item) => {
    return `✅ Tool Result: ${
      typeof item.output === "string"
        ? item.output
        : JSON.stringify(item.output, null, 2)
    }`;
  };

  const handleCreateSong = (args) => {
    console.log("Processing create_song with:", args);
    // Add your custom logic here for create_song
    // For example: save to local state, show in UI, etc.
  };

  const handleSaveProgress = (args) => {
    console.log("Processing save_progress with:", args);
    // Add your custom logic here for save_progress
    // For example: update progress indicators, save to database, etc.
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            🎵 Voice Song Creator
          </h1>
          <p className="text-gray-300 text-lg">
            Create songs with AI using your voice
          </p>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  connected
                    ? "bg-green-400"
                    : connecting
                    ? "bg-yellow-400 animate-pulse"
                    : "bg-red-400"
                }`}
              />
              <span className="font-medium">
                {connected
                  ? "Connected"
                  : connecting
                  ? "Connecting..."
                  : "Disconnected"}
              </span>
            </div>

            <div className="space-x-2">
              {!connected ? (
                <button
                  onClick={connect}
                  disabled={connecting}
                  className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg disabled:opacity-50"
                >
                  {connecting ? "Connecting..." : "Connect"}
                </button>
              ) : (
                <div>
                  <button
                    onClick={stopTalking}
                    className="bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded-lg mr-2"
                  >
                    Stop
                  </button>
                  <button
                    onClick={disconnect}
                    className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
                  >
                    Disconnect
                  </button>
                  <button
                    onClick={markAsDone}
                    className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg"
                  >
                    Mark as Done
                  </button>
                </div>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg">
              Error: {errorMsg}
            </div>
          )}

          {connected && (
            <div className="bg-green-900/50 border border-green-500 text-green-200 px-4 py-3 rounded-lg">
              🎤 Ready to create music! Start talking to begin.
            </div>
          )}
        </div>

        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">How to use:</h2>
          <ul className="space-y-2 text-gray-300">
            <li>1. Click "Connect" to start the voice session</li>
            <li>2. Grant microphone permissions when prompted</li>
            <li>3. Start talking about the song you want to create</li>
            <li>4. Try saying things like:</li>
          </ul>
          <div className="mt-4 space-y-1 text-sm text-cyan-300 ml-6">
            <p>• "Create a pop song called Summer Dreams"</p>
            <p>• "Generate some jazz chords in the key of C"</p>
            <p>• "Help me write a rock song about adventure"</p>
            <p>• "Save my progress on this song"</p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Conversation:</h2>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {chatHistory.map((item, index) => (
                <div key={index} className="flex space-x-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      item.role === "user" ? "bg-blue-600" : "bg-purple-600"
                    }`}
                  >
                    {item.role === "user" ? "U" : "AI"}
                  </div>
                  <div className="flex-1">
                    <div className="text-gray-300">
                      {item.type === "message" && (
                        <div className="whitespace-pre-wrap">
                          {getMessageContent(item)}
                        </div>
                      )}
                      {item.type === "function_call" && (
                        <div className="text-cyan-300 whitespace-pre-wrap">
                          {formatFunctionCall(item)}
                          <div className="mt-2 space-x-2">
                            {item.name === "create_song" && (
                              <button
                                onClick={() =>
                                  handleCreateSong(
                                    JSON.stringify(
                                      item.parsedArguments,
                                      null,
                                      2
                                    )
                                  )
                                }
                                className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded text-sm"
                              >
                                Handle Create Song
                              </button>
                            )}
                            {item.name === "save_progress" && (
                              <button
                                onClick={() =>
                                  handleSaveProgress(
                                    JSON.stringify(
                                      item.parsedArguments,
                                      null,
                                      2
                                    )
                                  )
                                }
                                className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
                              >
                                Handle Save Progress
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      {item.type === "function_call_output" && (
                        <div className="text-green-300 text-sm whitespace-pre-wrap">
                          Output :{formatFunctionOutput(item)}
                        </div>
                      )}
                      {item.type === "error" && (
                        <div className="text-red-300 whitespace-pre-wrap">
                          {getMessageContent(item)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
