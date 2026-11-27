import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MobilePage from "@/components/layout/MobilePage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageCircle, Search, UserPlus, Camera, AlertTriangle, Lock } from "lucide-react";
import { chatService, Chat } from "@/services/api/chat.service";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

const FILTERS = [
  { id: "all", label: "Semua" },
  { id: "direct", label: "Fotografer" },
  { id: "complaint", label: "Komplain" },
];

const ChatList = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [filteredChats, setFilteredChats] = useState<Chat[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("all");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    loadChats();
  }, []);

  useEffect(() => {
    let filtered = chats;
    if (activeTab === "direct") filtered = chats.filter((c) => c.type === "direct");
    else if (activeTab === "complaint") filtered = chats.filter((c) => c.type === "complaint");

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.participants.some((p) => p.full_name?.toLowerCase().includes(q)) ||
          c.event_name?.toLowerCase().includes(q),
      );
    }
    setFilteredChats(filtered);
  }, [searchQuery, chats, activeTab]);

  const loadChats = async () => {
    try {
      setIsLoading(true);
      const data = await chatService.getMyChats();
      setChats(data);
    } catch (error) {
      console.error("Error loading chats:", error);
      toast({ title: "Error", description: "Gagal memuat percakapan", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const getOtherParticipant = (chat: Chat) => {
    return chat.participants.find((p) => p.user_id !== user?.id) || chat.participants[0];
  };

  return (
    <MobilePage
      title="Pesan"
      subtitle="Chat dengan fotografer"
      backTo="/user/dashboard"
      right={
        <button
          type="button"
          aria-label="Cari fotografer"
          onClick={() => navigate("/user/photographers")}
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 active:scale-95"
        >
          <UserPlus className="h-5 w-5" />
        </button>
      }
    >
      <div className="flex gap-1 rounded-full bg-slate-100 p-1">
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setActiveTab(filter.id)}
            className={`flex-1 rounded-full px-3 py-2 text-[12px] font-semibold transition-colors ${
              activeTab === filter.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="relative mt-3">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Cari percakapan..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-11 rounded-full border-slate-200 bg-white pl-10"
        />
      </div>

      <div className="mt-3 space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl bg-white p-3">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))
        ) : filteredChats.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
            <MessageCircle className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-800">Belum ada percakapan</p>
            <p className="mt-1 text-xs text-slate-500">Mulai chat dengan fotografer dari halaman foto.</p>
            <Button
              onClick={() => navigate("/user/photographers")}
              size="sm"
              className="mt-4 rounded-full bg-blue-600 px-4 text-white hover:bg-blue-700"
            >
              <Camera className="mr-1.5 h-3.5 w-3.5" />
              Cari fotografer
            </Button>
          </div>
        ) : (
          filteredChats.map((chat) => {
            const other = getOtherParticipant(chat);
            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => navigate(`/user/chat/${chat.id}`)}
                className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left transition-transform active:scale-[0.99]"
              >
                <div className="relative shrink-0">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={other?.profile_photo} />
                    <AvatarFallback className="bg-blue-50 text-blue-700">
                      {other?.full_name?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  {chat.unread_count > 0 && (
                    <Badge
                      className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px]"
                      variant="destructive"
                    >
                      {chat.unread_count}
                    </Badge>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="min-w-0 flex-1 truncate text-[14px] font-semibold text-slate-900">
                      {other?.full_name || "Unknown"}
                    </h3>
                    {chat.type === "complaint" && (
                      <Badge
                        variant="outline"
                        className="shrink-0 whitespace-nowrap border-destructive/30 text-[9px] text-destructive"
                      >
                        <AlertTriangle className="mr-1 h-2.5 w-2.5" />
                        Komplain
                      </Badge>
                    )}
                    {!!chat.is_locked && <Lock className="h-3 w-3 shrink-0 text-slate-400" />}
                    {chat.last_message_at && (
                      <span className="ml-auto shrink-0 whitespace-nowrap pl-1 text-[10px] text-slate-400">
                        {formatDistanceToNow(new Date(chat.last_message_at), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                  {chat.event_name && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{chat.event_name}</p>
                  )}
                  <p
                    className={`truncate text-[12px] ${
                      chat.unread_count > 0 ? "font-medium text-slate-900" : "text-slate-500"
                    }`}
                  >
                    {chat.last_message || "Belum ada pesan"}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </MobilePage>
  );
};

export default ChatList;
