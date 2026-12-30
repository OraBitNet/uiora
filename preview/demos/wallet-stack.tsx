/**
 * WalletStack demo (preview only, not part of registry files).
 */
import {
  Bike,
  Coffee,
  Croissant,
  Landmark,
  Plane,
  RefreshCw,
  Ship,
  ShoppingBasket,
  UtensilsCrossed,
} from "lucide-react";
import type { ComponentType } from "react";
import {
  WalletStack,
  type WalletStackCard,
} from "../../registry/uiora/wallet-stack/wallet-stack";

const transactionIcon = (
  Icon: ComponentType<{ size?: number; strokeWidth?: number }>,
) => <Icon size={16} strokeWidth={1.6} />;

const cards: WalletStackCard[] = [
  {
    id: "fieldnote",
    issuer: "Fieldnote",
    product: "Everyday debit",
    lastFour: "4821",
    holder: "Jordan Hayes",
    expires: "09/29",
    variant: "metal",
    balance: 3248.6,
    balanceLabel: "Available",
    transactions: [
      {
        id: "fn-1",
        merchant: "Ryan Mitchell",
        detail: "Dinner split · Today",
        amount: 36.5,
        avatar: "/preview/media/people/marcus-johnson.svg",
      },
      {
        id: "fn-2",
        merchant: "Greenleaf Market",
        detail: "Groceries · Yesterday",
        amount: -84.12,
        icon: transactionIcon(ShoppingBasket),
      },
      {
        id: "fn-3",
        merchant: "Brightline Studio",
        detail: "Payroll · Sep 18",
        amount: 2860,
        icon: transactionIcon(Landmark),
      },
    ],
  },
  {
    id: "meridian",
    issuer: "Meridian",
    product: "Reserve credit",
    lastFour: "0917",
    holder: "Jordan Hayes",
    expires: "03/28",
    variant: "black",
    balance: 1286.44,
    balanceLabel: "Spent in September",
    transactions: [
      {
        id: "md-1",
        merchant: "Alder & Pine",
        detail: "Dining · Sep 20",
        amount: -142.8,
        icon: transactionIcon(UtensilsCrossed),
      },
      {
        id: "md-2",
        merchant: "Cascade Air",
        detail: "Travel · Sep 17",
        amount: -389,
        icon: transactionIcon(Plane),
      },
      {
        id: "md-3",
        merchant: "Emily Parker",
        detail: "Concert tickets · Sep 16",
        amount: 64,
        avatar: "/preview/media/people/emma-collins.svg",
      },
    ],
  },
  {
    id: "tidewater",
    issuer: "Tidewater",
    product: "Transit pass",
    lastFour: "3306",
    holder: "Jordan Hayes",
    expires: "11/27",
    variant: "glass",
    balance: 42.25,
    balanceLabel: "Pass balance",
    transactions: [
      {
        id: "tw-1",
        merchant: "Harbor line",
        detail: "Ferry · Today, 7:52 AM",
        amount: -3.25,
        icon: transactionIcon(Ship),
      },
      {
        id: "tw-2",
        merchant: "Bike share",
        detail: "22 min ride · Yesterday",
        amount: -2.5,
        icon: transactionIcon(Bike),
      },
      {
        id: "tw-3",
        merchant: "Auto top up",
        detail: "From Fieldnote · Sep 15",
        amount: 40,
        icon: transactionIcon(RefreshCw),
      },
    ],
  },
  {
    id: "common-ground",
    issuer: "Common Ground",
    product: "Coffee club",
    lastFour: "7730",
    holder: "Jordan Hayes",
    expires: "06/28",
    variant: "color",
    balance: 18.4,
    balanceLabel: "Prepaid",
    transactions: [
      {
        id: "cg-1",
        merchant: "Oat cortado",
        detail: "Pearl Street · Today, 8:10 AM",
        amount: -4.6,
        icon: transactionIcon(Coffee),
      },
      {
        id: "cg-2",
        merchant: "Morning bun",
        detail: "Pearl Street · Yesterday",
        amount: -3.9,
        icon: transactionIcon(Croissant),
      },
      {
        id: "cg-3",
        merchant: "Reload",
        detail: "From Fieldnote · Sep 14",
        amount: 25,
        icon: transactionIcon(RefreshCw),
      },
    ],
  },
];

export function WalletStackDemo() {
  return <WalletStack cards={cards} label="Jordan’s cards" />;
}
