const Prompts = [
    "Help me plan my day",
    "Research something for me",
    "Continue work on my Mac",
];

export function KronosChatStart({ onPrompt }: { onPrompt: (prompt: string) => void }) {
    return (
        <div className="kronos-chat-start">
            <h1>What can I help with?</h1>
            <div className="kronos-prompt-list">
                {Prompts.map((prompt) => (
                    <button type="button" key={prompt} onClick={() => onPrompt(prompt)}>
                        {prompt}
                    </button>
                ))}
            </div>
        </div>
    );
}
