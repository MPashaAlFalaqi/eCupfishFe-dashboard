"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send, Trash2 } from "lucide-react";
import clsx from "clsx";
import Topbar from "@/components/Topbar";
import SearchInput from "@/components/SearchInput";
import Modal from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { Button, Card } from "@/components/ui";
import { api, jsonBody, session } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { getPusher } from "@/lib/pusher";

interface ConvItem {
  id: number;
  buyer: { id: number; name: string };
  product?: { id: number; name: string } | null;
  lastMessage?: string | null;
  unreadCount: number;
}

interface MsgItem {
  id: number;
  conversationId: number;
  senderId: number;
  body: string;
  createdAt: string;
}

const quick = [
  "Stok masih tersedia, kak 😊",
  "Ikan dikemas double plastik + oksigen murni ya kak",
  "Mohon ditunggu, saya cek kolam dulu",
  "Terima kasih sudah berbelanja di tambak kami!",
];

export default function ChatView({ data }: { data?: any } = {}) {
  const toast = useToast();
  const meId = session.user?.id;
  const [list, setList] = useState<ConvItem[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<MsgItem[]>([]);
  const [showChat, setShowChat] = useState(false);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MsgItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const loadSyncMessages = async () => {
      try {
        const json = await api<{ data?: any[] }>("/api/chat/messages");
        const remoteMsgs = json.data || [];
        if (remoteMsgs.length > 0) {
          const buyerMsg = remoteMsgs.find((m: any) => m.sender === "BUYER");
          const buyerName = buyerMsg?.senderName || "Pembeli (Mobile)";
          const lastMsg = remoteMsgs[remoteMsgs.length - 1];

          const conv: ConvItem = {
            id: 1,
            buyer: { id: 101, name: buyerName },
            product: { id: 201, name: "Tanya Penjual (Live Mobile)" },
            lastMessage: lastMsg?.body || "Mulai percakapan...",
            unreadCount: 0,
          };

          setList([conv]);
          setActiveId(1);
          setMessages(
            remoteMsgs.map((m: any, idx: number) => ({
              id: m.id || idx + 1,
              conversationId: 1,
              senderId: m.sender === "SELLER" ? (meId ?? 1) : 101,
              body: m.body,
              createdAt: m.createdAt || new Date().toISOString(),
            }))
          );
          return;
        }
      } catch {}

      // Jika kosong, cek daftar percakapan database standar
      api<{ data: ConvItem[] }>("/api/conversations")
        .then((r) => {
          if (r.data && r.data.length > 0) {
            setList(r.data);
            setActiveId(r.data[0].id);
          } else {
            setList([]);
            setActiveId(null);
            setMessages([]);
          }
        })
        .catch(() => {
          setList([]);
          setActiveId(null);
          setMessages([]);
        });
    };

    loadSyncMessages();
    timer = setInterval(loadSyncMessages, 10000);

    return () => clearInterval(timer);
  }, [meId]);

  useEffect(() => {
    if (!activeId) return;

    if (activeId === 1) {
      api<{ data?: any[] }>("/api/chat/messages")
        .then((json) => {
          if (json?.data && Array.isArray(json.data)) {
            setMessages(
              json.data.map((m: any, idx: number) => ({
                id: m.id || idx + 1,
                conversationId: 1,
                senderId: m.sender === "SELLER" ? (meId ?? 1) : 101,
                body: m.body,
                createdAt: m.createdAt || new Date().toISOString(),
              }))
            );
          }
        })
        .catch(() => {});
    } else {
      api<{ data: MsgItem[] }>(`/api/conversations/${activeId}/messages`)
        .then((r) => setMessages(r.data))
        .catch(() => {});
    }

    setList((prev) =>
      prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c))
    );

    const sock = getSocket();
    sock.emit("chat:join", activeId);
    const onNewMsg = (msg: MsgItem) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          if (
            prev.length > 0 &&
            prev[prev.length - 1].body === msg.body &&
            prev[prev.length - 1].senderId === msg.senderId &&
            Math.abs(new Date(prev[prev.length - 1].createdAt).getTime() - new Date(msg.createdAt).getTime()) < 2500
          ) {
            return prev;
          }
          return [...prev, msg];
        });
      }
      setList((prev) =>
        prev.map((c) =>
          c.id === msg.conversationId ? { ...c, lastMessage: msg.body } : c
        )
      );
    };
    const onDeleted = (deletedId: number) => {
      if (!deletedId) return;
      setMessages((prev) => {
        const next = prev.filter((m) => Number(m.id) !== Number(deletedId));
        const lastRemaining = next[next.length - 1];
        setList((prevList) =>
          prevList.map((c) =>
            c.id === activeId
              ? { ...c, lastMessage: lastRemaining?.body ?? "Mulai percakapan..." }
              : c
          )
        );
        return next;
      });
    };
    const onSocketDeleted = (payload: any) => {
      const msgId = Number(payload?.messageId);
      if (!msgId) return;
      if (
        payload?.conversationId === activeId ||
        payload?.syncConversationId === activeId ||
        activeId === 1
      ) {
        onDeleted(msgId);
      }
    };
    sock.on("chat:message", onNewMsg);
    sock.on("chat:deleted", onSocketDeleted);
    sock.on("chat:global", (data: any) => {
      if (data?.message) onNewMsg(data.message);
    });

    // Pusher Channels Realtime Subscription (private-chat-{conversationId})
    const pusher = getPusher();
    const channelName = `private-chat-${activeId}`;
    let pusherChannel: any = null;

    if (pusher) {
      pusherChannel = pusher.subscribe(channelName);
      pusherChannel.bind("new-message", (data: any) => {
        const isFromSeller =
          data.sender === "BUYER"
            ? false
            : data.sender === "SELLER" ||
              data.senderId === 1 ||
              (meId != null && data.senderId === meId) ||
              (data.senderName && String(data.senderName).toLowerCase().includes("(penjual)"));
        const incoming: MsgItem = {
          id: data.id || Date.now(),
          conversationId: data.conversationId || activeId,
          senderId: isFromSeller ? (meId ?? 1) : 101,
          body: data.body,
          createdAt: data.createdAt || new Date().toISOString(),
        };
        onNewMsg(incoming);
      });
      pusherChannel.bind("message-deleted", (data: any) => {
        const msgId = Number(data?.messageId);
        if (msgId) onDeleted(msgId);
      });
    }

    // Cross-tab / Broadcast sync
    let chatBc: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      chatBc = new BroadcastChannel("ecupfish_chat_bus");
      chatBc.onmessage = (e) => {
        if (e.data?.type === "BUYER_MESSAGE" && e.data?.body) {
          const newMsg: MsgItem = {
            id: Date.now(),
            conversationId: activeId,
            senderId: 100,
            body: e.data.body,
            createdAt: e.data.createdAt || new Date().toISOString(),
          };
          setMessages((prev) => [...prev, newMsg]);
          setList((prev) =>
            prev.map((c) =>
              c.id === activeId
                ? {
                    ...c,
                    buyer: { ...c.buyer, name: e.data.buyerName || c.buyer.name },
                    lastMessage: e.data.body,
                  }
                : c
            )
          );
        }
      };
    }

    const handleChatStorage = (e: StorageEvent) => {
      if (e.key === "ecupfish_chat_sync" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.type === "BUYER_MESSAGE" && data.body) {
            const newMsg: MsgItem = {
              id: Date.now(),
              conversationId: activeId,
              senderId: 100,
              body: data.body,
              createdAt: data.createdAt || new Date().toISOString(),
            };
            setMessages((prev) => [...prev, newMsg]);
            setList((prev) =>
              prev.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      buyer: { ...c.buyer, name: data.buyerName || c.buyer.name },
                      lastMessage: data.body,
                    }
                  : c
              )
            );
          }
        } catch {}
      }
    };
    window.addEventListener("storage", handleChatStorage);

    return () => {
      sock.off("chat:message", onNewMsg);
      sock.off("chat:deleted", onSocketDeleted);
      sock.off("chat:global");
      if (pusher && pusherChannel) {
        pusherChannel.unbind_all();
        pusher.unsubscribe(channelName);
      }
      if (chatBc) chatBc.close();
      window.removeEventListener("storage", handleChatStorage);
    };
  }, [activeId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = async (t: string) => {
    if (!t.trim() || !activeId) return;
    const bodyText = t.trim();
    setText("");

    // Jika percakapan relay instan dengan mobile pembeli (channel 1)
    if (activeId === 1) {
      try {
        const json = await api<{ data?: { id?: number | string; createdAt?: string } }>(
          "/api/chat/messages",
          {
            method: "POST",
            body: jsonBody({
              sender: "SELLER",
              body: bodyText,
            }),
          }
        );
        const newMsg: MsgItem = {
          id: Number(json.data?.id) || Date.now(),
          conversationId: 1,
          senderId: meId ?? 1,
          body: bodyText,
          createdAt: json.data?.createdAt || new Date().toISOString(),
        };
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          if (
            prev.length > 0 &&
            prev[prev.length - 1].body === newMsg.body &&
            prev[prev.length - 1].senderId === newMsg.senderId &&
            Math.abs(new Date(prev[prev.length - 1].createdAt).getTime() - new Date(newMsg.createdAt).getTime()) < 2500
          ) {
            return prev;
          }
          return [...prev, newMsg];
        });
        setList((prev) =>
          prev.map((c) =>
            c.id === 1 ? { ...c, lastMessage: bodyText } : c
          )
        );
      } catch (err) {
        console.error("Gagal mengirim pesan chat sync:", err);
      }
      return;
    }

    // Untuk percakapan database standar (activeId > 1)
    try {
      const res = await api<{ data: MsgItem }>(
        `/api/conversations/${activeId}/messages`,
        { method: "POST", body: jsonBody({ body: bodyText }) }
      );
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
      );
      setList((prev) =>
        prev.map((c) =>
          c.id === activeId ? { ...c, lastMessage: bodyText } : c
        )
      );
    } catch {
      // Fallback live real-time local message
      const localMsg: MsgItem = {
        id: Date.now(),
        conversationId: activeId,
        senderId: meId ?? 1,
        body: bodyText,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, localMsg]);
      setList((prev) =>
        prev.map((c) =>
          c.id === activeId ? { ...c, lastMessage: bodyText } : c
        )
      );
    }
  };

  const handleDeleteMessage = async () => {
    if (!deleteTarget || !activeId) return;
    setDeleting(true);
    try {
      const url =
        activeId === 1
          ? `/api/chat/messages/${deleteTarget.id}`
          : `/api/conversations/${activeId}/messages/${deleteTarget.id}`;
      await api(url, { method: "DELETE" });

      setMessages((prev) => {
        const next = prev.filter((m) => Number(m.id) !== Number(deleteTarget.id));
        const lastRemaining = next[next.length - 1];
        setList((prevList) =>
          prevList.map((c) =>
            c.id === activeId
              ? { ...c, lastMessage: lastRemaining?.body ?? "Mulai percakapan..." }
              : c
          )
        );
        return next;
      });
      setDeleteTarget(null);
      toast("Pesan berhasil dihapus");
    } catch {
      toast("Gagal menghapus pesan.");
    } finally {
      setDeleting(false);
    }
  };

  const cur = list.find((c) => c.id === activeId);
  const shown = list.filter((c) =>
    [c.buyer.name, c.product?.name ?? ""].some((v) =>
      v.toLowerCase().includes(q.toLowerCase())
    )
  );

  return (
    <>
      <Topbar
        title="Chat"
        subtitle="Percakapan real-time dengan pembeli ikan cupang"
      />
      <div className="grid h-[calc(100vh-11rem)] min-h-[460px] gap-4 lg:grid-cols-[340px_1fr]">
        <Card
          className={clsx(
            "flex-col overflow-hidden !p-0",
            showChat ? "hidden lg:flex" : "flex"
          )}
        >
          <div className="border-b border-primary-50 p-3">
            <SearchInput
              className="w-full"
              value={q}
              onChange={setQ}
              placeholder="Cari pembeli atau produk..."
            />
          </div>
          <ul className="flex-1 overflow-y-auto">
            {shown.length === 0 && (
              <li className="p-6 text-center text-sm text-primary-400">
                Belum ada percakapan masuk.
              </li>
            )}
            {shown.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => {
                    setActiveId(c.id);
                    setShowChat(true);
                  }}
                  className={clsx(
                    "flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-primary-50",
                    c.id === activeId && "bg-primary-50"
                  )}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-100 text-sm font-bold text-primary-600">
                    {c.buyer.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{c.buyer.name}</b>
                    <span className="block truncate text-xs text-primary-400">
                      {c.product?.name ?? "Pertanyaan umum"}
                    </span>
                    <span className="block truncate text-sm text-primary-500">
                      {c.lastMessage ?? "Mulai percakapan..."}
                    </span>
                  </span>
                  {c.unreadCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-secondary-500 px-1.5 text-xs font-bold text-primary-950">
                      {c.unreadCount}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          className={clsx(
            "flex-col overflow-hidden !p-0",
            !showChat ? "hidden lg:flex" : "flex"
          )}
        >
          {!cur ? (
            <div className="grid flex-1 place-items-center text-sm text-primary-400">
              Pilih percakapan di sebelah kiri untuk membalas pesan
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-primary-50 px-4 py-3">
                <button
                  onClick={() => setShowChat(false)}
                  className="lg:hidden"
                >
                  <ArrowLeft size={18} />
                </button>
                <div>
                  <p className="font-bold">{cur.buyer.name}</p>
                  <p className="text-xs text-primary-400">
                    {cur.product?.name ?? "Chat Pembeli"}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto bg-primary-50/40 p-4">
                {messages.map((m) => {
                  const mine = meId ? m.senderId === meId : m.senderId === 1;
                  return (
                    <div
                      key={m.id}
                      className={clsx(
                        "group flex items-end gap-1.5",
                        mine ? "justify-end" : "justify-start"
                      )}
                    >
                      {mine && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          title="Hapus pesan"
                          className="mb-1 rounded-md p-1 text-primary-300 opacity-70 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                      <div
                        className={clsx(
                          "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm",
                          mine
                            ? "bg-primary-600 text-white"
                            : "bg-white text-primary-900 shadow-sm"
                        )}
                      >
                        <p>{m.body}</p>
                        <span
                          className={clsx(
                            "mt-1 block text-[10px]",
                            mine ? "text-primary-200" : "text-primary-400"
                          )}
                        >
                          {new Date(m.createdAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {!mine && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          title="Hapus pesan"
                          className="mb-1 rounded-md p-1 text-primary-300 opacity-70 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
                <div ref={end} />
              </div>

              <div className="flex gap-1.5 overflow-x-auto border-t border-primary-50 px-3 py-2">
                {quick.map((qText) => (
                  <button
                    key={qText}
                    type="button"
                    onClick={() => send(qText)}
                    className="shrink-0 rounded-full bg-primary-50 px-3 py-1 text-xs text-primary-700 hover:bg-primary-100"
                  >
                    {qText}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(text);
                }}
                className="flex gap-2 border-t border-primary-50 p-3"
              >
                <input
                  className="input flex-1"
                  placeholder="Tulis balasan untuk pembeli..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button
                  type="submit"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white hover:bg-primary-700"
                >
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </Card>
      </div>

      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Pesan?"
        subtitle="Pesan ini akan dihapus secara permanen dari percakapan."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleDeleteMessage}
              disabled={deleting}
              className="!bg-red-600 hover:!bg-red-700"
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </Button>
          </>
        }
      >
        <p className="rounded-lg bg-primary-50 px-3 py-2 text-sm text-primary-800">
          “{deleteTarget?.body}”
        </p>
      </Modal>
    </>
  );
}