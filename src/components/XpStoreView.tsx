import { useState, type FormEvent } from 'react';
import {
  Award,
  Flame,
  Gift,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { SHOP_CATALOG } from '../data/challengeTemplates';
import type { CustomReward, HabitState, PurchaseRecord } from '../types/habit';

interface XpStoreViewProps {
  stats: HabitState;
  customRewards: CustomReward[];
  purchaseHistory: PurchaseRecord[];
  busyAction: boolean;
  onPurchaseItem: (itemId: string, title: string, cost: number) => void;
  onAddCustomReward: (title: string, cost: number) => void;
}

export function XpStoreView({
  stats,
  customRewards,
  purchaseHistory,
  busyAction,
  onPurchaseItem,
  onAddCustomReward,
}: XpStoreViewProps) {
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardCost, setRewardCost] = useState('100');

  const handleCreateReward = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = rewardTitle.trim();
    const parsedCost = Math.max(10, Number.parseInt(rewardCost, 10) || 100);
    if (!cleanTitle) return;
    onAddCustomReward(cleanTitle, parsedCost);
    setRewardTitle('');
    setRewardCost('100');
  };

  const renderIcon = (kind: string) => {
    if (kind === 'shield') return <Shield className="h-5 w-5 text-sky-300" />;
    if (kind === 'heat') return <Flame className="h-5 w-5 text-orange-300" />;
    if (kind === 'pass') return <Ticket className="h-5 w-5 text-violet-200" />;
    return <Award className="h-5 w-5 text-amber-300" />;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            XP PLUS მაღაზია
          </h1>
          <p className="mt-1 text-sm text-purple-200/80">
            დახარჯეთ გამომუშავებული XP ქულები ფარებზე, ბუსტებზე, ბეჯებსა და პირად ჯილდოებზე.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-amber-300/35 bg-[#1B1136]/80 px-4 py-2.5 text-amber-200">
          <Sparkles className="h-5 w-5 text-amber-300" />
          <div>
            <div className="text-[11px] font-medium text-purple-200/75">
              ხელმისაწვდომი ბალანსი
            </div>
            <div className="text-xl font-extrabold tabular-nums text-amber-300">
              {stats.xpBalance} XP
            </div>
          </div>
        </div>
      </div>

      {/* Store Catalog */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SHOP_CATALOG.map((item) => {
          const isMaxShield = item.id === 'extra_shield' && stats.shields >= 3;
          const isOwnedBadge =
            item.kind === 'badge' && stats.unlockedBadges.includes(item.title);
          const cantAfford = stats.xpBalance < item.cost;
          const disabled = busyAction || isMaxShield || isOwnedBadge || cantAfford;

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl transition hover:border-violet-400/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1B1136]/80">
                      {renderIcon(item.kind)}
                    </div>
                    {item.id === 'extra_shield' && (
                      <span className="rounded-lg border border-sky-300/30 bg-sky-400/15 px-2.5 py-1 text-xs font-bold tabular-nums text-sky-200">
                        +1 Shield
                      </span>
                    )}
                  </div>

                  <span className="rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-200">
                    {item.cost} XP
                  </span>
                </div>

                <h2 className="mt-4 text-base font-bold text-white">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-purple-200/75">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => onPurchaseItem(item.id, item.title, item.cost)}
                className="mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(124,58,237,0.4)] transition hover:from-[#8B5CF6] hover:to-[#A855F7] disabled:cursor-not-allowed disabled:border disabled:border-white/10 disabled:bg-[#1B1136]/80 disabled:from-[#1B1136]/80 disabled:to-[#1B1136]/80 disabled:text-purple-200/45 disabled:shadow-none"
              >
                {isMaxShield
                  ? 'მაქსიმუმი (3/3) შევსებულია'
                  : isOwnedBadge
                    ? 'გახსნილია'
                    : cantAfford
                      ? 'არასაკმარისი XP'
                      : 'ყიდვა'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Real-Life Rewards Shelf + Purchase History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl lg:col-span-7">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-amber-300" />
            <h2 className="text-base font-bold text-white">პირადი ჯილდოების თარო</h2>
          </div>
          <p className="mt-0.5 text-xs text-purple-200/75">
            დაამატეთ რეალური ჯილდოები და გამოისყიდეთ გამომუშავებული XP-ით.
          </p>

          <form onSubmit={handleCreateReward} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              required
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="მაგ.: 1 საათი თამაში"
              className="flex-1 rounded-xl border border-white/15 bg-[#1B1136]/80 px-3.5 py-2 text-sm text-white placeholder:text-purple-200/45 transition focus:border-violet-400 focus:bg-[#231645] focus:outline-none focus:ring-2 focus:ring-violet-500/35"
            />
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#1B1136]/80 px-3 py-2 sm:w-32">
              <input
                type="number"
                min={10}
                step={10}
                required
                value={rewardCost}
                onChange={(e) => setRewardCost(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold tabular-nums text-white focus:outline-none"
              />
              <span className="text-xs font-bold text-purple-200/65">XP</span>
            </div>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_20px_rgba(124,58,237,0.4)] transition hover:from-[#8B5CF6] hover:to-[#A855F7]"
            >
              <Plus className="h-4 w-4" />
              <span>დამატება</span>
            </button>
          </form>

          <div className="mt-4 space-y-2.5">
            {customRewards.map((reward) => {
              const cantAfford = stats.xpBalance < reward.cost;
              return (
                <div
                  key={reward.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1B1136]/75 p-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{reward.title}</div>
                    <div className="text-xs font-bold tabular-nums text-amber-300">
                      {reward.cost} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyAction || cantAfford}
                    onClick={() =>
                      onPurchaseItem(`custom_${reward.id}`, reward.title, reward.cost)
                    }
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-1.5 text-xs font-bold text-white transition hover:from-[#8B5CF6] hover:to-[#A855F7] disabled:cursor-not-allowed disabled:border disabled:border-white/10 disabled:bg-[#2A1B4E] disabled:from-[#2A1B4E] disabled:to-[#2A1B4E] disabled:text-purple-200/45"
                  >
                    ყიდვა
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-white/15 bg-[#2A1B4E]/75 p-5 text-white shadow-[0_16px_45px_rgba(9,4,26,0.45)] backdrop-blur-xl lg:col-span-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-violet-300" />
            <h2 className="text-base font-bold text-white">ინვენტარი და შესყიდვები</h2>
          </div>

          {purchaseHistory.length === 0 ? (
            <p className="mt-4 text-xs text-purple-200/70">
              შესყიდვების ისტორია ჯერ ცარიელია.
            </p>
          ) : (
            <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
              {purchaseHistory.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1136]/75 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{p.title}</div>
                    <div className="text-[11px] tabular-nums text-purple-200/60">
                      {p.purchasedAt}
                    </div>
                  </div>
                  <span className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-0.5 font-bold tabular-nums text-rose-200">
                    -{p.cost} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}