export interface PhoneLease {
  release(): void;
  sync(): void;
  focus(): void;
}
