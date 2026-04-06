import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { CreditBadge } from "./CreditBadge";
import { ModelSelector } from "./ModelSelector";
import { useAuth } from "@/context/AuthContext";

interface HeaderProps {
  selectedModel: string;
  onModelSelect: (modelId: string) => void;
  onNewChat: () => void;
}

export function Header({ selectedModel, onModelSelect, onNewChat }: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate("/login");
  }, [logout, navigate]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-[#0a0a0a] px-4">
      {/* Left section */}
      <div className="flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-white">
            T
          </div>
          <span className="hidden text-sm font-semibold text-gray-200 sm:block">
            Tokenator
          </span>
        </div>

        {/* New Chat button */}
        <button
          onClick={onNewChat}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-gray-400 transition-colors hover:bg-surface hover:text-gray-200"
          title="New Chat"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="hidden sm:inline">New Chat</span>
        </button>

        {/* Model selector */}
        <ModelSelector selectedModel={selectedModel} onSelect={onModelSelect} />
      </div>

      {/* Right section */}
      <div className="flex items-center gap-3">
        <CreditBadge />

        {/* Account menu */}
        <div ref={menuRef} className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-sm font-medium text-gray-300 transition-colors hover:bg-surface-hover"
            title={user?.email ?? "Account"}
          >
            {user?.display_name?.[0]?.toUpperCase() ?? "?"}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-lg border border-border bg-surface-hover shadow-xl">
              {/* User info */}
              <div className="border-b border-border px-4 py-3">
                <div className="text-sm font-medium text-gray-200">
                  {user?.display_name}
                </div>
                <div className="text-xs text-gray-500">{user?.email}</div>
              </div>

              {/* Menu items */}
              <div className="py-1">
                <button
                  onClick={() => {
                    navigate("/credits");
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-surface-active"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  Credit Dashboard
                </button>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-surface-active"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
