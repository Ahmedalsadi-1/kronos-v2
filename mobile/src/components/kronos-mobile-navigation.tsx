import { Plus, Search } from "lucide-react";

export function KronosMobileNavigation({
    page,
    onPage,
    onNewChat,
    onSettings,
}: {
    page: "home" | "chat" | "sessions";
    onPage: (page: "home" | "chat" | "sessions") => void;
    onNewChat: () => void;
    onSettings: () => void;
}) {
    return (
        <header className="home-navigation">
            <button
                type="button"
                className="home-circle"
                aria-label={page === "chat" ? "Search messages" : "New conversation"}
                onClick={
                    page === "chat" ? () => document.dispatchEvent(new Event("kronos:search-messages")) : onNewChat
                }
            >
                {page === "chat" ? <Search /> : <Plus />}
            </button>
            <nav aria-label="Main navigation">
                {(["home", "chat", "sessions"] as const).map((item) => (
                    <button
                        type="button"
                        key={item}
                        aria-current={page === item ? "page" : undefined}
                        onClick={() => onPage(item)}
                    >
                        {item.charAt(0).toUpperCase() + item.slice(1)}
                    </button>
                ))}
            </nav>
            <button type="button" className="home-circle home-avatar" aria-label="Settings" onClick={onSettings}>
                K
            </button>
        </header>
    );
}
