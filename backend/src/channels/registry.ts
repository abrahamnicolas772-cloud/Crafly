import { AppError } from "../errors.js";
import { shopifyAdapter } from "./shopify/adapter.js";
import { tiktokAdapter } from "./tiktok/adapter.js";
import { walmartAdapter } from "./walmart/adapter.js";
import type { ChannelAdapter, ChannelId } from "./types.js";

export const channelRegistry = new Map<ChannelId, ChannelAdapter>([
  ["shopify", shopifyAdapter],
  ["tiktok", tiktokAdapter],
  ["walmart", walmartAdapter],
]);

export function getChannelAdapter(channel: string): ChannelAdapter {
  const adapter = channelRegistry.get(channel as ChannelId);
  if (!adapter) {
    throw new AppError(404, "Canal inconnu", "UNKNOWN_CHANNEL");
  }
  return adapter;
}

export const CHANNEL_IDS = ["shopify", "tiktok", "walmart"] as const satisfies readonly ChannelId[];
