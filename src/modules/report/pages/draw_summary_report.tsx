import { Button, Empty, Spin, Table, Tag } from "antd";
import { useNavigate } from "react-router-dom";
import {
  useReportDraws,
  useSelectedDrawId,
  useSellersReport,
  useWinningNumbersReport,
} from "../hooks/useReportQueries";
import DrawSelector from "../components/DrawSelector";
import ReportShell, { StatCards } from "../components/ReportShell";
import {
  exportReportToExcel,
  formatDrawDate,
  formatMoney,
} from "../utils/report";

function DrawSummaryReport() {
  const navigate = useNavigate();
  const { data: draws } = useReportDraws();
  const { drawId, selectedDraw } = useSelectedDrawId(draws);
  const { rows, totals, isLoading: sellersLoading } = useSellersReport(drawId);
  const { groups, winnerTickets, payout, isLoading: winnersLoading } =
    useWinningNumbersReport(drawId);

  const isLoading = sellersLoading || winnersLoading;
  const drawLabel = formatDrawDate(selectedDraw?.date);
  const topSellers = [...rows].sort((a, b) => b.payout - a.payout);

  const handleExport = () => {
    exportReportToExcel(`Draw_Summary_${drawLabel}.xlsx`, [
      {
        name: "Summary",
        headers: ["အကြောင်းအရာ", "တန်ဖိုး"],
        rows: [
          ["ထီဖွင့်ရက်", drawLabel],
          ["မဲနံပါတ်", selectedDraw?.drawNumber ?? "-"],
          ["လက်မှတ်စုစုပေါင်း", totals.total],
          ["ပေါက်သည် (Won)", totals.won],
          ["မပေါက်ပါ (Lost)", totals.lost],
          ["စောင့်ဆိုင်း (Pending)", totals.pending],
          ["ပေါက်နှုန်း (%)", Number(totals.winRate.toFixed(2))],
          ["အနိုင်ရလက်မှတ်", winnerTickets.length],
          ["ပေးချေငွေ (TBH)", totals.payout],
        ],
        widths: [28, 30],
      },
      {
        name: "Sellers",
        headers: ["စဉ်", "ရောင်းချသူ", "ဖုန်း", "လက်မှတ်စုစုပေါင်း", "ပေါက်သည်", "ပေးချေငွေ (TBH)"],
        rows: topSellers.map((r, i) => [
          i + 1,
          r.name,
          r.phone,
          r.total,
          r.won,
          r.payout,
        ]),
        widths: [8, 28, 18, 16, 12, 18],
      },
      {
        name: "Winning Numbers",
        headers: ["ဆုအမျိုးအစား", "ဆုကြေးငွေ (TBH)", "အနိုင်ရဂဏန်းများ"],
        rows: groups.map((g) => [
          g.prizeName,
          Number(g.amount || 0),
          (g.numbers ?? []).join(", "),
        ]),
        widths: [32, 18, 80],
      },
    ]);
  };

  const columns: any[] = [
    { title: "#", key: "#", render: (_: any, __: any, i: number) => i + 1 },
    {
      title: "ရောင်းချသူ (Seller)",
      key: "name",
      render: (_: any, r: any) => (
        <div>
          <div className="font-medium text-slate-800">{r.name}</div>
          <div className="text-xs text-slate-400">{r.phone}</div>
        </div>
      ),
    },
    { title: "လက်မှတ်စုစုပေါင်း", dataIndex: "total", key: "total" },
    {
      title: "ပေါက်သည်",
      dataIndex: "won",
      key: "won",
      render: (v: number) => <Tag color="gold">{v}</Tag>,
    },
    {
      title: "မပေါက်ပါ",
      dataIndex: "lost",
      key: "lost",
      render: (v: number) => <Tag>{v}</Tag>,
    },
    {
      title: "ပေါက်နှုန်း (%)",
      dataIndex: "winRate",
      key: "winRate",
      render: (v: number) => v.toFixed(1),
    },
    {
      title: "ပေးချေငွေ (TBH)",
      dataIndex: "payout",
      key: "payout",
      render: formatMoney,
    },
  ];

  return (
    <ReportShell
      title="မဲဖွင့်ရက် အကျဉ်းချုပ် အစီရင်ခံစာ"
      subtitle={`Draw Summary Report${selectedDraw ? ` · Draw: ${drawLabel}${selectedDraw?.drawNumber ? ` (#${selectedDraw.drawNumber})` : ""}` : ""}`}
      onExport={handleExport}
      exportDisabled={!totals.total && !groups.length}
    >
      <DrawSelector draws={draws} />

      <StatCards
        stats={[
          { label: "လက်မှတ်စုစုပေါင်း", value: totals.total },
          { label: "ပေါက်သည်", value: totals.won },
          { label: "မပေါက်ပါ", value: totals.lost },
          { label: "စောင့်ဆိုင်း", value: totals.pending },
          { label: "ပေါက်နှုန်း (%)", value: totals.winRate.toFixed(1) },
          { label: "ပေးချေငွေ", value: totals.payout || payout, money: true },
        ]}
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* Winning numbers at a glance */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="font-semibold text-slate-800">အနိုင်ရဂဏန်းများ</div>
            {!groups.length ? (
              <p className="m-0 mt-2 text-sm text-slate-500">
                ဤရက်အတွက် ထီပေါက်စဉ် မရှိသေးပါ
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {groups.map((g, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-40 text-sm font-medium text-slate-700">
                      {g.prizeName}
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {(g.numbers ?? []).map((n: string, j: number) => (
                        <span
                          key={j}
                          className="rounded-lg bg-slate-50 px-2 py-1 font-mono text-[13px] font-semibold text-slate-800"
                        >
                          {n}
                        </span>
                      ))}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {formatMoney(Number(g.amount || 0))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seller leaderboard */}
          <div>
            <h3 className="m-0 mb-3 text-base font-semibold text-slate-800">
              ရောင်းချသူများ — ပေးချေငွေအလိုက် အဆင့်စဉ်
            </h3>
            {!rows.length ? (
              <div className="py-14 text-center">
                <Empty description={false} />
                <div className="mt-3 text-gray-500">
                  ဤရက်အတွက် လက်မှတ်များ မရှိပါ
                </div>
              </div>
            ) : (
              <Table
                columns={[
                  ...columns,
                  {
                    title: "",
                    key: "action",
                    render: (_: any, r: any) => (
                      <Button
                        type="link"
                        onClick={() => navigate(`/agents/${r.agentId}`)}
                      >
                        ကြည့်ရန်
                      </Button>
                    ),
                  },
                ]}
                dataSource={topSellers}
                rowKey="agentId"
                pagination={false}
                scroll={{ x: "max-content" }}
              />
            )}
          </div>
        </>
      )}
    </ReportShell>
  );
}

export default DrawSummaryReport;
