import Pusher from "pusher-js";
import { session } from "./api";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
const PUSHER_KEY = process.env.NEXT_PUBLIC_PUSHER_KEY ?? "806a72be37ea010e55cd";
const PUSHER_CLUSTER = process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? "ap1";

let pusherInstance: Pusher | null = null;

export function getPusher(): Pusher | null {
  if (typeof window === "undefined") return null;

  if (!pusherInstance) {
    pusherInstance = new Pusher(PUSHER_KEY, {
      cluster: PUSHER_CLUSTER,
      channelAuthorization: {
        transport: "ajax",
        endpoint: `${BASE}/api/pusher/auth`,
        headersProvider: () => {
          const token = session.token;
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
      },
    });
  }
  return pusherInstance;
}
