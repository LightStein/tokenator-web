import { useCallback, useState } from "react";
import { Layout } from "@/components/Layout";
import { Header } from "@/components/Header";
import { MessageList } from "@/components/MessageList";
import { InputArea } from "@/components/InputArea";
import { useChat } from "@/hooks/useChat";

export function ChatPage() {
  const [selectedModel, setSelectedModel] = useState("qwen2.5-72b-gptq-int4");
  const { messages, streamingState, send, stop, clearChat } =
    useChat(selectedModel);

  const handleNewChat = useCallback(() => {
    clearChat();
  }, [clearChat]);

  return (
    <Layout>
      <Header
        selectedModel={selectedModel}
        onModelSelect={setSelectedModel}
        onNewChat={handleNewChat}
      />
      <MessageList
        messages={messages}
        isStreaming={streamingState !== "idle"}
      />
      <InputArea
        onSend={send}
        onStop={stop}
        streamingState={streamingState}
        model={selectedModel}
      />
    </Layout>
  );
}
