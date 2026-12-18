import { Select, Spin } from "antd";
import { useSearchParams } from "react-router-dom";
import { formatDrawDate } from "../utils/report";

/** Horizontal draw-date pills (same pattern as the winner pages) + a select for many draws. */
export default function DrawSelector({ draws }: { draws: any[] | undefined }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const drawId = searchParams.get("drawId") || "";

  if (!draws) {
    return (
      <div className="flex justify-center py-6">
        <Spin />
      </div>
    );
  }

  if (!draws.length) {
    return <p className="text-sm text-slate-500">မဲဖွင့်ရက်များ မရှိပါ (No draws found)</p>;
  }

  const setCate = (value: string) => setSearchParams({ drawId: value });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="scrollbar-hide flex max-w-full gap-2 overflow-x-auto pb-1">
        {draws.map((cat: any) => {
          const value = String(cat?.id ?? cat?._id ?? "");
          const active = value === drawId;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setCate(value)}
              className={`shrink-0 rounded-xl border px-4 py-2.5 transition-all ${
                active
                  ? "border-primary bg-primary/10"
                  : "border-slate-300 bg-white hover:border-primary/50"
              }`}
            >
              <div
                className={`text-sm font-medium ${
                  active ? "text-primary" : "text-slate-700"
                }`}
              >
                {formatDrawDate(cat?.date)}
              </div>
              {cat?.drawNumber ? (
                <div className="text-[11px] text-slate-400">#{cat.drawNumber}</div>
              ) : null}
            </button>
          );
        })}
      </div>

      <Select
        showSearch
        className="w-full sm:w-56"
        size="large"
        placeholder="ထီဖွင့်ရက် ရွေးပါ"
        value={drawId || undefined}
        onChange={setCate}
        filterOption={(input, option) =>
          (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
        }
        options={draws.map((cat: any) => ({
          value: String(cat?.id ?? cat?._id ?? ""),
          label: cat?.drawNumber
            ? `${formatDrawDate(cat?.date)} (#${cat.drawNumber})`
            : formatDrawDate(cat?.date),
        }))}
      />
    </div>
  );
}
