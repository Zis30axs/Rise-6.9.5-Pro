import type { StockCommand } from '../../../runtime/stock-world';
import type { StockSide, TradingState } from '../../../runtime/stock-market/market.mjs';

export type StockService = 'funds' | 'desk';
export interface TradeReceipt {
  code: string;
  side: StockSide;
  quantity: number;
  gross: number;
  fee: number;
}
export interface PocketStockAdapter {
  read(): { ownerKey: string; ownerName: string; account: TradingState; favorites: string[]; canTrade: boolean };
  formatDate(minute: number): { short: string; label: string };
  subscribe(listener: () => void): () => void;
  setFavorite(code: string, following: boolean): Promise<void>;
  submit(command: Extract<StockCommand, {type: 'stock_trade'}>, context: {
    ownerKey: string; requestId: string; orderNumber: number;
  }): Promise<TradeReceipt>;
  openService(service: StockService): void;
}
export function mountPocketStocks(
  element: HTMLElement, adapter: PocketStockAdapter, options?: { initialCode?: string },
): { back(): boolean; notify(message: string): void; destroy(): void };
